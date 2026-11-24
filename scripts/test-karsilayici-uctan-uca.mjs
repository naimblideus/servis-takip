// KARŞILAYICI — UÇTAN UCA, GERÇEK HTTP İSTEKLERİYLE (sahte Meta + sahte Retell)
// Çalıştır:  npm run build   (bir kez)
//            node scripts/test-karsilayici-uctan-uca.mjs
// Yerel veritabanı gerekir. Test KENDİ sunucusunu açar (next start, ayrı port,
// test ortam değişkenleriyle), bitince kapatır. Gerçek Meta'ya ve Retell'e
// HİÇBİR istek gitmez: Meta'nın Graph API'si yerine bu dosyadaki sahte sunucu
// cevap verir, Retell'in istekleri burada imzalanıp gönderilir.
//
// NEDEN BU TEST
// Karşılayıcı bayinin müşterisiyle bayi adına konuşuyor ve parası ayrı ödenen
// bir modül. Kütüphane testleri kuralları tek tek doğruluyor; bu test bir
// müşterinin WhatsApp'tan yazdığı, telefonla aradığı ve bayinin kaydı fişe
// çevirdiği günü UÇLAR üzerinden baştan sona yürütür. Üç şeyi kanıtlar:
//   1. WhatsApp'tan arıza kaydı: müşteri tanınır, cihaz ve aciliyet sorulur,
//      kayıt numarası (AK-12) yazılır; bayi onaylayınca fiş açılır.
//   2. Telefondan arıza kaydı: imzalı araç çağrılarıyla aynı yol; insan
//      istenince kayda geçer; görüşme metni Servis'te kalır.
//   3. Modülü olmayan bayide HİÇBİR ŞEY değişmez (düğmesi açık olsa bile).
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.KARSILAYICI_TEST_PORT || 3077);
const ADRES = `http://localhost:${PORT}`;

let gecti = 0, kaldi = 0;
const t = (ad, kosul, detay) => {
  if (kosul) { gecti++; console.log(`  ✓ ${ad}`); }
  else { kaldi++; console.log(`  ✗ ${ad}${detay !== undefined ? `\n      ${JSON.stringify(detay)?.slice(0, 600)}` : ''}`); }
};
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

if (!existsSync(join(KOK, '.next', 'BUILD_ID'))) {
  console.log('ATLANDI: derleme yok (önce npm run build).');
  process.exit(0);
}
const p = new PrismaClient();
try {
  await p.$queryRaw`SELECT 1`;
} catch {
  console.log('ATLANDI: yerel veritabanı yok.');
  process.exit(0);
}

// ── SAHTE META GRAPH (giden mesajlar buraya düşer) ───────────────────────
const gidenler = [];
const graf = http.createServer((req, res) => {
  let ham = '';
  req.on('data', (c) => { ham += c; });
  req.on('end', () => {
    let govde = null;
    try { govde = JSON.parse(ham); } catch { /* boş */ }
    gidenler.push({ yol: req.url, yetki: req.headers.authorization, govde });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ messaging_product: 'whatsapp', messages: [{ id: `wamid.sahte.${gidenler.length}.${Date.now()}` }] }));
  });
});
await new Promise((r) => graf.listen(0, '127.0.0.1', r));
const GRAF_PORT = graf.address().port;

// ── TEST ORTAMI ──────────────────────────────────────────────────────────
const META_SIRRI = crypto.randomBytes(16).toString('hex');
const PLATFORM_ID = `9${Date.now()}`.slice(0, 15);
const RETELL_ANAHTAR = `key_${crypto.randomBytes(12).toString('hex')}`;
const ARAC_SIRRI = crypto.randomBytes(20).toString('hex');

const sunucu = spawn(process.execPath, [join(KOK, 'node_modules/next/dist/bin/next'), 'start', '-p', String(PORT)], {
  cwd: KOK,
  env: {
    ...process.env,
    NODE_ENV: 'production',
    NEXTAUTH_URL: ADRES,
    AUTH_URL: ADRES,
    AUTH_TRUST_HOST: 'true',
    ZAMANLAYICI: 'kapali', // zamanlanmış işler (fatura, hatırlatma) bu sunucuda koşmasın
    WHATSAPP_APP_SECRET: META_SIRRI,
    WHATSAPP_VERIFY_TOKEN: 'dogrulama-testi',
    WHATSAPP_TOKEN: 'sahte-jeton',
    WHATSAPP_PHONE_ID: PLATFORM_ID,
    WHATSAPP_GRAPH_KOK: `http://127.0.0.1:${GRAF_PORT}`,
    RETELL_API_KEY: RETELL_ANAHTAR,
    VOICE_TOOL_SECRET: ARAC_SIRRI,
    KARSILAYICI_KAPALI: '',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let sunucuCiktisi = '';
sunucu.stdout.on('data', (c) => { sunucuCiktisi += c; });
sunucu.stderr.on('data', (c) => { sunucuCiktisi += c; });

let ayakta = false;
for (let i = 0; i < 120 && !ayakta; i++) {
  try {
    const r = await fetch(`${ADRES}/api/voice/webhook`, { method: 'POST', body: '{}' });
    ayakta = r.status === 401;
  } catch { await bekle(500); }
}
if (!ayakta) {
  console.log('KALDI: sunucu açılmadı.\n' + sunucuCiktisi.slice(-2000));
  sunucu.kill();
  graf.close();
  await p.$disconnect();
  process.exit(1);
}

// ── YARDIMCILAR ──────────────────────────────────────────────────────────
const damga = Date.now();
const rastgeleTel = () => `5${String(crypto.randomInt(100_000_000, 999_999_999))}`;
async function bosNumara() {
  for (;;) {
    const s10 = rastgeleTel();
    const var_ = await p.$queryRaw`SELECT 1 FROM "Customer" WHERE right(regexp_replace("phone", '[^0-9]', '', 'g'), 10) = ${s10} LIMIT 1`;
    if (!var_.length) return s10;
  }
}

let waSayac = 0;
async function waYaz(s10, metin, kimlik = `wamid.test.${damga}.${++waSayac}`, imza = true) {
  const from = `90${s10}`;
  const govde = {
    object: 'whatsapp_business_account',
    entry: [{ id: 'waba-test', changes: [{ field: 'messages', value: {
      messaging_product: 'whatsapp',
      metadata: { display_phone_number: '908500000000', phone_number_id: PLATFORM_ID },
      contacts: [{ wa_id: from, profile: { name: 'Test Müşteri' } }],
      messages: [{ from, id: kimlik, timestamp: String(Math.floor(Date.now() / 1000)), type: 'text', text: { body: metin } }],
    } }] }],
  };
  const ham = JSON.stringify(govde);
  const imzaDegeri = 'sha256=' + crypto.createHmac('sha256', imza ? META_SIRRI : 'yanlis-sir').update(ham, 'utf8').digest('hex');
  const once = gidenler.length;
  const r = await fetch(`${ADRES}/api/whatsapp/webhook`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-hub-signature-256': imzaDegeri }, body: ham,
  });
  return { durum: r.status, kimlik, yeniGidenler: gidenler.slice(once) };
}
const gidenMetin = (g) => g.map((x) => x.govde?.text?.body ?? '').join('\n---\n');

const retellImza = (ham, anahtar = RETELL_ANAHTAR) => {
  const ms = Date.now();
  return `v=${ms},d=${crypto.createHmac('sha256', anahtar).update(ham + ms, 'utf8').digest('hex')}`;
};
async function retellPost(yol, govde, { sir = ARAC_SIRRI, imzali = true } = {}) {
  const ham = JSON.stringify(govde);
  const r = await fetch(`${ADRES}${yol}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(sir ? { 'x-nextus-tool-secret': sir } : {}),
      ...(imzali ? { 'x-retell-signature': retellImza(ham) } : {}),
    },
    body: ham,
  });
  let veri = null;
  try { veri = await r.json(); } catch { /* 204 */ }
  return { durum: r.status, veri };
}
const arac = (agentId, callId, fromS10, name, args = {}) =>
  retellPost('/api/voice/tools', { name, call: { call_id: callId, agent_id: agentId, from_number: fromS10 ? `+90${fromS10}` : 'anonymous', to_number: '+908500000000' }, args });

async function girisYap(eposta, sifre) {
  const csrfY = await fetch(`${ADRES}/api/auth/csrf`);
  const cerezler = (csrfY.headers.getSetCookie?.() ?? []).map((c) => c.split(';')[0]);
  const { csrfToken } = await csrfY.json();
  const y = await fetch(`${ADRES}/api/auth/callback/credentials`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', cookie: cerezler.join('; ') },
    body: new URLSearchParams({ email: eposta, password: sifre, csrfToken, redirect: 'false', json: 'true' }),
    redirect: 'manual',
  });
  for (const c of (y.headers.getSetCookie?.() ?? [])) cerezler.push(c.split(';')[0]);
  return cerezler.join('; ');
}
const istekYap = (cerez) => async (yol, yontem = 'GET', govde) => {
  const r = await fetch(`${ADRES}${yol}`, {
    method: yontem,
    headers: { cookie: cerez, ...(govde ? { 'Content-Type': 'application/json' } : {}) },
    body: govde ? JSON.stringify(govde) : undefined,
    redirect: 'manual',
  });
  let veri = null;
  try { veri = await r.json(); } catch { /* boş */ }
  return { durum: r.status, veri };
};

// ── KURULUM: iki bayi (A: modül var · B: modül yok, düğmesi açık) ─────────
const ON_EK = 'karsilayici-uu-';
await p.tenant.deleteMany({ where: { slug: { startsWith: ON_EK } } });
const SIFRE = 'test1234';
const hash = await bcrypt.hash(SIFRE, 10);
const PAKET = ['INVOICING', 'TRACKING', 'MARKETPLACE', 'ROUTE', 'REVENUE_RISK', 'PORTAL'];
const yedi = String(damga).slice(-7);
const HAT_A = `90850${yedi}`;
const HAT_B = `90851${yedi}`;

const A = await p.tenant.create({ data: { name: 'Karşılayıcı Test A', slug: `${ON_EK}a-${damga}`, plan: 'professional', modules: [...PAKET, 'KARSILAYICI'] } });
const B = await p.tenant.create({ data: { name: 'Karşılayıcı Test B', slug: `${ON_EK}b-${damga}`, plan: 'professional', modules: PAKET } });

try {
  const yonA = await p.user.create({ data: { tenantId: A.id, email: `karsi-a-${damga}@test.local`, name: 'A Yönetici', passwordHash: hash, role: 'ADMIN', isActive: true } });
  const tekA = await p.user.create({ data: { tenantId: A.id, email: `karsi-a-tek-${damga}@test.local`, name: 'A Teknisyen', passwordHash: hash, role: 'TECHNICIAN', isActive: true } });
  await p.user.create({ data: { tenantId: B.id, email: `karsi-b-${damga}@test.local`, name: 'B Yönetici', passwordHash: hash, role: 'ADMIN', isActive: true } });

  const [telA1, telA2, telB1, telYabanci] = [await bosNumara(), await bosNumara(), await bosNumara(), await bosNumara()];
  const bicim = (s10) => `0${s10.slice(0, 3)} ${s10.slice(3, 6)} ${s10.slice(6, 8)} ${s10.slice(8)}`;
  const mA1 = await p.customer.create({ data: { tenantId: A.id, name: 'Şifa Hastanesi', phone: bicim(telA1), district: 'Kadıköy' } });
  const mA2 = await p.customer.create({ data: { tenantId: A.id, name: 'Deniz Muhasebe', phone: `+90${telA2}` } });
  const mB1 = await p.customer.create({ data: { tenantId: B.id, name: 'B Müşterisi', phone: telB1 } });
  const cihaz = (tenantId, customerId, brand, model, serialNo) =>
    p.device.create({ data: { tenantId, customerId, brand, model, serialNo, publicCode: `UU-${serialNo}`, qrTokenHash: `uu-${serialNo}` } });
  const kyo = await cihaz(A.id, mA1.id, 'Kyocera', 'TASKalfa 2554ci', `KY${damga}`);
  await cihaz(A.id, mA1.id, 'HP', 'LaserJet M404', `HP${damga}`);
  const tekCihaz = await cihaz(A.id, mA2.id, 'Canon', 'iR 2520', `CN${damga}`);
  await cihaz(B.id, mB1.id, 'Kyocera', 'ECOSYS M3655', `KB${damga}`);

  const asilA = `uu-asil-a-${damga}`, aktarA = `uu-aktar-a-${damga}`;
  const asilB = `uu-asil-b-${damga}`, aktarB = `uu-aktar-b-${damga}`;
  await p.telefonAjani.create({ data: { tenantId: A.id, acik: true, retellAgentId: asilA, retellAktarmaAgentId: aktarA, hatNumarasi: HAT_A, aktarmaTelefonu: '+905320000001' } });
  await p.telefonAjani.create({ data: { tenantId: B.id, acik: true, retellAgentId: asilB, retellAktarmaAgentId: aktarB, hatNumarasi: HAT_B, aktarmaTelefonu: '+905320000002' } });

  // ── 0 · FAIL-CLOSED ────────────────────────────────────────────────────
  console.log('\n0 · Kapılar kapalı başlar (imzasız istek hiçbir şey yazmaz)\n');
  const sahteMeta = await waYaz(telA1, 'yazıcı bozuk', `wamid.sahte.${damga}`, false);
  t('★ yanlış Meta imzası → 403, mesaj kaydedilmez',
    sahteMeta.durum === 403 && !(await p.whatsAppMessage.findUnique({ where: { waMessageId: sahteMeta.kimlik } })), sahteMeta.durum);
  t('★ araç ucu: sır yok → 401', (await retellPost('/api/voice/tools', { name: 'musteri_tani', call: { agent_id: asilA, call_id: 'x' } }, { sir: null })).durum === 401);
  t('★ araç ucu: imza yok → 401', (await retellPost('/api/voice/tools', { name: 'musteri_tani', call: { agent_id: asilA, call_id: 'x' } }, { imzali: false })).durum === 401);
  t('★ olay ucu: imza yok → 401', (await retellPost('/api/voice/webhook', { event: 'call_inbound', call_inbound: { to_number: `+${HAT_A}` } }, { sir: null, imzali: false })).durum === 401);

  // ── 1 · WHATSAPP'TAN ARIZA KAYDI ───────────────────────────────────────
  console.log('\n1 · WhatsApp\'tan arıza kaydı (bayi A, modül var)\n');
  const w1 = await waYaz(telA1, 'Yazıcı kağıt sıkıştırıyor, baskı alamıyoruz');
  const k1 = await p.ajanTaslagi.findFirst({ where: { tenantId: A.id, kanal: 'WHATSAPP', arayanSon10: telA1 } });
  t('Meta\'ya her koşulda 200', w1.durum === 200, w1.durum);
  t('★ arıza kaydı açıldı: müşteri tanındı, kayıt numarası var', Boolean(k1) && k1.customerId === mA1.id && Number.isInteger(k1.kayitNo) && k1.durum === 'BEKLIYOR', k1);
  t('★ müşteriye kayıt numarası yazıldı (AK-…) ve iki cihazı olduğu için cihaz soruldu',
    w1.yeniGidenler.length === 1 && gidenMetin(w1.yeniGidenler).includes(`AK-${k1?.kayitNo}`) && /seri numarasını/.test(gidenMetin(w1.yeniGidenler)), gidenMetin(w1.yeniGidenler));
  t('cevap müşterinin numarasına, bayinin adıyla', w1.yeniGidenler[0]?.govde?.to === `90${telA1}` && gidenMetin(w1.yeniGidenler).includes('Karşılayıcı Test A'));
  t('cihaz belirsiz, cihaz cevabı bekleniyor', k1?.deviceId === null && k1?.bekledigi === 'CIHAZ');
  t('★ fiş AÇILMADI (kaydı bayi onaylar)', (await p.serviceTicket.count({ where: { tenantId: A.id } })) === 0);
  t('botun yazdığı da sohbette (GIDEN)', (await p.whatsAppMessage.count({ where: { tenantId: A.id, yon: 'GIDEN' } })) === 1);

  const w2 = await waYaz(telA1, `seri no ${kyo.serialNo}`);
  const k1b = await p.ajanTaslagi.findUnique({ where: { id: k1.id } });
  t('★ seri numarasıyla doğru cihaz bağlandı', k1b.deviceId === kyo.id && k1b.cihazNeden === 'SERI', k1b);
  t('★ ardından aciliyet soruldu (tek seferde tek soru)', /İşiniz tamamen durdu mu/.test(gidenMetin(w2.yeniGidenler)) && k1b.bekledigi === 'ACIL', gidenMetin(w2.yeniGidenler));

  const w3 = await waYaz(telA1, 'Evet');
  const k1c = await p.ajanTaslagi.findUnique({ where: { id: k1.id } });
  t('★ "Evet" → kayıt ACİL işaretlendi', k1c.acil === true && k1c.bekledigi === null && /acil olarak işaretledik/.test(gidenMetin(w3.yeniGidenler)), [k1c.acil, gidenMetin(w3.yeniGidenler)]);
  const tekrar = await waYaz(telA1, 'Evet', w3.kimlik);
  t('★ Meta aynı mesajı tekrar gönderirse ikinci cevap gitmez', tekrar.durum === 200 && tekrar.yeniGidenler.length === 0);

  const w4 = await waYaz(telA2, 'Toner bitti, iş durdu');
  const k2 = await p.ajanTaslagi.findFirst({ where: { tenantId: A.id, kanal: 'WHATSAPP', arayanSon10: telA2 } });
  t('tek cihazlı müşteride cihaz kendiliğinden; "iş durdu" acil sayıldı, soru sorulmadı',
    k2?.deviceId === tekCihaz.id && k2?.acil === true && k2?.bekledigi === null && !/\?/.test(gidenMetin(w4.yeniGidenler)), [k2, gidenMetin(w4.yeniGidenler)]);
  t('★ iki kaydın numarası farklı', Number.isInteger(k2?.kayitNo) && k2.kayitNo !== k1.kayitNo);

  const w5 = await waYaz(telA1, `AK-${k1.kayitNo} ne durumda?`);
  t('★ kayıt numarasıyla durum: "onay bekliyor"', /onay bekliyor/.test(gidenMetin(w5.yeniGidenler)), gidenMetin(w5.yeniGidenler));
  const w5b = await waYaz(telA2, `AK-${k1.kayitNo} ne durumda?`);
  t('★ başkasının kayıt numarası sorulursa durum SÖYLENMEZ', !/onay bekliyor|dönüştü/.test(gidenMetin(w5b.yeniGidenler)), gidenMetin(w5b.yeniGidenler));

  const w6 = await waYaz(telA1, 'Yetkiliyle görüşmek istiyorum lütfen');
  const d1 = await p.ajanDevri.findFirst({ where: { tenantId: A.id, kanal: 'WHATSAPP', kaynakKimlik: w6.kimlik } });
  t('★ insan isteği KAYDA GEÇTİ ve bayiye işaret düştü', d1?.sebep === 'musteri_istedi' && d1?.sonuc === 'BILDIRILDI' && d1?.customerId === mA1.id && d1?.gorulduAt === null, d1);
  t('müşteriye "yetkilimize ilettim" yazıldı', /yetkilimize ilettim/.test(gidenMetin(w6.yeniGidenler)), gidenMetin(w6.yeniGidenler));

  const yab = await waYaz(telYabanci, 'yazıcı çalışmıyor acil');
  t('★ tanınmayan numaraya cevap yok, kayıt yok', yab.durum === 200 && yab.yeniGidenler.length === 0 && (await p.ajanTaslagi.count({ where: { arayanSon10: telYabanci } })) === 0);

  // ── 2 · BAYİ KAYDI ONAYLAR → FİŞ ───────────────────────────────────────
  console.log('\n2 · Bayi kaydı görür, konuşmayı okur, onaylar\n');
  const istekA = istekYap(await girisYap(yonA.email, SIFRE));
  const roz1 = await istekA('/api/rozetler');
  t('giriş yapıldı; menü rozeti = 2 bekleyen kayıt + 1 görülmemiş insan çağrısı', roz1.durum === 200 && roz1.veri?.ajanTaslak === 3, roz1);
  const liste = await istekA('/api/telefon-ajani/taslaklar');
  const satir1 = liste.veri?.taslaklar?.find((x) => x.id === k1.id);
  t('liste kayıt numarasını taşır; acil önce', satir1?.kayitNo === k1.kayitNo && liste.veri?.taslaklar?.[0]?.acil === true, liste.veri?.taslaklar?.map((x) => [x.kayitNo, x.acil]));
  const konusma = await istekA(`/api/telefon-ajani/taslaklar/${k1.id}/konusma`);
  t('★ WhatsApp konuşması Servis\'ten okunur (müşteri + giden)',
    konusma.durum === 200 && konusma.veri?.satirlar?.some((x) => x.kim === 'MUSTERI' && /kağıt sıkıştırıyor/.test(x.metin)) && konusma.veri?.satirlar?.some((x) => x.kim === 'GIDEN' && x.metin.includes(`AK-${k1.kayitNo}`)), konusma.veri);

  const onceGiden = gidenler.length;
  const onay = await istekA(`/api/telefon-ajani/taslaklar/${k1.id}`, 'POST', { islem: 'onayla', deviceId: kyo.id, assignedUserId: tekA.id });
  const fis = onay.veri?.ticketId ? await p.serviceTicket.findUnique({ where: { id: onay.veri.ticketId } }) : null;
  t('★ bayi onayladı: fiş açıldı, teknisyen atandı, acil → yüksek öncelik',
    onay.durum === 200 && fis?.assignedUserId === tekA.id && fis?.priority === 'HIGH' && fis?.deviceId === kyo.id, [onay, fis?.priority]);
  t('fiş notunda kanal ve kayıt numarası', (fis?.notes ?? '').includes('WhatsApp') && (fis?.notes ?? '').includes(`AK-${k1.kayitNo}`), fis?.notes);
  const bildirim = gidenMetin(gidenler.slice(onceGiden));
  t('★ müşteriye "AK-… için SF-… açıldı" yazıldı (24 saat penceresi içinde)', bildirim.includes(`AK-${k1.kayitNo}`) && bildirim.includes(onay.veri?.ticketNumber ?? '???'), bildirim);
  const w7 = await waYaz(telA1, `AK-${k1.kayitNo} ne oldu`);
  t('★ müşteri kayıt numarasıyla sorunca fiş numarası ve durumu', gidenMetin(w7.yeniGidenler).includes(onay.veri?.ticketNumber ?? '???'), gidenMetin(w7.yeniGidenler));

  const devirler = await istekA('/api/telefon-ajani/devirler');
  t('insan çağrıları listesi', devirler.veri?.devirler?.some((x) => x.id === d1.id && x.sebep === 'musteri_istedi'), devirler.veri);
  const gor = await istekA(`/api/telefon-ajani/devirler/${d1.id}`, 'POST', { islem: 'goruldu' });
  const roz2 = await istekA('/api/rozetler');
  t('"Gördüm" → rozet düşer, kayıt kalır', gor.durum === 200 && roz2.veri?.ajanTaslak === 1 && Boolean(await p.ajanDevri.findUnique({ where: { id: d1.id } })), roz2.veri);

  // ── 3 · TELEFONDAN ARIZA KAYDI ─────────────────────────────────────────
  console.log('\n3 · Telefondan arıza kaydı (sahte Retell, bayi A)\n');
  const gelen = await retellPost('/api/voice/webhook', { event: 'call_inbound', call_inbound: { from_number: `+90${telA1}`, to_number: `+${HAT_A}` } }, { sir: null });
  t('★ gelen arama asıl asistana', gelen.durum === 200 && gelen.veri?.call_inbound?.override_agent_id === asilA, gelen);
  const cagri = `call_uu_${damga}_1`;
  const tani = await arac(asilA, cagri, telA1, 'musteri_tani');
  t('müşteri numarasından tanındı (ad söylenmez)', tani.veri?.tanindi === true && !tani.veri?.soyle.includes('Şifa'), tani.veri);
  const cb = await arac(asilA, cagri, telA1, 'cihaz_bul', { model: 'Kyocera 2554ci' });
  t('cihaz modelden bulundu (cihaz bilgisi okunmaz)', /not aldım/.test(cb.veri?.soyle ?? '') && !/TASKalfa/.test(cb.veri?.soyle ?? ''), cb.veri);
  const ta = await arac(asilA, cagri, telA1, 'taslak_ac', { ariza: 'Ekranda C6000 hatası var', model: 'Kyocera 2554ci', acil: true });
  const k3 = await p.ajanTaslagi.findFirst({ where: { tenantId: A.id, kanal: 'TELEFON', kaynakKimlik: cagri } });
  t('★ telefondan arıza kaydı: cihaz, arıza, aciliyet, müşteri', k3?.deviceId === kyo.id && k3?.acil === true && k3?.customerId === mA1.id && /C6000/.test(k3?.arizaMetni ?? ''), k3);
  t('★ asistan kayıt numarasını söyler', Number.isInteger(k3?.kayitNo) && (ta.veri?.soyle ?? '').includes(`kayıt numaranız ${k3.kayitNo}`), ta.veri);
  t('★ telefonda da fiş AÇILMADI', (await p.serviceTicket.count({ where: { tenantId: A.id } })) === 1);
  const sor = await arac(asilA, cagri, telA1, 'fis_durumu', { fis_no: String(k3.kayitNo) });
  t('aynı çağrıda kayıt numarasıyla durum', /onay bekliyor/.test(sor.veri?.soyle ?? ''), sor.veri);
  const dv = await arac(asilA, cagri, telA1, 'insana_devret', { sebep: 'musteri_istedi', not: 'Teknisyenle konuşmak istiyor' });
  const d2 = await p.ajanDevri.findFirst({ where: { tenantId: A.id, kanal: 'TELEFON', kaynakKimlik: cagri } });
  t('★ "insan istiyorum" → bayiyi çağırır ve KAYDA GEÇER (kayıtla bağlı)',
    d2?.sebep === 'musteri_istedi' && d2?.taslakId === k3.id && ['AKTARILDI', 'MESAI_DISI'].includes(d2?.sonuc) && (d2.sonuc === 'AKTARILDI' ? dv.veri?.devret === true : dv.veri?.devret === false), [d2, dv.veri]);
  const takil = await arac(asilA, `call_uu_${damga}_2`, telA2, 'boyle_bir_arac_yok');
  const d3 = await p.ajanDevri.findFirst({ where: { tenantId: A.id, kanal: 'TELEFON', kaynakKimlik: `call_uu_${damga}_2` } });
  t('★ asistan takılırsa aktarır ve "takıldı" diye kayda geçer', takil.veri?.devret === true && d3?.sebep === 'hata', [takil.veri, d3]);

  const bitti = await retellPost('/api/voice/webhook', {
    event: 'call_ended',
    call: {
      call_id: cagri, agent_id: asilA, from_number: `+90${telA1}`, to_number: `+${HAT_A}`,
      start_timestamp: Date.now() - 95_000, end_timestamp: Date.now(), disconnection_reason: 'call_transfer',
      transcript: 'Agent: Merhaba, Karşılayıcı Test A teknik servis hattı.\nUser: Yazıcıda C6000 hatası var.\nAgent: Arıza kaydınızı aldım.',
      recording_url: 'https://ornek.test/kayit.wav',
    },
  }, { sir: null });
  const gr = await p.ajanGorusmesi.findFirst({ where: { tenantId: A.id, callId: cagri } });
  t('★ görüşme bitti → konuşmanın metni Servis\'te kaldı (ses kaydı adresi tutulmadı)',
    bitti.durum === 204 && /C6000/.test(gr?.metin ?? '') && gr?.aktarildi === true && gr?.sureSn >= 90 && !JSON.stringify(gr).includes('kayit.wav'), [bitti.durum, gr]);
  await retellPost('/api/voice/webhook', { event: 'call_ended', call: { call_id: cagri, agent_id: asilA, transcript: 'Agent: tekrar' } }, { sir: null });
  t('Retell aynı olayı tekrar gönderirse tek satır', (await p.ajanGorusmesi.count({ where: { tenantId: A.id, callId: cagri } })) === 1);
  const konusma3 = await istekA(`/api/telefon-ajani/taslaklar/${k3.id}/konusma`);
  t('bayi telefon görüşmesini kaydın yanında okur', konusma3.veri?.satirlar?.length >= 1 && konusma3.veri?.kanal === 'TELEFON', konusma3.veri);
  const bilinmeyenAjan = await retellPost('/api/voice/webhook', { event: 'call_ended', call: { call_id: `yabanci_${damga}`, agent_id: 'baska-urunun-ajani', transcript: 'Agent: x' } }, { sir: null });
  t('★ tanınmayan ajanın görüşmesi saklanmaz', bilinmeyenAjan.durum === 204 && (await p.ajanGorusmesi.count({ where: { callId: `yabanci_${damga}` } })) === 0);

  const cagriY = `call_uu_${damga}_3`;
  const yabTel = await arac(asilA, cagriY, telYabanci, 'taslak_ac', { ariza: 'Fotokopi çalışmıyor', firma: 'Yeni Firma Ltd', ad: 'Ayşe' });
  const kY = await p.ajanTaslagi.findFirst({ where: { tenantId: A.id, kaynakKimlik: cagriY } });
  t('tanınmayan arayanın kaydı da alınır (firma, ad), numarası söylenir', kY?.customerId === null && kY?.firmaAdi === 'Yeni Firma Ltd' && (yabTel.veri?.soyle ?? '').includes(`${kY?.kayitNo}`), [kY, yabTel.veri]);

  // ── 4 · MODÜL YOK → HİÇBİR ŞEY DEĞİŞMEZ ───────────────────────────────
  console.log('\n4 · Modülü olmayan bayi (B): düğmesi açık olsa bile etkisiz\n');
  const wb = await waYaz(telB1, 'Yazıcı arıza veriyor, kağıt sıkışıyor');
  t('★ WhatsApp mesajı gelen kutusuna düşer (eskisi gibi)', wb.durum === 200 && (await p.whatsAppMessage.count({ where: { tenantId: B.id, yon: 'GELEN' } })) === 1);
  t('★ arıza kaydı AÇILMAZ, kayıt numarası yazılmaz, insan çağrısı yok',
    (await p.ajanTaslagi.count({ where: { tenantId: B.id } })) === 0 && !gidenMetin(wb.yeniGidenler).includes('AK-') && (await p.ajanDevri.count({ where: { tenantId: B.id } })) === 0, gidenMetin(wb.yeniGidenler));
  t('eski otomatik cevap aynen çalışır', /Mesajınız bize ulaştı/.test(gidenMetin(wb.yeniGidenler)), gidenMetin(wb.yeniGidenler));
  const gelenB = await retellPost('/api/voice/webhook', { event: 'call_inbound', call_inbound: { to_number: `+${HAT_B}` } }, { sir: null });
  t('★ gelen arama yalnız aktarma ajanına (bot konuşmaz, hat açık)', gelenB.veri?.call_inbound?.override_agent_id === aktarB, gelenB.veri);
  const aracB = await arac(asilB, `call_uu_b_${damga}`, telB1, 'taslak_ac', { ariza: 'bozuk' });
  t('★ araç çağrılsa bile yalnız aktarır, kayıt açmaz', aracB.veri?.devret === true && (await p.ajanTaslagi.count({ where: { tenantId: B.id } })) === 0, aracB.veri);
  await retellPost('/api/voice/webhook', { event: 'call_ended', call: { call_id: `call_uu_b_${damga}`, agent_id: aktarB, transcript: 'Agent: bağlıyorum' } }, { sir: null });
  t('★ görüşme metni saklanmaz', (await p.ajanGorusmesi.count({ where: { tenantId: B.id } })) === 0);
  await p.telefonAjani.update({ where: { tenantId: B.id }, data: { acik: false } });
  const istekB = istekYap(await girisYap(`karsi-b-${damga}@test.local`, SIFRE));
  const ac = await istekB('/api/telefon-ajani/ayar', 'PATCH', { acik: true });
  t('★ modülü olmayan bayi asistanı AÇAMAZ (403)', ac.durum === 403 && !(await p.telefonAjani.findUnique({ where: { tenantId: B.id } })).acik, ac);
  const ayarB = await istekB('/api/telefon-ajani/ayar');
  t('ayar ekranı modülün olmadığını söyler', ayarB.veri?.modul === false, ayarB.veri?.modul);

  // ── 5 · BAYİLER ARASI SIZINTI YOK ─────────────────────────────────────
  console.log('\n5 · Bayiler arası sızıntı yok\n');
  t('★ B, A\'nın kaydının konuşmasını okuyamaz', (await istekB(`/api/telefon-ajani/taslaklar/${k1.id}/konusma`)).durum === 404);
  t('★ B, A\'nın insan çağrısını "gördüm" yapamaz', (await istekB(`/api/telefon-ajani/devirler/${d1.id}`, 'POST', { islem: 'goruldu' })).durum === 404);
  t('★ B, A\'nın kaydını onaylayamaz', (await istekB(`/api/telefon-ajani/taslaklar/${k2.id}`, 'POST', { islem: 'onayla', deviceId: tekCihaz.id })).durum === 404);
} finally {
  await p.tenant.deleteMany({ where: { slug: { startsWith: ON_EK } } }).catch((e) => console.log('  ! temizlik:', e.message));
  await p.$disconnect();
  sunucu.kill();
  graf.close();
}

const hatalar = sunucuCiktisi.split('\n').filter((l) => /\[(karsilayici|telefon-ajani|ses-cekirdek|whatsapp-webhook)\]/.test(l));
if (hatalar.length) console.log('\nSunucu günlüğündeki ilgili satırlar:\n' + hatalar.slice(0, 20).join('\n'));
console.log(`\n${gecti} geçti, ${kaldi} kaldı`);
process.exit(kaldi ? 1 : 0);
