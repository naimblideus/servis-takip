import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireTenantUser, authErrorResponse } from '@/lib/api-auth';
import { magazaSiparisSayisi } from '@/lib/magaza-baglanti';
import { karsilayiciRozeti } from '@/lib/telefon-ajani-veri';

export const dynamic = 'force-dynamic';

/**
 * GET /api/rozetler — menüdeki bekleyen-iş sayıları, TEK istekte.
 *
 * NEDEN TEK UÇ: kenar menü ve alt menü ayrı ayrı yoklama yapıyordu; her
 * rozet için bir uç daha açmak dakikada 3-4 istek demekti. Hepsi tek sorgu
 * kümesinde toplandı.
 *
 * NEDEN ROZET GEREKLİ: bunların üçü de KUYRUK. Görünmeyen kuyruk birikir —
 * sayaç e-postası birikirse ay sonunda eksik fatura kesilir, müşteri
 * bildirimi birikirse müşteri cevap alamaz. Sayı menüde durmalı.
 */
export async function GET() {
  try {
    const { tenantId } = await requireTenantUser();

    const [tenant, satici, alici, sayacEposta, musteriBildirim, magaza, ajanTaslak] = await Promise.all([
      prisma.tenant.findUnique({ where: { id: tenantId }, select: { marketEnabled: true } }),
      prisma.marketOrder.count({ where: { sellerTenantId: tenantId, status: 'REQUESTED' } }),
      prisma.marketOrder.count({ where: { buyerTenantId: tenantId, status: 'SHIPPED' } }),
      // HATA da sayılır: "sayaç geldi ama KAYDEDİLEMEDİ" demek (ör. sayaç
      // düşüşü). Rozetin var oluş sebebi tam bu — görünmeyen kuyruk birikir
      // ve ay sonunda eksik fatura kesilir. Kuyruk sayfası zaten ikisini de
      // listeliyordu; menüdeki sayı ondan küçük kalıyordu.
      prisma.counterEmail.count({ where: { tenantId, status: { in: ['BEKLIYOR', 'HATA'] } } }),
      prisma.portalRequest.count({ where: { tenantId, durum: 'BEKLIYOR' } }),
      /**
       * MAĞAZA SİPARİŞİ — bayinin haber alma yolu.
       *
       * WhatsApp Cloud API kapalıyken sipariş geldiğinde bayiye hiçbir şey
       * ulaşmıyor; mağaza panelini açana kadar bilmiyor. Ama bayi zaten HER
       * GÜN burada. Sayıyı bu menüye koymak, yeni bir kanal kurmadan
       * "siparişten haberdar olma" sorununu çözüyor.
       *
       * Eşleşme `servisTenantId` üzerinden: mağazanın kendi kimliği ayrı ve
       * doğrudan `tenantId` ile aramak 0 döndürüyordu.
       */
      magazaSiparisSayisi(tenantId),
      // TELEFON AJANI — bayinin kararını bekleyen taslak. Tablo yoksa (göç
      // henüz koşmadıysa) 0: bu sayı yüzünden öteki rozetler kaybolmasın.
      // KARŞILAYICI: bekleyen kayıtlar + görülmemiş insan çağrıları.
      karsilayiciRozeti(tenantId).catch(() => 0),
    ]);

    return NextResponse.json({
      // Pazara katılmamış bayide sipariş rozeti anlamsız
      market: tenant?.marketEnabled ? satici + alici : 0,
      sayacEposta,
      musteriBildirim,
      magaza,
      ajanTaslak,
    });
  } catch (e) {
    return authErrorResponse(e);
  }
}
