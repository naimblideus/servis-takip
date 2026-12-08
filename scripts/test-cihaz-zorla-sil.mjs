// FATURALANMAMIŞ SAYFALI CİHAZI SİLME — "Emin misiniz?" ile
// Çalıştır:  node scripts/test-cihaz-zorla-sil.mjs   (sunucu ya da DB istemez)
//
// NEDEN BU TEST
// Sahadan (2026-12-08): makine değişti, teknisyen yeni makinenin sayacını eski
// makinenin kaydına yazdı; iki ayrı makinenin sayaç farkı 18.409 sayfa /
// ₺7.363,60 "ücret" gibi göründü. Bayi eski makineyi silmek istedi, sistem
// "faturalanmamış sayfaları var, silinemez" deyip kesin reddetti — çıkış yoktu.
// Kilitli olanlar:
//   · ilk silme isteği yine reddedilir (sessizce sayfa kaybolmaz) ama yanıt
//     kaç sayfa ve ne tutar gideceğini taşır;
//   · ekran bunu sayfa + tutarla sorar, "eminim" derse ?zorla=1 ile siler;
//   · zorla silme denetim kaydına düşer (cihazla birlikte silinmez);
//   · ücretsize çevirme (PATCH) korumasına dokunulmadı.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK } from './_derle.mjs';

let gecti = 0, kaldi = 0;
const t = (ad, kosul) => {
  if (kosul) { gecti++; console.log(`  ✓ ${ad}`); }
  else { kaldi++; console.log(`  ✗ ${ad}`); }
};
const oku = (y) => readFileSync(join(KOK, y), 'utf8');

const uc = oku('src/app/api/devices/[id]/route.ts');
const sil = uc.slice(uc.indexOf('export async function DELETE'));
const guncelle = uc.slice(uc.indexOf('export async function PATCH'), uc.indexOf('export async function DELETE'));
const panel = oku('src/components/DeviceEditPanel.tsx');
const tr = oku('src/lib/i18n/tr.ts');
const en = oku('src/lib/i18n/en.ts');

console.log('\nUç (DELETE /api/devices/[id])');
t('onaysız istek faturasız sayfada 409 döner', /faturasiz && !zorla[\s\S]{0,120}FATURALANMAMIS_SAYFA_VAR_SILINEMEZ', 409/.test(sil));
t('409 yanıtı sayfa ve tutarı taşır', /code: 'FATURASIZ_SAYFA', sayfa: faturasiz\.sayfa, tutar: faturasiz\.tutar/.test(sil));
t('onay yalnız ?zorla=1 ile verilir', /searchParams\.get\('zorla'\) === '1'/.test(sil));
t('zorla silme denetim kaydına düşer', /if \(faturasiz\)[\s\S]{0,80}writeAudit\([\s\S]{0,200}CIHAZ_FATURASIZ_SAYFAYLA_SILINDI/.test(sil));
t('silme hâlâ yalnız bu bayinin cihazında (IDOR)', /deleteMany\(\{ where: \{ id, tenantId: user\.tenantId \} \}\)/.test(sil) && /findFirst\(\{\s*where: \{ id, tenantId: user\.tenantId \}/.test(sil));
t('ücretsize çevirme koruması (PATCH) aynen duruyor', /!sayfaUcretliMi\(sonra\) && \(await faturasizSayfaVar\(user\.tenantId, existing\)\)[\s\S]{0,80}FATURALANMAMIS_SAYFA_VAR_UCRETSIZ/.test(guncelle));

console.log('\nEkran (DeviceEditPanel)');
t('409 FATURASIZ_SAYFA gelince sayfa + tutarla sorar', /d\.code !== 'FATURASIZ_SAYFA'/.test(panel) && /confirm\(doldur\(t\.cihaz\.faturasizSilSor, \{ sayfa: b\.sayi\(/.test(panel));
t('"eminim" denirse ?zorla=1 ile yeniden ister', /if \(!confirm\(doldur\(t\.cihaz\.faturasizSilSor[\s\S]{0,140}\?zorla=1`, \{ method: 'DELETE' \}\)/.test(panel));
t('başka 409 (ör. bulunamadı) sorusuz hata olarak gösterilir', /d\.code !== 'FATURASIZ_SAYFA'\) \{\s*alert\(/.test(panel));

console.log('\nSözlük');
t('tr: faturasizSilSor sayfa + tutar yer tutucuları', /faturasizSilSor: '[^']*\{sayfa\}[^']*\{tutar\}[^']*emin misiniz\?'/.test(tr));
t('en: faturasizSilSor sayfa + tutar yer tutucuları', /faturasizSilSor: '[^']*\{sayfa\}[^']*\{tutar\}[^']*'/.test(en));
t('tr: cihaz silme sorusunda yazım hatası yok ("isteriyor")', !/cihazını silmek isteriyor/.test(tr));

console.log(`\n${gecti} geçti, ${kaldi} kaldı\n`);
process.exit(kaldi ? 1 : 0);
