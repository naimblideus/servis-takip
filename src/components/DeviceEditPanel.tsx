'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useT, useBicim } from '@/lib/i18n/client';
import { doldur } from '@/lib/i18n/sozluk';

interface Props {
    device: {
        id: string;
        brand: string;
        model: string;
        serialNo: string;
        barcode?: string | null;
        location: string | null;
        isRental?: boolean;
        monthlyRent?: number;
        pricePerBlack?: number | null;
        pricePerColor?: number | null;
        includedBlack?: number;
        includedColor?: number;
        warrantyStart?: string | null;
        warrantyEnd?: string | null;
        warrantyNote?: string | null;
    };
}

export default function DeviceEditPanel({ device }: Props) {
    const router = useRouter();
    const t = useT();
    const b = useBicim();
    const [open, setOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({
        brand: device.brand,
        model: device.model,
        serialNo: device.serialNo,
        barcode: device.barcode || '',
        location: device.location || '',
        isRental: device.isRental || false,
        // Kiralık değil ama kendi sayfa fiyatı var → kopya başı anlaşmalı müşteri makinesi.
        kopyaBasi: !device.isRental && (device.pricePerBlack != null || device.pricePerColor != null),
        monthlyRent: String(device.monthlyRent || 0),
        pricePerBlack: device.pricePerBlack != null ? String(device.pricePerBlack) : '',
        pricePerColor: device.pricePerColor != null ? String(device.pricePerColor) : '',
        includedBlack: String(device.includedBlack || 0),
        includedColor: String(device.includedColor || 0),
        warrantyStart: device.warrantyStart ? device.warrantyStart.slice(0, 10) : '',
        warrantyEnd: device.warrantyEnd ? device.warrantyEnd.slice(0, 10) : '',
        warrantyNote: device.warrantyNote || '',
    });

    const save = async () => {
        setSaving(true);
        const res = await fetch(`/api/devices/${device.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(form),
        });
        if (res.ok) {
            router.refresh();
            setOpen(false);
        } else {
            const d = await res.json();
            alert(doldur(t.fisler.hata, { n: d.error }));
        }
        setSaving(false);
    };

    const deleteDevice = async () => {
        if (!confirm(doldur(t.cihaz.silSor, { n: `${device.brand} ${device.model}` }))) return;
        let res = await fetch(`/api/devices/${device.id}`, { method: 'DELETE' });
        // Faturalanmamış sayfası olan cihaz sessizce silinmez: kaç sayfa ve ne
        // tutar gideceği söylenir, bayi "eminim" derse silinir (ör. makine
        // değişti, iki ayrı makinenin sayaç farkı yanlışlıkla ücret oldu).
        if (res.status === 409) {
            const d = await res.json().catch(() => ({}));
            if (d.code !== 'FATURASIZ_SAYFA') {
                alert(doldur(t.cihaz.silinemedi, { n: d.error || t.genel.hata }));
                return;
            }
            const tutar = Number(d.tutar) > 0 ? ` (${b.para(Number(d.tutar))})` : '';
            if (!confirm(doldur(t.cihaz.faturasizSilSor, { sayfa: b.sayi(Number(d.sayfa) || 0), tutar }))) return;
            res = await fetch(`/api/devices/${device.id}?zorla=1`, { method: 'DELETE' });
        }
        if (res.ok) {
            router.push('/devices');
        } else {
            const d = await res.json().catch(() => ({}));
            alert(doldur(t.cihaz.silinemedi, { n: d.error || t.genel.hata }));
        }
    };

    const inp = {
        width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #d1d5db',
        borderRadius: '0.5rem', fontSize: '0.875rem', boxSizing: 'border-box' as const,
    };
    const lbl = { fontSize: '0.8rem', fontWeight: '500' as const, color: '#6b7280', display: 'block' as const, marginBottom: '0.25rem' };

    return (
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button onClick={() => setOpen(!open)} style={{
                padding: '0.5rem 1rem', backgroundColor: open ? '#f3f4f6' : 'white',
                border: '1px solid #d1d5db', borderRadius: '0.5rem',
                fontSize: '0.875rem', cursor: 'pointer', fontWeight: '500',
            }}>
                {open ? t.fisPanel.paneliKapat : t.fisPanel.duzenle}
            </button>
            <button onClick={deleteDevice} style={{
                padding: '0.5rem 0.875rem', backgroundColor: '#fee2e2', border: 'none',
                borderRadius: '0.5rem', fontSize: '0.875rem', cursor: 'pointer',
                color: '#b91c1c', fontWeight: '500',
            }}>🗑️</button>

            {open && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.4)', zIndex: 50,
                    // Kip ekrandan uzunsa kaydırılabilsin: 'center' + taşma
                    // = üstü erişilemez hâle gelir, o yüzden flex-start +
                    // çocukta margin:auto (kısa içerikte yine ortalanır).
                    display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
                    overflowY: 'auto', padding: '1.5rem 1rem',
                }} onClick={() => setOpen(false)}>
                    <div style={{
                        margin: 'auto',
                        backgroundColor: 'white', borderRadius: '1rem', padding: '2rem',
                        width: '100%', maxWidth: '480px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
                    }} onClick={e => e.stopPropagation()}>
                        <h2 style={{ fontWeight: '700', fontSize: '1.25rem', marginBottom: '1.5rem' }}>{t.cihaz.duzenleBaslik}</h2>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                            <div>
                                <label style={lbl}>{t.stok.marka}</label>
                                <input style={inp} value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} />
                            </div>
                            <div>
                                <label style={lbl}>{t.stok.model}</label>
                                <input style={inp} value={form.model} onChange={e => setForm({ ...form, model: e.target.value })} />
                            </div>
                        </div>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={lbl}>{t.fisDetay.seriNo} *</label>
                            <input style={inp} value={form.serialNo} onChange={e => setForm({ ...form, serialNo: e.target.value })} />
                        </div>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={lbl}>{t.cihaz.barkodDuzenle}</label>
                            <input style={inp} value={form.barcode} onChange={e => setForm({ ...form, barcode: e.target.value })} placeholder={t.cihaz.barkodDuzenleYer} />
                        </div>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={lbl}>{t.fisDetay.konum}</label>
                            <input style={inp} value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder={t.cihaz.konumKisaYer} />
                        </div>

                        {/* GARANTİ — fiş açılırken "bu iş ücretli mi" sorusunun
                            tek kaynağı. Kurulum tarihinden TÜRETİLMİYOR: ikinci el
                            makine, devir alınan park ve uzatılmış garanti üçünde de
                            ayrışıyor; tahmin edilen garanti ya müşteriye kapsamdaki
                            işi faturalatır ya bayiye kapsam dışı işi bedava yaptırır. */}
                        <div style={{ marginBottom: '1rem', padding: '0.75rem', backgroundColor: '#f9fafb', borderRadius: '0.5rem', border: '1px solid #e5e7eb' }}>
                            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#374151', marginBottom: '0.5rem' }}>{t.cihaz.garanti}</div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(8rem, 1fr))', gap: '0.6rem' }}>
                                <div>
                                    <label style={lbl}>{t.cihaz.baslangic}</label>
                                    <input type="date" style={inp} value={form.warrantyStart} onChange={e => setForm({ ...form, warrantyStart: e.target.value })} />
                                </div>
                                <div>
                                    <label style={lbl}>{t.cihaz.bitis}</label>
                                    <input type="date" style={inp} value={form.warrantyEnd} onChange={e => setForm({ ...form, warrantyEnd: e.target.value })} />
                                </div>
                            </div>
                            <div style={{ marginTop: '0.6rem' }}>
                                <label style={lbl}>{t.cihaz.kapsamNotu}</label>
                                <input style={inp} value={form.warrantyNote} onChange={e => setForm({ ...form, warrantyNote: e.target.value })} placeholder={t.cihaz.kapsamYer} />
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#9ca3af', marginTop: '0.4rem' }}>
                                {t.cihaz.garantiBosNot}
                            </div>
                        </div>

                        {/* Kiralık Cihaz */}
                        <div style={{ marginBottom: '1rem', padding: '0.75rem', backgroundColor: form.isRental ? '#eff6ff' : '#f9fafb', borderRadius: '0.5rem', border: form.isRental ? '1px solid #bfdbfe' : '1px solid #e5e7eb' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', marginBottom: form.isRental ? '0.75rem' : 0 }}>
                                <input type="checkbox" checked={form.isRental} onChange={e => setForm({ ...form, isRental: e.target.checked })} />
                                <span style={{ fontWeight: '600', fontSize: '0.875rem' }}>{t.cihaz.kiralikKisa}</span>
                            </label>
                            {form.isRental && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                    <div>
                                        <label style={lbl}>{doldur(t.cihaz.aylikKira, { birim: b.simge })}</label>
                                        <input type="number" step="1" min="0" style={inp} value={form.monthlyRent}
                                            onChange={e => setForm({ ...form, monthlyRent: e.target.value })} placeholder={t.cihaz.kiraOrnek} />
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                        <div>
                                            <label style={lbl}>{t.cihaz.dahilSiyah}</label>
                                            <input type="number" step="1" min="0" style={inp} value={form.includedBlack}
                                                onChange={e => setForm({ ...form, includedBlack: e.target.value })} placeholder={t.cihaz.dahilSiyahOrnek} />
                                        </div>
                                        <div>
                                            <label style={lbl}>{t.cihaz.dahilRenkli}</label>
                                            <input type="number" step="1" min="0" style={inp} value={form.includedColor}
                                                onChange={e => setForm({ ...form, includedColor: e.target.value })} placeholder={t.cihaz.dahilRenkliOrnek} />
                                        </div>
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                        <div>
                                            <label style={lbl}>{doldur(t.cihaz.asimSiyah, { birim: b.simge })}</label>
                                            <input type="number" step="0.01" min="0" style={inp} value={form.pricePerBlack}
                                                onChange={e => setForm({ ...form, pricePerBlack: e.target.value })} placeholder={t.cihaz.varsayilan} />
                                        </div>
                                        <div>
                                            <label style={lbl}>{doldur(t.cihaz.asimRenkli, { birim: b.simge })}</label>
                                            <input type="number" step="0.01" min="0" style={inp} value={form.pricePerColor}
                                                onChange={e => setForm({ ...form, pricePerColor: e.target.value })} placeholder={t.cihaz.varsayilan} />
                                        </div>
                                    </div>
                                    <p style={{ fontSize: '0.7rem', color: '#6b7280', margin: 0 }}>{t.cihaz.dahilPaketOn} <b>{t.cihaz.dahilPaketVurgu}</b> {t.cihaz.dahilPaketSon}</p>
                                </div>
                            )}
                            {!form.isRental && (
                              <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #e5e7eb' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}>
                                  <input type="checkbox" checked={form.kopyaBasi} onChange={e => setForm({ ...form, kopyaBasi: e.target.checked })} />
                                  <span style={{ fontWeight: '600', fontSize: '0.875rem' }}>{t.cihaz.kopyaBasi}</span>
                                </label>
                                {form.kopyaBasi && (
                                  <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                      <div>
                                        <label style={lbl}>{doldur(t.cihaz.sayfaSiyah, { birim: b.simge })}</label>
                                        <input type="number" step="0.01" min="0" style={inp} value={form.pricePerBlack}
                                          onChange={e => setForm({ ...form, pricePerBlack: e.target.value })} />
                                      </div>
                                      <div>
                                        <label style={lbl}>{doldur(t.cihaz.sayfaRenkli, { birim: b.simge })}</label>
                                        <input type="number" step="0.01" min="0" style={inp} value={form.pricePerColor}
                                          onChange={e => setForm({ ...form, pricePerColor: e.target.value })} />
                                      </div>
                                    </div>
                                    <p style={{ fontSize: '0.72rem', color: '#6b7280', margin: 0 }}>{t.cihaz.kopyaBasiNot}</p>
                                  </div>
                                )}
                              </div>
                            )}
                        </div>

                        <div style={{ display: 'flex', gap: '0.75rem' }}>
                            <button onClick={save} disabled={saving} style={{
                                flex: 1, padding: '0.75rem', backgroundColor: '#3b82f6', color: 'white',
                                border: 'none', borderRadius: '0.5rem', fontWeight: '600', cursor: 'pointer',
                                opacity: saving ? 0.7 : 1,
                            }}>
                                {saving ? t.genel.kaydediliyor : t.genel.kaydet}
                            </button>
                            <button onClick={() => setOpen(false)} style={{
                                padding: '0.75rem 1.5rem', border: '1px solid #d1d5db', backgroundColor: 'white',
                                borderRadius: '0.5rem', cursor: 'pointer', color: '#374151',
                            }}>{t.genel.iptal}</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
