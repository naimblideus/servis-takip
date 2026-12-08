import { NextResponse } from 'next/server';
import { ucHatasi } from '@/lib/uc-hata';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { normalizeBrandModel } from '@/lib/device-brands';
import { oturumKullanicisi } from '@/lib/api-auth';
import { sayfaUcretliMi } from '@/lib/invoicing';
import { cihazAyriliyor } from '@/lib/okuma-sahibi';
import { writeAudit, istekIp } from '@/lib/audit';

type UcretBilgisi = { id: string; isRental: boolean; pricePerBlack: unknown; pricePerColor: unknown };

/**
 * Cihazın faturalanmamış SAYFALARI (sayfa başı ücretli cihazda, farkı > 0 okumalar):
 * kaç sayfa ve ekranda görünen tutar. Yoksa null.
 * Böyle bir cihaz ücretsize çevrilirse ya da silinirse o sayfalar bir daha
 * hiçbir faturaya girmez ve Kaçan Gelir'den de düşer (orası yalnız ücretli
 * cihazları listeler) — iz bırakmadan kaybolur.
 */
async function faturasizSayfalar(tenantId: string, cihaz: UcretBilgisi): Promise<{ sayfa: number; tutar: number } | null> {
    if (!sayfaUcretliMi(cihaz)) return null;
    const t = await prisma.counterReading.aggregate({
        where: { tenantId, deviceId: cihaz.id, billed: false, OR: [{ deltaBlack: { gt: 0 } }, { deltaColor: { gt: 0 } }] },
        _count: { _all: true },
        _sum: { deltaBlack: true, deltaColor: true, calculatedCost: true },
    });
    if (t._count._all === 0) return null;
    return {
        sayfa: (t._sum.deltaBlack ?? 0) + (t._sum.deltaColor ?? 0),
        tutar: Number(t._sum.calculatedCost ?? 0),
    };
}

async function faturasizSayfaVar(tenantId: string, cihaz: UcretBilgisi): Promise<boolean> {
    return (await faturasizSayfalar(tenantId, cihaz)) !== null;
}

/** "YYYY-AA-GG" → YEREL gece yarısı. UTC olarak okunursa gün sayısı kayar. */
function yerelTarih(v: unknown): Date | null {
  if (v === null || v === undefined || v === '') return null;
  const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(String(v));
  return isNaN(d.getTime()) ? null : d;
}

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;
    const session = await auth();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const user = await oturumKullanicisi(session);
        if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
        // IDOR koruması: cihaz bu tenant'a mı ait?
        const existing = await prisma.device.findFirst({ where: { id, tenantId: user.tenantId } });
        if (!existing) return ucHatasi('BULUNAMADI', 404);

        const body = await req.json();
        // Cihaz baska bir musteriye tasiniyorsa, hedef musteri de ayni tenant'ta olmali
        if (body.customerId !== undefined && body.customerId) {
            const target = await prisma.customer.findFirst({ where: { id: body.customerId, tenantId: user.tenantId } });
            if (!target) return ucHatasi('GECERSIZ_MUSTERI', 400);
        }
        const updateData: any = {};
        // Marka/model birlikte gönderildiyse ters kayıt düzeltmesinden geçir
        if (body.brand !== undefined || body.model !== undefined) {
            const nz = normalizeBrandModel(
                body.brand !== undefined ? body.brand : existing.brand,
                body.model !== undefined ? body.model : existing.model,
            );
            updateData.brand = nz.brand;
            updateData.model = nz.model;
        }
        if (body.serialNo !== undefined) updateData.serialNo = body.serialNo;
        if (body.barcode !== undefined) updateData.barcode = body.barcode?.trim() || null;
        if (body.location !== undefined) updateData.location = body.location || null;
        // Cihaz yaşı — mevcut cihazlarda sonradan doldurulabilsin diye düzenlemede de açık
        if (body.installedAt !== undefined) updateData.installedAt = body.installedAt ? new Date(body.installedAt) : null;
        // GARANTİ: kurulum tarihinden TÜRETİLMİYOR (ikinci el makine,
        // devir alınan park, uzatılmış garanti — üçünde de ayrışıyor).
        if (body.warrantyStart !== undefined) updateData.warrantyStart = yerelTarih(body.warrantyStart);
        if (body.warrantyEnd !== undefined) updateData.warrantyEnd = yerelTarih(body.warrantyEnd);
        if (body.warrantyNote !== undefined) updateData.warrantyNote = (body.warrantyNote || '').trim() || null;
        if (body.manufacturedAt !== undefined) updateData.manufacturedAt = body.manufacturedAt ? new Date(body.manufacturedAt) : null;
        if (body.customerId !== undefined) updateData.customerId = body.customerId;
        if (body.isRental !== undefined) updateData.isRental = body.isRental;
        if (body.monthlyRent !== undefined) updateData.monthlyRent = parseFloat(body.monthlyRent) || 0;
        if (body.pricePerBlack !== undefined) updateData.pricePerBlack = body.pricePerBlack === '' || body.pricePerBlack === null ? null : parseFloat(body.pricePerBlack);
        if (body.pricePerColor !== undefined) updateData.pricePerColor = body.pricePerColor === '' || body.pricePerColor === null ? null : parseFloat(body.pricePerColor);
        // Kademeli fiyatlandırma (dahil paket + aşım)
        if (body.includedBlack !== undefined) updateData.includedBlack = parseInt(body.includedBlack) || 0;
        if (body.includedColor !== undefined) updateData.includedColor = parseInt(body.includedColor) || 0;
        if (body.overagePriceBlack !== undefined) updateData.overagePriceBlack = body.overagePriceBlack === '' || body.overagePriceBlack === null ? null : parseFloat(body.overagePriceBlack);
        if (body.overagePriceColor !== undefined) updateData.overagePriceColor = body.overagePriceColor === '' || body.overagePriceColor === null ? null : parseFloat(body.overagePriceColor);

        // Kiralık değilse kira/paket/aşım sıfırlanır. Sayfa fiyatı YALNIZ kopya
        // başı anlaşma işaretliyse kalır (müşteri makinesi, sayfa başı ücretli).
        if (body.isRental === false) {
            updateData.monthlyRent = 0;
            if (body.kopyaBasi !== true) {
                updateData.pricePerBlack = null;
                updateData.pricePerColor = null;
            }
            updateData.includedBlack = 0;
            updateData.includedColor = 0;
            updateData.overagePriceBlack = null;
            updateData.overagePriceColor = null;
        }

        // Ücretli cihaz ücretsize dönüyorsa (kiralık kapatıldı, sayfa fiyatı silindi)
        // ve faturalanmamış sayfası varsa: önce o sayfalar faturalanmalı.
        const sonra = {
            isRental: updateData.isRental ?? existing.isRental,
            pricePerBlack: updateData.pricePerBlack !== undefined ? updateData.pricePerBlack : existing.pricePerBlack,
            pricePerColor: updateData.pricePerColor !== undefined ? updateData.pricePerColor : existing.pricePerColor,
        };
        if (!sayfaUcretliMi(sonra) && (await faturasizSayfaVar(user.tenantId, existing))) {
            return ucHatasi('FATURALANMAMIS_SAYFA_VAR_UCRETSIZ', 409);
        }

        const tasiniyor = !!updateData.customerId && updateData.customerId !== existing.customerId;
        const device = await prisma.$transaction(async (tx) => {
            // Cihaz başka müşteriye geçiyor: burada okunmuş sayfalar eski müşteride kalsın (lib/okuma-sahibi).
            if (tasiniyor) await cihazAyriliyor(tx, user.tenantId, id, existing.customerId);
            return tx.device.update({ where: { id }, data: updateData });
        });
        return NextResponse.json(device);
    } catch (e: any) {
        console.error('DEVICE UPDATE ERROR:', e.message);
        if (e.code === 'P2002') {
            // Sahada okutulan seri başka bir cihazdaysa kodlu hata: "Cihazı tanımla" kartı söyler.
            const f = (e.meta?.target || []).join(',');
            return ucHatasi(f.includes('barcode') ? 'BARKOD_KAYITLI' : 'SERI_KAYITLI', 409);
        }
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}

export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;
    const session = await auth();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const user = await oturumKullanicisi(session);
        if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
        // IDOR koruması: yalnızca bu tenant'ın cihazı silinebilir
        const cihaz = await prisma.device.findFirst({
            where: { id, tenantId: user.tenantId },
            select: { id: true, brand: true, model: true, serialNo: true, customerId: true, isRental: true, pricePerBlack: true, pricePerColor: true },
        });
        if (!cihaz) return ucHatasi('BULUNAMADI', 404);

        // Silme okumaları da siler: faturalanmamış sayfası olan cihaz silinirse o
        // sayfalar bir daha faturalanamaz. Bu SESSİZCE olmasın diye ilk istek
        // reddedilir ve ekran kaç sayfa / ne tutar gideceğini söyleyip sorar.
        // Bayi onaylarsa (?zorla=1) silinir. Sahadan örnek: makine değişti,
        // yeni makinenin sayacı eski kayda yazıldı, iki ayrı makinenin sayaç
        // farkı ücret gibi göründü — o fark gerçek değil, bayi silebilmeli.
        const zorla = new URL(req.url).searchParams.get('zorla') === '1';
        const faturasiz = await faturasizSayfalar(user.tenantId, cihaz);
        if (faturasiz && !zorla) {
            return ucHatasi('FATURALANMAMIS_SAYFA_VAR_SILINEMEZ', 409, {
                ek: { code: 'FATURASIZ_SAYFA', sayfa: faturasiz.sayfa, tutar: faturasiz.tutar },
            });
        }

        const res = await prisma.device.deleteMany({ where: { id, tenantId: user.tenantId } });
        if (res.count === 0) return ucHatasi('BULUNAMADI', 404);
        // Faturalanmadan giden sayfalar iz bıraksın: denetim kaydı cihazla
        // birlikte silinmez (kiracıya bağlı). writeAudit hata fırlatmaz.
        if (faturasiz) {
            await writeAudit({
                tenantId: user.tenantId,
                userId: user.id,
                action: 'CIHAZ_FATURASIZ_SAYFAYLA_SILINDI',
                entityType: 'Device',
                entityId: cihaz.id,
                oldValue: {
                    marka: cihaz.brand, model: cihaz.model, seriNo: cihaz.serialNo, musteriId: cihaz.customerId,
                    faturasizSayfa: faturasiz.sayfa, faturasizTutar: faturasiz.tutar,
                },
                ipAddress: istekIp(req),
            });
        }
        return NextResponse.json({ ok: true });
    } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
