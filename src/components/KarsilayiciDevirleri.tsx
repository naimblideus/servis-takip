'use client';

/*
 * KARSILAYICI — "Insan istendi" listesi.
 *
 * Musteri yetkiliyle gorusmek istedi ya da asistan takildi. Telefonda arama
 * yetkiliye aktarilir (ya da mesai disi / aktarma numarasi yok diye
 * aktarilamaz); WhatsApp'ta bayiye buradan haber duser. Bayi "Gordum" der,
 * rozet duser; kayit silinmez.
 *
 * Butun metinler lib/telefon-ajani-metin.ts'ten (TR/EN).
 */
import { useCallback, useEffect, useState } from 'react';
import { useBicim, useDil } from '@/lib/i18n/client';
import { ajanMetni, numaraGoster } from '@/lib/telefon-ajani-metin';
import { kayitNoGoster } from '@/lib/telefon-ajani';

interface Devir {
  id: string;
  kanal: string;
  createdAt: string;
  arayanSon10: string;
  musteri: { id: string; name: string } | null;
  sebep: string;
  not: string | null;
  sonuc: string;
  goruldu: boolean;
  taslak: { id: string; kayitNo: number | null } | null;
}

export default function KarsilayiciDevirleri() {
  const b = useBicim();
  const { dil } = useDil();
  const m = ajanMetni(dil);
  const [secim, setSecim] = useState<'YENI' | 'HEPSI'>('YENI');
  const [liste, setListe] = useState<Devir[] | null>(null);
  const [mesgul, setMesgul] = useState<string | null>(null);

  const yukle = useCallback(async () => {
    try {
      const r = await fetch(`/api/telefon-ajani/devirler?secim=${secim}`);
      if (!r.ok) return;
      const d = await r.json();
      setListe(d.devirler ?? []);
    } catch {
      /* ag hatasi: eski liste kalsin */
    }
  }, [secim]);

  useEffect(() => {
    yukle();
    const id = window.setInterval(yukle, 60_000);
    return () => window.clearInterval(id);
  }, [yukle]);

  const gordum = async (id: string) => {
    setMesgul(id);
    try {
      await fetch(`/api/telefon-ajani/devirler/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ islem: 'goruldu' }),
      });
      await yukle();
    } finally {
      setMesgul(null);
    }
  };

  const yeniSayisi = liste?.filter((d) => !d.goruldu).length ?? 0;
  const kart: React.CSSProperties = {
    background: 'white', borderRadius: '0.75rem', boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
    padding: '1rem 1.15rem', marginBottom: '1rem', border: `1px solid ${yeniSayisi ? '#fca5a5' : '#e5e7eb'}`,
  };
  const cip = (bg: string, fg: string): React.CSSProperties => ({
    fontSize: '0.7rem', fontWeight: 700, color: fg, background: bg, borderRadius: 999, padding: '2px 8px', whiteSpace: 'nowrap',
  });
  const dugme = (ana: boolean): React.CSSProperties => ({
    padding: '0.4rem 0.85rem', borderRadius: '0.5rem', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer',
    background: ana ? '#0f2253' : 'white', color: ana ? 'white' : '#374151', border: `1px solid ${ana ? '#0f2253' : '#d1d5db'}`,
  });

  return (
    <section style={kart} aria-label={m.devir.baslik}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#7f1d1d' }}>
          {m.devir.baslik}
          {yeniSayisi > 0 && <span style={{ ...cip('#fee2e2', '#991b1b'), marginLeft: 8 }}>{yeniSayisi}</span>}
        </h2>
        <div style={{ display: 'flex', gap: 6 }}>
          {(['YENI', 'HEPSI'] as const).map((s) => (
            <button key={s} type="button" onClick={() => setSecim(s)} aria-pressed={secim === s} style={dugme(secim === s)}>
              {s === 'YENI' ? m.devir.yeniler : m.devir.tumu}
            </button>
          ))}
        </div>
      </div>
      <p style={{ margin: '0 0 0.6rem', color: '#6b7280', fontSize: '0.84rem', lineHeight: 1.5 }}>{m.devir.alt}</p>

      {liste === null && <div style={{ color: '#9ca3af', fontSize: '0.88rem' }}>{m.yukleniyor}</div>}
      {liste !== null && liste.length === 0 && <div style={{ color: '#6b7280', fontSize: '0.88rem' }}>{m.devir.bos}</div>}

      {liste?.map((d) => (
        <article key={d.id} style={{ borderTop: '1px solid #fee2e2', padding: '0.6rem 0', display: 'flex', gap: 10, justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0, flex: '1 1 320px' }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 3 }}>
              <span style={cip(d.kanal === 'TELEFON' ? '#e0e7ff' : '#dcfce7', d.kanal === 'TELEFON' ? '#3730a3' : '#166534')}>
                {m.kanal[d.kanal] ?? d.kanal}
              </span>
              <span style={cip('#fef3c7', '#92400e')}>{m.devir.sebep[d.sebep] ?? d.sebep}</span>
              {d.taslak?.kayitNo ? <span style={cip('#eef2ff', '#3730a3')}>{kayitNoGoster(d.taslak.kayitNo)}</span> : null}
              <span style={{ fontSize: '0.78rem', color: '#6b7280' }}>{b.tarihSaat(d.createdAt)}</span>
            </div>
            <div style={{ fontWeight: 700, color: '#111827', fontSize: '0.92rem' }}>
              {d.musteri ? d.musteri.name : m.taninmayan}
              <span style={{ fontWeight: 500, color: '#6b7280', fontSize: '0.84rem' }}>
                {' · '}{d.arayanSon10 ? numaraGoster(d.arayanSon10) : m.numaraGizli}
              </span>
            </div>
            <div style={{ fontSize: '0.84rem', color: '#374151', marginTop: 2 }}>{m.devir.sonuc[d.sonuc] ?? d.sonuc}</div>
            {d.not && <div style={{ fontSize: '0.86rem', color: '#111827', marginTop: 3, whiteSpace: 'pre-wrap' }}>{d.not}</div>}
          </div>
          {!d.goruldu && (
            <button type="button" disabled={mesgul === d.id} onClick={() => gordum(d.id)} style={dugme(true)}>
              {m.devir.gordum}
            </button>
          )}
        </article>
      ))}
    </section>
  );
}
