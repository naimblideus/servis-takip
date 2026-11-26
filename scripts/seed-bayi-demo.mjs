/**
 * ICP DEMO HESABI — "tam bizim gibi bir bayi" hissi veren demo.
 *
 * ⚠️ BURADAKİ HER İSİM VE RAKAM UYDURMADIR. Gerçek bir bayinin ya da
 * müşterisinin adı, fiyatı, cihaz sayısı bu dosyaya GİRMEZ.
 *
 * ── NEDEN AYRI BİR DEMO ──────────────────────────────────────────────────
 * Eskiden `seed-demo.mjs` landing demosunu ayrı ve küçük kuruyordu; artık o
 * hesap da burada (6. hesap, aşağıda). Bu dosya
 * SAHADA GÖSTERİLEN demo: 14 müşteri, 40+ makine, 12 aylık geçmiş. Amacı,
 * karşısındaki bayinin ekrana bakıp "bu benim işim" demesi.
 *
 * ── EKRANLAR BOŞ KALMASIN ────────────────────────────────────────────────
 * Bu depoda ölçülmüş bir ders var: boş ekran anlatmıyor, kimse doldurmuyor
 * (854 cihazın 853'ünde toner verimi boştu). Demoda her ekranın gösterecek
 * bir şeyi var ve her ekranda BİR TANE net hikâye var:
 *
 *   Sarf Takibi ......... 3 makinenin toneri iki hafta içinde bitiyor,
 *                         verimleri SAHADA ÖLÇÜLDÜ (kimse yazmadı).
 *   Sözleşme Kârlılığı .. biri hedefin altında (zam cümlesi hazır),
 *                         birinde sayfa maliyeti alınan fiyatı AŞIYOR.
 *   e-Fatura ............ 9'u hazır, 3'ünde müşteri bilgisi eksik.
 *   Stok ................ aynı toner üç ayrı tedarikçiden üç ayrı fiyata.
 *   Teklif .............. aday müşteriye yıllık tasarruf rakamı çıkmış.
 *   Sayaç Turu .......... bu ayın okuması bekleyen makineler.
 *
 * Çalıştır:  node scripts/seed-bayi-demo.mjs
 * Tazele:    aynı komut — mevcut veri silinip yeniden kurulur (idempotent).
 */
import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const p = new PrismaClient();

// ── GİRİŞ BİLGİLERİ ──────────────────────────────────────────────────────
// Kısa ve akılda kalır tutuldu: demoyu telefonla tarif edebilmek gerekiyor.
// E-posta bayi bazında benzersiz (@@unique([tenantId, email])), yani aynı
// adres başka bir bayide de olabilir; giriş kodu şifresi tutan adayı
// arayarak çözüyor. Yine de çakışmasın diye kullanılmayan adresler seçildi.
/**
 * BEŞ AYRI SAHA DEMO HESABI (+ altıncısı herkese açık, ana sayfadan).
 *
 * Tek hesap vardı ve aynı anda iki adaya gösterilemiyordu: biri bir şeyi
 * değiştirince öbürü onu görüyordu. Beş bağımsız bayi, beş ayrı veri —
 * birinde fatura kesmek diğerini etkilemiyor.
 *
 * Hepsinde AYNI HİKÂYELER var (susan sayaç, kutudan az basan toner, hedefin
 * altında sözleşme, yenileme adayı yaşlı makine, şüpheli okuma, geçmiş
 * dönem kaybı). Amaç beşini farklı kılmak değil, beş kişinin aynı anda
 * BÜTÜN özellikleri kendi hesabında görebilmesi.
 *
 * Farklı olan: firma adı, şehir, müşteri adları ve rakamlar. Tohum bayi
 * başına değiştiği için sayılar birbirini tekrar etmiyor ama her hesap
 * kendi içinde deterministik — aynı komut aynı demoyu kuruyor.
 */
const BAYILER = [
  { n: 1, slug: 'demo-bayi',   ad: 'Demo Büro Sistemleri',     sehir: 'İstanbul', adres: 'Alemdağ Cad. No:112 Kat:2', tohum: 20260915, vknOn: '2110', telOn: '0532111', onEk: 'MBS', patronAd: 'Serkan Yalçın',  teknisyenAd: 'Murat Demir' },
  { n: 2, slug: 'demo-bayi-2', ad: 'Anadolu Ofis Çözümleri',   sehir: 'Ankara',   adres: 'Ceyhun Atuf Kansu Cad. No:45', tohum: 20260916, vknOn: '3220', telOn: '0533222', onEk: 'AOC', patronAd: 'Elif Karaca',   teknisyenAd: 'Onur Şahin' },
  { n: 3, slug: 'demo-bayi-3', ad: 'Ege Kopya Sistemleri',     sehir: 'İzmir',    adres: 'Gazi Bulvarı No:78 Kat:1',   tohum: 20260917, vknOn: '4330', telOn: '0534333', onEk: 'EKS', patronAd: 'Burak Aydın',   teknisyenAd: 'Kemal Yıldız' },
  { n: 4, slug: 'demo-bayi-4', ad: 'Marmara Büro Teknoloji',   sehir: 'Bursa',    adres: 'Fevzi Çakmak Cad. No:23',    tohum: 20260918, vknOn: '5440', telOn: '0535444', onEk: 'MBT', patronAd: 'Seda Öztürk',   teknisyenAd: 'Hakan Çelik' },
  { n: 5, slug: 'demo-bayi-5', ad: 'Akdeniz Ofis Servis',      sehir: 'Antalya',  adres: 'Yüzüncü Yıl Bulvarı No:9',   tohum: 20260919, vknOn: '6550', telOn: '0536555', onEk: 'AOS', patronAd: 'Tolga Acar',    teknisyenAd: 'Sinan Koç' },
  // ── HERKESE AÇIK DEMO ── Ana sayfadaki "Demoyu hemen dene" (/login?demo=1).
  // Adres ve şifre giriş sayfasında YAZILI (src/app/login/page.tsx), bu yüzden
  // ortam değişkeninden değil buradan gelir. Ziyaretçiler veri değiştirir;
  // zamanlayıcı her gece baştan kurar. Slug 'demo': eski küçük demonun
  // (seed-demo.mjs) yerini alır — ana sayfadan gelen de bütün hikâyeleri görür.
  { n: 6, slug: 'demo',        ad: 'Örnek Fotokopi Servis',    sehir: 'İstanbul', adres: 'Barbaros Bulvarı No:64 Kat:3', tohum: 20260920, vknOn: '7660', telOn: '0537666', onEk: 'OFS', patronAd: 'Deniz Arslan',  teknisyenAd: 'Can Yılmaz',
    patronEposta: 'demo@nextusservis.com', teknisyenEposta: 'teknisyen@nextusservis.com', sifre: 'demo1234' },
];

/**
 * EKİP TEST HESAPLARI — teknik ekibin deneme bayileri.
 *
 * Herkese açık demoyla (6) AYNI örnek veri: aynı tohum, aynı müşteri adları,
 * aynı hikâyeler. Ekipte biri "3 numaralı makinenin toneri bitiyor" dediğinde
 * öbürü kendi hesabında aynı makineyi görür. Benzersiz olması gereken alanlar
 * (cihaz kodu, WhatsApp kimliği) `n` ile ayrışır, ekranda görünen veri `veriN`
 * ile aynı kalır.
 *
 * Demodan farkı: yazma kısıtı yok (silme, ayarlar, içe aktarma, tarayıcı
 * açık), yani ekip her özelliği gerçek bir bayi gibi dener. Dışarıya
 * SMS/WhatsApp yine KAPALI (demo=true), panelde "örnek veri" şeridi var.
 *
 * Şifre depoda DEĞİL: depo açık, şifre burada olsaydı herkes girerdi.
 * EKIP_TEST_SIFRE (en az 10 karakter) sunucu ortamında tanımlıysa hesaplar
 * kurulur; tanımlı değilse kurulmaz, var olanların girişi kapatılır (veri ve
 * sorun bildirimleri kalır). Sayı EKIP_TEST_SAYI (varsayılan 5, en çok 20);
 * lib/zamanlayici.ts aynı hesabı yapar.
 */
const EKIP_TEST_SIFRE = (process.env.EKIP_TEST_SIFRE || '').trim();
const EKIP_TEST_ACIK = EKIP_TEST_SIFRE.length >= 10;
const EKIP_TEST_SAYI = Math.min(20, Math.max(1, Number.parseInt(process.env.EKIP_TEST_SAYI || '', 10) || 5));
const EKIP_TESTLERI = EKIP_TEST_ACIK
  ? Array.from({ length: EKIP_TEST_SAYI }, (_, i) => ({
      n: 11 + i, veriN: 6, ekipTest: true,
      slug: `ekip-test-${i + 1}`, ad: `Ekip Test ${i + 1} · Örnek Veri`,
      sehir: 'İstanbul', adres: 'Barbaros Bulvarı No:64 Kat:3', tohum: 20260920, vknOn: '7660', telOn: '0537666', onEk: 'OFS',
      patronAd: 'Deniz Arslan', teknisyenAd: 'Can Yılmaz',
      patronEposta: `teknik${i + 1}@nextusservis.com`, teknisyenEposta: `teknik${i + 1}-teknisyen@nextusservis.com`,
    }))
  : [];
const HESAPLAR = [...BAYILER, ...EKIP_TESTLERI];

/**
 * Müşteri adları havuzdan üretiliyor: 30 isim × 14 iş kolu. Her bayi
 * havuzda farklı bir yerden başlıyor, yani beş hesapta 70 ayrı firma adı
 * çıkıyor — elle 70 ad yazmadan.
 *
 * İŞ KOLU SIRASI SABİT çünkü hikâyeyi o taşıyor: 12., 13. ve 14. kayıtların
 * vergi bilgisi kasten EKSİK (e-Fatura ekranı "hazır değil" diyebilsin).
 * İsim değişiyor, eksiklik yeri değişmiyor.
 */
const MUSTERI_ISIMLERI = [
  'Yılmaz', 'Deniz', 'Anadolu', 'Kuzey', 'Arge', 'Bilge', 'Ege', 'Çınar', 'Efe', 'Marmara',
  'Nova', 'Sağlam', 'Kent', 'Vizyon', 'Toros', 'Kervan', 'Poyraz', 'Meltem', 'Şafak', 'Aksu',
  'Barış', 'Cihan', 'Demir', 'Ferda', 'Güneş', 'Hilal', 'Işık', 'Kaya', 'Lale', 'Mercan',
];

const MUSTERI_KOLLARI = [
  { tur: 'Mali Müşavirlik',    unvanEk: 'Mali Müşavirlik ve Denetim Ltd. Şti.', eposta: 'muhasebe' },
  { tur: 'Hukuk Bürosu',       unvanEk: 'Avukatlık Ortaklığı',                  eposta: 'info' },
  { tur: 'Polikliniği',        unvanEk: 'Özel Sağlık Hizmetleri A.Ş.',          eposta: 'satinalma' },
  { tur: 'Nakliyat',           unvanEk: 'Nakliyat ve Lojistik Ltd. Şti.',       eposta: 'muhasebe', mukellef: false },
  { tur: 'Mimarlık',           unvanEk: 'Mimarlık ve Proje Ltd. Şti.',          eposta: 'ofis' },
  { tur: 'Eğitim Kurumları',   unvanEk: 'Eğitim Kurumları A.Ş.',                eposta: 'muhasebe' },
  { tur: 'Gıda Toptan',        unvanEk: 'Gıda Dağıtım Ltd. Şti.',               eposta: 'muhasebe', mukellef: false },
  { tur: 'Sigorta Aracılık',   unvanEk: 'Sigorta Aracılık Hizmetleri Ltd. Şti.', eposta: 'info' },
  { tur: 'İnşaat Taahhüt',     unvanEk: 'İnşaat Taahhüt ve Ticaret A.Ş.',       eposta: 'muhasebe' },
  { tur: 'Turizm Acentesi',    unvanEk: 'Turizm Seyahat Acenteliği Ltd. Şti.',  eposta: 'muhasebe' },
  { tur: 'Yazılım',            unvanEk: 'Yazılım Teknolojileri A.Ş.',           eposta: 'finans' },
  // ── EKSİK: vergi bilgisi hiç alınmamış (e-Fatura ekranı bunu gösterir)
  { tur: 'Muhasebe',           eksik: 'hepsi' },
  // ── EKSİK: vergi no var ama "mükellef mi" SORULMAMIŞ — belgenin hangi
  //    yoldan gideceği bilinmiyor, o yüzden hazır sayılmıyor.
  { tur: 'Ecza Deposu',        unvanEk: 'Ecza Deposu Ltd. Şti.',                eposta: 'muhasebe', eksik: 'mukellef' },
  // ── EKSİK: unvan yok (defterdeki ad ≠ tescilli unvan)
  { tur: 'Reklam',             eposta: 'info',                                  eksik: 'unvan' },
];

/** Bir bayinin 14 müşterisi — yapı aynı, adlar bayiye özel. */
function musterileriKur(bayi, ilceler) {
  return MUSTERI_KOLLARI.map((k, i) => {
    const isim = MUSTERI_ISIMLERI[(((bayi.veriN ?? bayi.n) - 1) * 14 + i) % MUSTERI_ISIMLERI.length];
    const ad = `${isim} ${k.tur}`;
    const ilce = ilceler[i % ilceler.length];
    const tel = `${bayi.telOn}${String(i + 1).padStart(4, '0')}`;
    const vkn = `${bayi.vknOn}${String(340500 + i + 1)}`;
    const slug = isim.toLocaleLowerCase('tr')
      .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g')
      .replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c')
      .replace(/[^a-z0-9]/g, '');

    if (k.eksik === 'hepsi') return { ad, tel, ilce };
    const temel = { ad, tel, ilce, vkn, vd: ilce, eposta: `${k.eposta}@${slug}.example` };
    if (k.eksik === 'mukellef') return { ...temel, unvan: `${isim} ${k.unvanEk}` };
    if (k.eksik === 'unvan') return { ...temel, mukellef: true };
    return { ...temel, unvan: `${isim} ${k.unvanEk}`, mukellef: k.mukellef !== false };
  });
}

/** Şehre göre ilçeler — adres "Kadıköy, Ankara" gibi tuhaf çıkmasın. */
const ILCELER = {
  'İstanbul': ['Ümraniye', 'Kadıköy', 'Ataşehir', 'Sarıyer', 'Kartal', 'Şişli', 'Beşiktaş', 'Pendik'],
  'Ankara': ['Çankaya', 'Yenimahalle', 'Keçiören', 'Etimesgut', 'Mamak', 'Sincan', 'Gölbaşı', 'Altındağ'],
  'İzmir': ['Konak', 'Karşıyaka', 'Bornova', 'Buca', 'Gaziemir', 'Bayraklı', 'Çiğli', 'Balçova'],
  'Bursa': ['Nilüfer', 'Osmangazi', 'Yıldırım', 'Gürsu', 'Mudanya', 'Kestel', 'Gemlik', 'İnegöl'],
  'Antalya': ['Muratpaşa', 'Konyaaltı', 'Kepez', 'Döşemealtı', 'Aksu', 'Serik', 'Manavgat', 'Alanya'],
};

/**
 * KOMŞU BAYİLER — Bayi Pazarı'nın öbür yarısı.
 *
 * Demoda pazarın bütün ilanları bu bayinin KENDİ ilanlarıydı, yani ekranda
 * "İlanınız" rozetinden başka bir şey yoktu. Pazarın anlattığı iş iki
 * yönlüdür: atıl stoğunu SAT ve ağdaki bayilerden AL. Tek yönlü demo,
 * ikincisini hiç göstermiyordu — ürünü değerlendiren kişi "burada alacak
 * bir şey yok" diye kapatır.
 *
 * Bu bayiler kasten İNCE: yalnız ad, şehir ve birkaç ilan. Müşterisi,
 * cihazı, faturası yok — pazarda görünmek için gerekmiyor ve olmayan veri
 * demoyu şişirirdi.
 */
const KOMSULAR = [
  {
    slug: 'demo-komsu-ankara', ad: 'Ankara Ofis Sistemleri', sehir: 'Ankara',
    ilanlar: [
      { kind: 'PART', title: 'HP CF280A Toner (muadil, kutulu)', brand: 'HP', model: 'CF280A', condition: 'SIFIR', category: 'Toner', price: 410, quantity: 24, unit: 'adet' },
      { kind: 'PART', title: 'Kyocera DK-1150 Drum', brand: 'Kyocera', model: 'DK-1150', condition: 'SIFIR', category: 'Yedek Parça', price: 1980, quantity: 3, unit: 'adet' },
      { kind: 'MACHINE', title: 'Ricoh IM 350F — 2 yaşında, bakımlı', brand: 'Ricoh', model: 'IM 350F', condition: 'IKINCI_EL', category: 'Yazıcı', price: 21500, quantity: 1, unit: 'adet' },
    ],
  },
  {
    slug: 'demo-komsu-izmir', ad: 'Ege Büro Teknolojileri', sehir: 'İzmir',
    ilanlar: [
      { kind: 'PART', title: 'Canon C-EXV33 Toner (orijinal)', brand: 'Canon', model: 'C-EXV33', condition: 'SIFIR', category: 'Toner', price: 2240, quantity: 8, unit: 'adet' },
      { kind: 'MACHINE', title: 'Konica Minolta bizhub 250i — filo çıkışı', brand: 'Konica Minolta', model: 'bizhub 250i', condition: 'IKINCI_EL', category: 'Fotokopi', price: 34900, quantity: 2, unit: 'adet' },
    ],
  },
  {
    slug: 'demo-komsu-bursa', ad: 'Bursa Kopya Merkezi', sehir: 'Bursa',
    ilanlar: [
      { kind: 'PART', title: 'Brother TN-3480 Toner (orijinal)', brand: 'Brother', model: 'TN-3480', condition: 'SIFIR', category: 'Toner', price: 890, quantity: 15, unit: 'adet' },
      { kind: 'OTHER', title: 'A3 tabla / kağıt kaseti (çeşitli modeller)', brand: 'Muhtelif', model: 'A3', condition: 'IKINCI_EL', category: 'Aksesuar', price: 1750, quantity: 4, unit: 'adet' },
    ],
  },
];
// Hesap başına adres: demo1@demo.com … demo5@demo.com.
// 1 numaralı bayide demo@demo.com da açılıyor — o adres zaten dağıtıldı,
// çalışmaya devam etsin.
const patronEpostasi = (bayi) => bayi.patronEposta ?? `demo${bayi.n}@demo.com`;
const teknisyenEpostasi = (bayi) => bayi.teknisyenEposta ?? `tekniker${bayi.n}@demo.com`;
const SIFRE = process.env.BAYI_DEMO_SIFRE || 'demo1234';
/**
 * Demo şifre özetinin maliyeti. Demo şifreleri giriş sayfasında herkese
 * açık yazılı: yüksek maliyetin burada güvenlik değeri yok, bedeli ise
 * gerçek. bcryptjs saf JS; maliyet 12'de bir giriş ~0,3–0,8 sn işlemci
 * yiyor. Bir etkinlikte sahneden duyurudan sonra yüzlerce kişi aynı demoya
 * girince sunucu dakikalarca kilitlenir, kayıtlar da yavaşlar. 4'te ~3 ms.
 * Gerçek bayilerin şifreleri 12'de kalır (tenant-manager, kayıt).
 */
const DEMO_SIFRE_MALIYETI = 4;
/** Hesabın şifresi ve özet maliyeti. Ekip test şifresi açık yazılı değil: 10. */
const sifreOzeti = (bayi) => bayi.ekipTest
  ? bcrypt.hash(EKIP_TEST_SIFRE, 10)
  : bcrypt.hash(bayi.sifre ?? SIFRE, DEMO_SIFRE_MALIYETI);
// lib/sayac-tarama TARAYICI_SURUMU ile AYNI olmalı (test-sayac-tarayici
// karşılaştırıyor); geride kalırsa demodaki bilgisayar "eski sürüm" görünür.
const TARAYICI_SURUMU = 4;

const BUGUN = new Date();
const gunOnce = (n) => new Date(BUGUN.getTime() - n * 86400000);
const ayBasi = (geriAy) => {
  const d = new Date(BUGUN.getFullYear(), BUGUN.getMonth() - geriAy, 1);
  return d;
};
const donem = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

/**
 * Yinelenebilir rastgelelik: demo her kurulumda aynı hikâyeyi anlatsın.
 *
 * ⚠ YÜKSEK BİTLER KULLANILIYOR. Doğrusal üreteçlerin DÜŞÜK bitleri çok kısa
 * çevrimlidir: `tohum % 4` bu tohumda sürekli 0 veriyordu — ilk denemede
 * hiç servis fişi üretilmedi ve her `secim()` hep ilk elemanı seçti. Hata
 * sessizdi, çünkü kod çalıştı ve "0 fiş" makul bir sonuç gibi göründü.
 */
let tohum = 20260915;
const rnd = (a, b) => {
  tohum = (tohum * 1103515245 + 12345) & 0x7fffffff;
  return a + (Math.floor(tohum / 65536) % (b - a + 1));
};
const secim = (dizi) => dizi[rnd(0, dizi.length - 1)];

// ── MÜŞTERİLER ───────────────────────────────────────────────────────────
// Fatura bilgileri BİLEREK karışık: çoğu tam, üçü eksik. Gerçekte de öyle —
// bayi müşterisini telefonla tanıyor, vergi dairesini yalnız fatura kestiği
// yerlerden almış oluyor. Hepsi tam olsaydı e-Fatura ekranı bir şey
// anlatmazdı; hiçbiri olmasaydı ekran kullanılamazdı.
const MUSTERILER = [
  { ad: 'Yılmaz Mali Müşavirlik', tel: '05321110101', ilce: 'Ümraniye', unvan: 'Yılmaz Mali Müşavirlik ve Denetim Ltd. Şti.', vkn: '2110340501', vd: 'Ümraniye', eposta: 'muhasebe@yilmazmusavirlik.example', mukellef: true },
  { ad: 'Deniz Hukuk Bürosu', tel: '05321110102', ilce: 'Kadıköy', unvan: 'Deniz Avukatlık Ortaklığı', vkn: '2110340502', vd: 'Kadıköy', eposta: 'info@denizhukuk.example', mukellef: true },
  { ad: 'Özel Anadolu Polikliniği', tel: '05321110103', ilce: 'Ataşehir', unvan: 'Anadolu Özel Sağlık Hizmetleri A.Ş.', vkn: '2110340503', vd: 'Ataşehir', eposta: 'satinalma@anadolupoliklinik.example', mukellef: true },
  { ad: 'Kuzey Nakliyat', tel: '05321110104', ilce: 'Ümraniye', unvan: 'Kuzey Nakliyat ve Lojistik Ltd. Şti.', vkn: '2110340504', vd: 'Dudullu', eposta: 'muhasebe@kuzeynakliyat.example', mukellef: false },
  { ad: 'Arge Mimarlık', tel: '05321110105', ilce: 'Sarıyer', unvan: 'Arge Mimarlık ve Proje Ltd. Şti.', vkn: '2110340505', vd: 'Maslak', eposta: 'ofis@argemimarlik.example', mukellef: true },
  { ad: 'Bilge Eğitim Kurumları', tel: '05321110106', ilce: 'Kartal', unvan: 'Bilge Eğitim Kurumları A.Ş.', vkn: '2110340506', vd: 'Kartal', eposta: 'muhasebe@bilgeegitim.example', mukellef: true },
  { ad: 'Ege Gıda Toptan', tel: '05321110107', ilce: 'Esenyurt', unvan: 'Ege Gıda Dağıtım Ltd. Şti.', vkn: '2110340507', vd: 'Esenyurt', eposta: 'muhasebe@egegida.example', mukellef: false },
  { ad: 'Çınar Sigorta Aracılık', tel: '05321110108', ilce: 'Kadıköy', unvan: 'Çınar Sigorta Aracılık Hizmetleri Ltd. Şti.', vkn: '2110340508', vd: 'Kozyatağı', eposta: 'info@cinarsigorta.example', mukellef: true },
  { ad: 'Efe İnşaat Taahhüt', tel: '05321110109', ilce: 'Başakşehir', unvan: 'Efe İnşaat Taahhüt ve Ticaret A.Ş.', vkn: '2110340509', vd: 'Başakşehir', eposta: 'muhasebe@efeinsaat.example', mukellef: true },
  { ad: 'Marmara Turizm Acentesi', tel: '05321110110', ilce: 'Şişli', unvan: 'Marmara Turizm Seyahat Acenteliği Ltd. Şti.', vkn: '2110340510', vd: 'Şişli', eposta: 'muhasebe@marmaraturizm.example', mukellef: true },
  { ad: 'Nova Yazılım', tel: '05321110111', ilce: 'Beşiktaş', unvan: 'Nova Yazılım Teknolojileri A.Ş.', vkn: '2110340511', vd: 'Levent', eposta: 'finans@novayazilim.example', mukellef: true },
  // ── EKSİK: vergi bilgisi hiç alınmamış (e-Fatura ekranı bunu gösterir)
  { ad: 'Sağlam Muhasebe', tel: '05321110112', ilce: 'Pendik' },
  // ── EKSİK: vergi no var ama "mükellef mi" SORULMAMIŞ — belgenin hangi
  //    yoldan gideceği bilinmiyor, o yüzden hazır sayılmıyor.
  { ad: 'Kent Ecza Deposu', tel: '05321110113', ilce: 'Bayrampaşa', unvan: 'Kent Ecza Deposu Ltd. Şti.', vkn: '2110340513', vd: 'Bayrampaşa', eposta: 'muhasebe@kentecza.example' },
  // ── EKSİK: unvan yok (defterdeki ad ≠ tescilli unvan)
  { ad: 'Vizyon Reklam', tel: '05321110114', ilce: 'Şişli', vkn: '2110340514', vd: 'Şişli', eposta: 'info@vizyonreklam.example', mukellef: true },
];

// ── CİHAZ MODELLERİ ──────────────────────────────────────────────────────
// verim = tonerin GERÇEKTEN bastığı sayfa. Demoda cihaz kartına YAZILMIYOR:
// sistem toner değişimlerinden kendi ölçüyor. Buradaki sayı yalnız sahte
// sayaç geçmişini gerçekçi üretmek için.
const MODELLER = [
  { marka: 'Kyocera', model: 'ECOSYS M2540dn', renkli: false, verim: 7200, aylik: [1800, 5200], kira: 1450, sbFiyat: 0.42, toner: 'Kyocera TK-1170 Toner' },
  { marka: 'Kyocera', model: 'TASKalfa 2553ci', renkli: true, verim: 11500, verimR: 8500, aylik: [3200, 9500], kira: 3200, sbFiyat: 0.38, renkliFiyat: 1.85, toner: 'Kyocera TK-8115K Siyah Toner', tonerR: 'Kyocera TK-8115 Renkli Set (C+M+Y)' },
  { marka: 'Canon', model: 'imageRUNNER 2425', renkli: false, verim: 10200, aylik: [2500, 7000], kira: 1950, sbFiyat: 0.40, toner: 'Canon C-EXV60 Toner' },
  { marka: 'Canon', model: 'iR-ADV C3525i', renkli: true, verim: 16000, verimR: 9800, aylik: [4000, 12000], kira: 4100, sbFiyat: 0.36, renkliFiyat: 1.60, toner: 'Canon C-EXV49 Siyah Toner', tonerR: 'Canon C-EXV49 Renkli Set (C+M+Y)' },
  { marka: 'Ricoh', model: 'IM 350F', renkli: false, verim: 13500, aylik: [2200, 6500], kira: 1750, sbFiyat: 0.41, toner: 'Ricoh IM 350 Toner' },
  { marka: 'HP', model: 'LaserJet Pro M404dn', renkli: false, verim: 3000, aylik: [900, 2600], kira: 850, sbFiyat: 0.48, toner: 'HP CF259A Toner' },
  { marka: 'Konica Minolta', model: 'bizhub 250i', renkli: false, verim: 12000, aylik: [2400, 6800], kira: 1850, sbFiyat: 0.39, toner: 'Konica TN-118 Toner' },
  { marka: 'Brother', model: 'HL-L5100DN', renkli: false, verim: 3000, aylik: [800, 2200], kira: 780, sbFiyat: 0.50, toner: 'Brother TN-3480 Toner' },
  // Pantum bayileri demoda kendi makinelerini görsün (Pantum Premium Partners
  // Meeting 2026). Toner kodları ve verimleri satıcı katalogları ile doğrulandı:
  // TL-410X ≈ 6.000 sayfa (M7100DW/P3300DW, drum DL-410), TL-5120X ≈ 15.000 (BP5100DN).
  { marka: 'Pantum', model: 'M7100DW', renkli: false, verim: 6000, aylik: [900, 2800], kira: 900, sbFiyat: 0.45, toner: 'Pantum TL-410X Toner' },
  { marka: 'Pantum', model: 'BP5100DN', renkli: false, verim: 15000, aylik: [2400, 6800], kira: 1350, sbFiyat: 0.39, toner: 'Pantum TL-5120X Toner' },
];

// ── STOK ─────────────────────────────────────────────────────────────────
// Alış fiyatı burada YOK: her parça ALIŞ KAYITLARINDAN maliyetleniyor
// (aşağıda), çünkü gerçek bayi aynı toneri üç ayrı yerden üç ayrı fiyata
// alıyor ve "tek alış fiyatı" alanı bunu taşıyamıyor.
// grup = KOD (lib/part-groups PART_GROUPS); ekrandaki ad sözlükten gelir. Türkçe ad
// yazılırsa İngilizce ekranda Türkçe kalır ve grup süzgeci bu parçaları kaçırır.
const PARCALAR = [
  { ad: 'Kyocera TK-1170 Toner', grup: 'TONER', satis: 1250, alislar: [[8, 690, 'Anadolu Bilgisayar'], [6, 740, 'Kadıköy Ofis'], [10, 665, 'Anadolu Bilgisayar']] },
  { ad: 'Kyocera TK-8115K Siyah Toner', grup: 'TONER', satis: 2150, alislar: [[4, 1180, 'Anadolu Bilgisayar'], [3, 1290, 'Acil Tedarik']] },
  { ad: 'Kyocera TK-8115 Renkli Set (C+M+Y)', grup: 'TONER', satis: 7900, alislar: [[6, 4620, 'Anadolu Bilgisayar'], [3, 5080, 'Kadıköy Ofis']] },
  { ad: 'Canon C-EXV60 Toner', grup: 'TONER', satis: 1780, alislar: [[5, 980, 'Kadıköy Ofis'], [4, 1045, 'Anadolu Bilgisayar']] },
  { ad: 'Canon C-EXV49 Siyah Toner', grup: 'TONER', satis: 1950, alislar: [[4, 1090, 'Anadolu Bilgisayar'], [2, 1210, 'Acil Tedarik']] },
  // ⚠ RENKLİ TONER = SET FİYATI. Bir renkli sayfa camgöbeği, macenta ve
  //   sarıyı birden tüketiyor; tek kartuş fiyatıyla hesaplamak sayfa
  //   maliyetini üç kat düşük gösterirdi. Eski sözleşmedeki düşük renkli
  //   sayfa fiyatı bu maliyetin ALTINDA kalıyor — kârlılık ekranındaki
  //   kırmızı "her sayfada zarar" uyarısı buradan doğuyor.
  { ad: 'Canon C-EXV49 Renkli Set (C+M+Y)', grup: 'TONER', satis: 9600, alislar: [[3, 5680, 'Anadolu Bilgisayar'], [3, 6240, 'Acil Tedarik']] },
  { ad: 'Ricoh IM 350 Toner', grup: 'TONER', satis: 1690, alislar: [[6, 920, 'Kadıköy Ofis'], [4, 985, 'Anadolu Bilgisayar']] },
  { ad: 'HP CF259A Toner', grup: 'TONER', satis: 1450, alislar: [[8, 810, 'Anadolu Bilgisayar'], [5, 870, 'Kadıköy Ofis']] },
  { ad: 'Konica TN-118 Toner', grup: 'TONER', satis: 1620, alislar: [[5, 890, 'Kadıköy Ofis'], [4, 940, 'Anadolu Bilgisayar']] },
  { ad: 'Brother TN-3480 Toner', grup: 'TONER', satis: 1180, alislar: [[7, 640, 'Anadolu Bilgisayar']] },
  { ad: 'Pantum TL-410X Toner', grup: 'TONER', satis: 990, alislar: [[10, 540, 'Anadolu Bilgisayar'], [6, 575, 'Kadıköy Ofis']] },
  { ad: 'Pantum TL-5120X Toner', grup: 'TONER', satis: 2290, alislar: [[5, 1290, 'Anadolu Bilgisayar'], [3, 1360, 'Acil Tedarik']] },
  { ad: 'Pantum DL-410 Drum Ünitesi', grup: 'DRUM', satis: 890, alislar: [[4, 470, 'Anadolu Bilgisayar']] },
  { ad: 'Kyocera DK-1150 Drum Ünitesi', grup: 'DRUM', satis: 2400, alislar: [[3, 1350, 'Anadolu Bilgisayar']] },
  { ad: 'Canon FM1-A606 Fırın Ünitesi', grup: 'FUSER', satis: 3900, alislar: [[2, 2250, 'Kadıköy Ofis']] },
  { ad: 'Kağıt Alma Pateni (set)', grup: 'ROLLER', satis: 480, alislar: [[20, 165, 'Anadolu Bilgisayar'], [15, 190, 'Acil Tedarik']] },
  { ad: 'Fuser Film Kılıfı', grup: 'SPARE', satis: 620, alislar: [[12, 240, 'Anadolu Bilgisayar']] },
  { ad: 'Transfer Rulosu', grup: 'SPARE', satis: 540, alislar: [[10, 215, 'Kadıköy Ofis']] },
];

const ARIZALAR = [
  { k: 'PAPER_JAM', m: 'Kağıt sıkışması — arka kapak bölgesi', i: 'Paten seti değişti, kağıt yolu temizlendi.' },
  { k: 'PRINT_QUALITY', m: 'Baskıda dikey çizgi', i: 'Drum temizlendi, test baskısı alındı.' },
  { k: 'TONER', m: 'Toner bitti uyarısı', i: 'Toner değişti, sayaç kaydedildi.' },
  { k: 'NETWORK', m: 'Ağdan yazdırma yapılamıyor', i: 'IP çakışması giderildi, sürücü yeniden kuruldu.' },
  { k: 'PERIODIC_MAINTENANCE', m: 'Periyodik bakım', i: 'Genel temizlik ve kalibrasyon yapıldı.' },
  { k: 'PAPER_JAM', m: 'Çift taraflı baskıda sıkışma', i: 'Dupleks ünitesi sökülüp temizlendi.' },
  { k: 'PRINT_QUALITY', m: 'Baskı soluk çıkıyor', i: 'Toner sarsıldı, yoğunluk ayarı yapıldı.' },
  { k: 'ROLLER', m: 'Kağıt çekmiyor', i: 'Paten mekanizması değişti.' },
  { k: 'FUSER', m: 'Fırın hatası kodu veriyor', i: 'Fuser film kılıfı değişti.' },
  { k: 'DRUM', m: 'Baskıda tekrar eden leke', i: 'Drum ünitesi değişti.' },
];

/**
 * Komşu bayiler — pazarın öbür yarısı. BİR KEZ kuruluyor: beş demo hesabı da
 * aynı pazarı görüyor, her hesap için ayrı komşu kurmak pazarı beş kopyaya
 * bölerdi. Bayiler kalıcı (upsert), ilanları her tohumlamada yenileniyor.
 */
async function komsulariKur() {
  let ilan = 0;
  for (const k of KOMSULAR) {
    const var_ = await p.tenant.findFirst({ where: { slug: k.slug }, select: { demo: true } });
    if (var_ && !var_.demo) throw new Error(`'${k.slug}' adlı bayi DEMO DEĞİL — pazar ilanlarına dokunulmadı, kurulum durdu.`);
    const kb = await p.tenant.upsert({
      where: { slug: k.slug },
      update: { name: k.ad, city: k.sehir, demo: true },
      create: {
        name: k.ad, slug: k.slug, city: k.sehir,
        plan: 'basic', isActive: true, marketEnabled: true, demo: true,
      },
    });
    await p.marketListing.deleteMany({ where: { sellerTenantId: kb.id } });
    for (const x of k.ilanlar) {
      await p.marketListing.create({
        data: {
          sellerTenantId: kb.id, ...x,
          description: `${k.ad} stoğundan. Fatura kesilir, kargo alıcıya aittir.`,
          city: k.sehir, status: 'ACTIVE',
          createdAt: gunOnce(rnd(2, 45)),
        },
      });
      ilan++;
    }
  }
  console.log(`
  komşu bayiler: ${KOMSULAR.length} bayi · ${ilan} ilan (pazarın alınabilir tarafı)`);
}

async function kur(bayi) {
  console.log(`\n═══ ${HESAPLAR.indexOf(bayi) + 1}/${HESAPLAR.length} — ${bayi.ad} ═══\n`);

  // Her bayi KENDİ tohumuyla başlıyor: hesaplar birbirinin kopyası olmasın
  // ama her hesap kendi içinde deterministik kalsın.
  tohum = bayi.tohum;
  const PATRON = patronEpostasi(bayi);
  const TEKNISYEN = teknisyenEpostasi(bayi);
  const SLUG = bayi.slug;
  const ilceler = ILCELER[bayi.sehir] || ILCELER['İstanbul'];
  const MUSTERILER = musterileriKur(bayi, ilceler);

  const eski = await p.tenant.findFirst({ where: { slug: SLUG } });
  let eskiBildirimler = [];
  if (eski) {
    // YALNIZ DEMO İŞARETLİ BAYİ SİLİNİR. Bu betik her gece sunucuda kendiliğinden
    // çalışıyor (lib/zamanlayici.ts); aynı adı taşıyan gerçek bir bayi olursa
    // (ör. "Demo" adlı bir firma kendi kendine kayıt olduysa) verisini silmek
    // yerine durup bağırır. Kayıt zaten 'demo' ile başlayan adı vermiyor.
    if (!eski.demo) throw new Error(`'${SLUG}' adlı bayi DEMO DEĞİL (demo bayrağı yok) — silinmedi, kurulum durdu.`);
    // Ekibin test hesabından gönderdiği sorun bildirimleri süper admin'de
    // ayıklanan GERÇEK bildirimler; bayi silinince (Cascade) gitmesinler.
    if (eski.ekipTest) eskiBildirimler = await p.sorunBildirimi.findMany({ where: { tenantId: eski.id } });
    await p.tenant.delete({ where: { id: eski.id } });
    console.log('  eski demo silindi');
  }

  // ── BAYİ ──────────────────────────────────────────────────────────────
  const tenant = await p.tenant.create({
    data: {
      name: bayi.ad, slug: SLUG,
      // ── BÜTÜN ÖZELLİKLER AÇIK ──────────────────────────────────────
      // Demo bir paket satmak için değil ÜRÜNÜ GÖSTERMEK için. Kapalı
      // bir modül, karşıdaki bayinin göremediği bir özellik demek;
      // görmediği şeyi de sormuyor. Plan Kurumsal ve modül listesi
      // açıkça yazılı: plan varsayılanı ileride değişse bile demoda
      // hiçbir ekran kaybolmasın. Liste src/lib/modules.ts'teki BÜTÜN
      // anahtarları içermeli (test-demo-ve-kayit karşılaştırıyor): 'SLA'
      // (Kurumsal: SLA, periyodik bakım, teknisyen karnesi, kurumsal
      // gruplar) unutulmuştu ve bu dört ekran demoda kapalıydı.
      plan: 'enterprise', isActive: true, maxUsers: 25,
      modules: ['INVOICING', 'ROUTE', 'TRACKING', 'REVENUE_RISK', 'REPORTS', 'MARKETPLACE', 'PORTAL', 'SHOP', 'SLA', 'KARSILAYICI'],
      // Şifre/2FA değişikliği ve dışarıya mesaj demoda kapalı (lib/demo-koruma.ts).
      demo: true,
      // Ekip test hesabı: yazma kısıtı yok, panelde örnek veri şeridi.
      ekipTest: Boolean(bayi.ekipTest),
      marketEnabled: true,
      // WhatsApp menüde ancak Meta numarası bağlıysa görünüyor.
      // Demoda kanal kurulmuş sayılıyor; gelen mesaj kuyruğu aşağıda.
      // Benzersiz alan: her demo bayisinin kendi numarası olmalı.
      whatsappPhoneId: `DEMO-WA-10155501${String(bayi.n).padStart(2, '0')}`,
      pricePerBlack: 0.42, pricePerColor: 1.75,
      taxNumber: '2110340100', taxOffice: 'Ümraniye',
      address: bayi.adres, city: bayi.sehir, district: ilceler[0],
      phone: '02165550100', email: 'info@demoburo.example',
      ownerName: 'Serkan Yalçın',
      paymentTermDays: 15,
      // ── KÂRLILIK HESABININ İKİ GİRDİSİ ──
      // Bunlar dolu olmasaydı kârlılık ekranı "işçilik hariç" deyip yarım
      // çalışırdı ve demo o ekranı anlatamazdı.
      ziyaretMaliyeti: 450,
      // HEDEF MARJ NEDEN %72: bu hesap sarf (toner/parça) + servis
      // ziyaretini kapsıyor, MAKİNENİN KENDİ bedelini değil — sistem
      // amortisman tutmuyor. Yani ölçülen şey BRÜT KATKI MARJI ve sağlıklı
      // bir kiralama sözleşmesinde yüksek çıkıyor: bu demo verisinde
      // gerçekleşen dağılım %63 ile %85 arasında.
      //
      // %72 hedefiyle 14 sözleşmenin 6'sı altta kalıyor ve ekran bir
      // yapılacaklar listesi oluyor. %30 koysaydık hiçbiri altta kalmaz,
      // %90 koysaydık hepsi kalırdı — iki uçta da ekran bir şey anlatmaz.
      hedefMarj: 0.72,
      // ── e-FATURA: ELDEN GÖNDERİM ──
      // Entegratör sözleşmesi olmayan bir bayi bile UBL XML'i indirip kendi
      // portalına yükleyerek faturayı kesebiliyor. Demo tam olarak bunu
      // gösteriyor; kullanıcı adı/parola istemiyor.
      eFaturaOnEk: bayi.onEk, eFaturaSaglayici: 'ELDEN', eFaturaTestModu: true,
      // Uydurma veri gerçek popülasyon ölçümünü kirletmesin.
      oemDataSharing: false,
    },
  });

  const patron = await p.user.create({
    data: {
      tenantId: tenant.id, email: PATRON, name: bayi.patronAd,
      passwordHash: await sifreOzeti(bayi), role: 'ADMIN', isActive: true,
    },
  });
  const teknisyen = await p.user.create({
    data: {
      tenantId: tenant.id, email: TEKNISYEN, name: bayi.teknisyenAd,
      passwordHash: await sifreOzeti(bayi), role: 'TECHNICIAN', isActive: true,
    },
  });

  if (eskiBildirimler.length) {
    await p.sorunBildirimi.createMany({
      data: eskiBildirimler.map(({ id, tenantId, kullaniciId, ...b }) => ({ ...b, id, tenantId: tenant.id, kullaniciId: null })),
    });
    console.log(`  ${eskiBildirimler.length} sorun bildirimi yeni hesaba taşındı`);
  }

  // ── ESKİ ADRESLER (yalnız 1 numaralı bayi) ────────────────────────────
  // demo@demo.com ve tekniker@demo.com zaten dağıtıldı. Numaralı seriye
  // geçerken o adresleri kırmak, elindeki bilgiyle girmeye çalışan kişiyi
  // duvara toslatır ve hatanın sebebi hiçbir yerde yazmaz. Aynı bayide
  // ikinci birer kullanıcı olarak duruyorlar.
  if (bayi.n === 1) {
    await p.user.create({
      data: {
        tenantId: tenant.id, email: 'demo@demo.com', name: bayi.patronAd,
        passwordHash: await bcrypt.hash(bayi.sifre ?? SIFRE, DEMO_SIFRE_MALIYETI), role: 'ADMIN', isActive: true,
      },
    });
    await p.user.create({
      data: {
        tenantId: tenant.id, email: 'tekniker@demo.com', name: bayi.teknisyenAd,
        passwordHash: await bcrypt.hash(bayi.sifre ?? SIFRE, DEMO_SIFRE_MALIYETI), role: 'TECHNICIAN', isActive: true,
      },
    });
  }

  // ── STOK + ALIŞLAR ────────────────────────────────────────────────────
  // Her alış ayrı kayıt; ortalama maliyet hareketli ağırlıklı ortalamayla
  // ilerliyor. "Son alış fiyatı" ile "elindekinin maliyeti" farkı demoda
  // gözle görülüyor.
  const parcaHarita = new Map();
  let sku = 0;
  for (const x of PARCALAR) {
    const parca = await p.part.create({
      data: {
        tenantId: tenant.id, sku: `${bayi.onEk}-${String(++sku).padStart(4, '0')}`,
        name: x.ad, group: x.grup, sellPrice: x.satis,
        buyPrice: 0, stockQty: 0, minStock: 3,
      },
    });
    let stok = 0, ortalama = null;
    let gun = 340;
    for (const [adet, birim, tedarikci] of x.alislar) {
      ortalama = stok > 0 && ortalama
        ? Math.round(((stok * ortalama + adet * birim) / (stok + adet)) * 100) / 100
        : birim;
      stok += adet;
      await p.partPurchase.create({
        data: {
          tenantId: tenant.id, partId: parca.id, quantity: adet, unitCost: birim,
          supplier: tedarikci, invoiceNo: `A-${2026}${String(rnd(1000, 9999))}`,
          purchasedAt: gunOnce(gun), avgAfter: ortalama,
        },
      });
      gun -= rnd(70, 110);
    }
    if (x.alislar.length) {
      await p.part.update({
        where: { id: parca.id },
        data: { stockQty: stok, avgCost: ortalama, buyPrice: x.alislar[x.alislar.length - 1][1] },
      });
    }
    parcaHarita.set(x.ad, { id: parca.id, satis: x.satis, maliyet: ortalama });
  }
  console.log(`  stok: ${PARCALAR.length} parça, alış kaydı girildi`);

  // ── MÜŞTERİ + CİHAZ + SAYAÇ ───────────────────────────────────────────
  const musteriler = [];
  const cihazlar = [];
  let seri = 0;

  for (let mi = 0; mi < MUSTERILER.length; mi++) {
    const m = MUSTERILER[mi];
    const musteri = await p.customer.create({
      data: {
        tenantId: tenant.id, name: m.ad, phone: m.tel,
        address: `${m.ilce}, ${bayi.sehir}`,
        legalName: m.unvan ?? null, taxNo: m.vkn ?? null, taxOffice: m.vd ?? null,
        city: m.vkn ? bayi.sehir : null, district: m.vkn ? m.ilce : null,
        email: m.eposta ?? null,
        eInvoiceUser: m.mukellef === undefined ? null : m.mukellef,
        portalEnabled: mi < 6,
        // Jeton lib/portal.ts yeniPortalJetonu() ile aynı biçimde: 64 hex.
        // jetonBicimiGecerli başka biçimi veritabanına sormadan reddeder;
        // eskiden burada "mbs-portal-1-…" yazılıyordu ve demodaki bütün
        // müşteri paneli bağlantıları "Sayfa bulunamadı" veriyordu.
        portalToken: mi < 6 ? crypto.randomBytes(32).toString('hex') : null,
      },
    });
    musteriler.push(musteri);

    // Büyük müşteride 5-6, küçükte 1-2 makine — gerçek dağılım böyle.
    const adet = mi < 3 ? rnd(5, 6) : mi < 8 ? rnd(3, 4) : rnd(1, 2);
    for (let i = 0; i < adet; i++) {
      const mdl = MODELLER[(mi + i) % MODELLER.length];

      // ── FİLO YAŞI ─────────────────────────────────────────────────────
      // Önce bütün cihazlar 0,5-4 yaş arasındaydı ve hiçbiri yenileme
      // ölçütünü (5 yaş + 12 ayda 3 arıza) geçmiyordu: Yenileme Fırsatları
      // raporu demoda hep boş açılıyordu. Gerçek bir bayinin sahasında
      // 6-8 yaşında, hâlâ çalışan ama sürekli servis yiyen makineler
      // VARDIR — filoyu hepsi gençmiş gibi göstermek gerçekçi değildi.
      //
      // Her 7 cihazdan biri yaşlı. Deterministik (sayaçla), rastgele değil:
      // demo her tohumlamada aynı hikâyeyi anlatsın.
      const yasli = (seri + 1) % 7 === 0;
      const kurulum = yasli ? gunOnce(rnd(2200, 3200)) : gunOnce(rnd(200, 1500));

      // Kira ve sayfa fiyatı müşteriden müşteriye biraz oynuyor — pazarlık
      // gerçek hayatta da böyle. Bir müşteri BİLEREK eski fiyatta bırakıldı
      // (aşağıda): kârlılık ekranının anlatacağı hikâye o.
      // İKİ MÜŞTERİ BİLEREK ESKİ FİYATTA: sözleşmeleri iki yıldır
      // yenilenmemiş. Kârlılık ekranının anlatacağı hikâye onlar —
      // hepsinin marjı iyi olsaydı ekran hiçbir şey söylemezdi.
      // ── KUZEY NAKLİYAT: iki yıldır zam yapılmamış ──
      // Marjı hedefin belirgin altında ama makul bir zamla düzelir.
      // %300'lük bir öneri çıkarsaydı demo inandırıcılığını kaybederdi;
      // görüşmede söylenebilecek bir rakam olmalı.
      const eskiSozlesme = mi === 3;
      // ── EGE GIDA: SESSİZ ZARAR ──
      // Sayfa fiyatı, o modelin ÖLÇÜLEN toner maliyetinin altında. Toplam
      // marj kirayla ayakta duruyor, ama her basılan sayfada para
      // kaybediliyor ve hacim arttıkça zarar da artıyor. Kârlılık
      // ekranındaki kırmızı uyarı tam olarak bunu yakalıyor.
      const sessizZarar = mi === 6;
      const kira = Math.round(mdl.kira * (eskiSozlesme ? 0.70 : 1 + (rnd(-6, 8) / 100)));
      const sbFiyat = sessizZarar
        ? 0.11
        : Math.round(mdl.sbFiyat * (eskiSozlesme ? 0.60 : 1 + (rnd(-5, 6) / 100)) * 100) / 100;
      const renkliFiyat = mdl.renkli
        ? Math.round((mdl.renkliFiyat ?? 1.6) * (eskiSozlesme ? 0.72 : 1 + (rnd(-5, 6) / 100)) * 100) / 100
        : null;

      const aylikSb = rnd(mdl.aylik[0], mdl.aylik[1]);
      const aylikRenkli = mdl.renkli ? Math.round(aylikSb * (rnd(25, 60) / 100)) : 0;
      const baslangicSb = rnd(18000, 240000);
      const baslangicRenkli = mdl.renkli ? Math.round(baslangicSb * 0.35) : 0;

      const cihaz = await p.device.create({
        data: {
          tenantId: tenant.id, customerId: musteri.id,
          brand: mdl.marka, model: mdl.model,
          serialNo: `${bayi.onEk}${String(++seri).padStart(5, '0')}`,
          publicCode: `${bayi.onEk}-${bayi.n}${String(seri).padStart(4, '0')}${String(rnd(100, 999))}`,
          qrTokenHash: `seed-${seri}`,
          location: secim(['Muhasebe', 'Yönetim katı', 'Ön büro', '2. kat koridor', 'Arşiv odası', 'Toplantı katı']),
          installedAt: kurulum, installedAtPrecision: 'DAY',
          warrantyStart: kurulum,
          warrantyEnd: new Date(kurulum.getTime() + 730 * 86400000),
          isRental: true, monthlyRent: kira,
          pricePerBlack: sbFiyat, pricePerColor: renkliFiyat,
          includedBlack: secim([0, 0, 1000, 2000]),
          counterBlack: baslangicSb, counterColor: baslangicRenkli,
          // tonerYield BİLEREK BOŞ — sistem toner değişimlerinden ölçecek.
        },
      });
      cihazlar.push({ ...cihaz, mdl, aylikSb, aylikRenkli, musteriAdi: m.ad, eskiSozlesme, yasli });
    }
  }
  console.log(`  ${musteriler.length} müşteri · ${cihazlar.length} cihaz`);

  // ── SAYAÇ KANALI CİHAZIN ÖZELLİĞİDİR, OKUMANIN DEĞİL ──────────────────
  // Önce her okumaya rastgele bir kaynak atanıyordu. Gerçekte kanal okumanın
  // değil CİHAZIN özelliği: bir makine e-posta göndermek üzere kurulduysa her
  // ay gönderir, kurulmadıysa hiç göndermez. Rastgele atama demoyu bozuyordu:
  // 41 cihazın 27'si "durdu" görünüyor, "243 günde bir gönderiyordu" gibi
  // gerçek hayatta olmayan aralıklar çıkıyordu.
  //
  // Dağılım kasten üç parçalı, çünkü ekranın anlattığı hikâye bu:
  //   %60 kurulu ve çalışıyor   — kanalın işe yaradığını gösterir
  //   %10 kuruluydu ve SUSTU    — asıl para kaybı; ürünün yakaladığı şey bu
  //   %30 hiç kurulmadı         — bayinin önündeki kazanç fırsatı
  const KANAL_OTOMATIK = 'OTOMATIK', KANAL_DURAN = 'DURAN', KANAL_ELLE = 'ELLE';
  // Susan cihaz kaçıncı aydan sonra göndermeyi kesti (12 = en eski ay).
  const DURMA_AYI = 5;
  const kanallar = new Map();
  cihazlar.forEach((c, i) => {
    const d = i % 10;
    kanallar.set(c.id, d < 6 ? KANAL_OTOMATIK : d === 6 ? KANAL_DURAN : KANAL_ELLE);
  });
  /** O ay o cihaz sayacı hangi yoldan bildirdi? */
  const kaynakSec = (kanal, ay) => {
    if (kanal === KANAL_OTOMATIK) return 'CIHAZ_EPOSTA';
    if (kanal === KANAL_DURAN) {
      // Sustuktan sonra okumalar kesilmiyor — teknisyen tura çıkınca elle
      // okuyor. Bayi bu yüzden farkı GÖREMİYOR: sayaç geliyor, ama artık
      // cihazdan değil. Ekranın yakaladığı sessiz arıza tam olarak bu.
      return ay > DURMA_AYI ? 'CIHAZ_EPOSTA' : secim(['ELLE', 'FOTOGRAF']);
    }
    return secim(['ELLE', 'ELLE', 'PORTAL', 'FOTOGRAF']);
  };

  // ── SAYAÇ GEÇMİŞİ (12 ay) ─────────────────────────────────────────────
  let okuma = 0;
  const sessizCihazlar = new Set(cihazlar.slice(3, 6).map((c) => c.id));
  for (const c of cihazlar) {
    const kanal = kanallar.get(c.id);
    let sb = c.counterBlack - c.aylikSb * 12;
    let renkli = c.counterColor - c.aylikRenkli * 12;
    if (sb < 0) sb = 500;
    if (renkli < 0) renkli = 0;
    let oncekiSb = sb, oncekiRenkli = renkli, oncekiTarih = null;

    // ÜÇ CİHAZIN SAYACI İKİ AYDIR GELMİYOR. "Sayacı gelmeyen cihaz" kartı
    // bu ürünün en sessiz para kaybını yakalıyor: okunmayan sayaç
    // faturalanmıyor ve kimse fark etmiyor. Kart sıfır gösterseydi
    // anlatılamazdı.
    const sessiz = sessizCihazlar.has(c.id);
    for (let ay = 12; ay >= 1; ay--) {
      if (sessiz && ay <= 2) break;
      sb += c.aylikSb + rnd(-300, 300);
      renkli += c.aylikRenkli + (c.aylikRenkli ? rnd(-120, 120) : 0);
      const tarih = new Date(ayBasi(ay).getFullYear(), ayBasi(ay).getMonth(), rnd(26, 28));
      const farkSb = Math.max(0, Math.max(0, sb) - oncekiSb);
      const farkRenkli = Math.max(0, Math.max(0, renkli) - oncekiRenkli);
      const asimSb = Math.max(0, farkSb - (c.includedBlack || 0));
      await p.counterReading.create({
        data: {
          tenantId: tenant.id, deviceId: c.id, readingDate: tarih,
          counterBlack: Math.max(0, sb), counterColor: Math.max(0, renkli),
          deltaBlack: farkSb, deltaColor: farkRenkli,
          calculatedCost: Math.round((asimSb * Number(c.pricePerBlack) + farkRenkli * Number(c.pricePerColor || 0)) * 100) / 100,
          monthlyRent: Number(c.monthlyRent),
          // Kaynak KANITIN GÜCÜNÜ söylüyor: cihazın kendi e-postası,
          // müşterinin portaldan girdiği ve teknisyenin elle yazdığı aynı
          // ağırlıkta değil. Demoda üçü de var.
          source: kaynakSec(kanal, ay),
          billed: true, createdAt: tarih,
        },
      });
      oncekiSb = Math.max(0, sb); oncekiRenkli = Math.max(0, renkli); oncekiTarih = tarih;
      okuma++;
    }
    // ── CİHAZ KARTI = SON OKUMA ──────────────────────────────────────────
    // Kart eskiden "son okuma + bu ayın kısmi kullanımı" yazılıyordu ama o
    // kısmi kullanımın OKUMASI yoktu. Fatura farkı son okumadan hesaplanıyor
    // (lib/readings); kart önde durunca Ağ Tarayıcı "+377" gösterdi, onay
    // 1.748 sayfa faturaladı. Sistem makinenin sayacını ancak bir okuma
    // gelince öğrenir: kart son okumadır.
    //
    // Makinenin KENDİ sayacı (fiziksel) bu ay basmaya devam etti: bu ayın
    // okuması ve ağ taraması onu okur. Yalnız bellekte; karta okumayla girer.
    const gecenGun = BUGUN.getDate();
    const kismi = Math.round((c.aylikSb * gecenGun) / 30);
    const kismiR = Math.round((c.aylikRenkli * gecenGun) / 30);
    await p.device.update({
      where: { id: c.id },
      data: { counterBlack: oncekiSb, counterColor: oncekiRenkli },
    });
    c.counterBlack = oncekiSb;
    c.counterColor = oncekiRenkli;
    c.sonOkumaTarih = oncekiTarih;
    c.makineSb = oncekiSb + kismi;
    c.makineRenkli = oncekiRenkli + kismiR;
  }
  console.log(`  ${okuma} sayaç okuması (12 ay)`);

  // ── BU AYIN OKUMASI: bir kısmı BEKLİYOR ───────────────────────────────
  // Sayaç Turu ekranının işi bu. Hepsi okunmuş olsaydı ekran boş kalırdı.
  let bekleyen = 0;
  for (const c of cihazlar) {
    if (sessizCihazlar.has(c.id)) { bekleyen++; continue; }
    if (rnd(0, 100) < 55) {
      let t2 = gunOnce(rnd(1, 6));
      // Ayın ilk günlerinde t2 geçen ayın son okumasının ÖNÜNE düşebilir;
      // sıra bozulursa "son okuma" bu okuma olmaz ve kart ondan ayrışır.
      if (c.sonOkumaTarih && t2 <= c.sonOkumaTarih) t2 = new Date(c.sonOkumaTarih.getTime() + 3600000);
      // Okuma makinenin kendi sayacını getirir; fark son okumadan (kart).
      await p.counterReading.create({
        data: {
          tenantId: tenant.id, deviceId: c.id, readingDate: t2,
          counterBlack: c.makineSb, counterColor: c.makineRenkli,
          deltaBlack: Math.max(0, c.makineSb - c.counterBlack),
          deltaColor: Math.max(0, c.makineRenkli - c.counterColor),
          monthlyRent: Number(c.monthlyRent),
          // Bu ay da cihazın KENDİ kanalı geçerli — burada rastgele seçmek,
          // yukarıda kurulan tutarlılığı son ayda bozardı.
          source: kaynakSec(kanallar.get(c.id), 1),
          billed: false, createdAt: t2,
        },
      });
      // Okuma geldi: kart onunla birlikte ilerler (createReading de böyle yapar).
      await p.device.update({ where: { id: c.id }, data: { counterBlack: c.makineSb, counterColor: c.makineRenkli } });
      c.counterBlack = c.makineSb;
      c.counterColor = c.makineRenkli;
      c.sonOkumaTarih = t2;
    } else bekleyen++;
  }
  console.log(`  bu ayın okuması: ${bekleyen} makine bekliyor · ${sessizCihazlar.size} makinenin sayacı 2 aydır gelmiyor`);

  // ── KAÇAN GELİR EKRANI: İKİ GERÇEK DURUM ──────────────────────────────
  // Ekranın en güçlü iki özelliği demoda HİÇ görünmüyordu (ölçtüm: geçmiş
  // dönem kaybı 0, şüpheli okuma 0). Demo bir özelliği göstermiyorsa, ürünü
  // değerlendiren kişi o özelliğin var olduğunu hiç öğrenmiyor.
  {
    // 1) GEÇMİŞ DÖNEMDEN KALMIŞ FATURALANMAMIŞ OKUMA.
    // Kapanmış bir ayda faturalanmadan kalan okuma, bir daha hiçbir turun
    // kapsamına girmiyor — sessiz ve KALICI kayıp. Gerçek bir bayide
    // 2026-02'den kalmış iki okuma bulunmuştu; ekran "bu dönem" gösterdiği
    // için görünmüyordu bile.
    const uc = cihazlar.filter((c) => !sessizCihazlar.has(c.id)).slice(6, 8);
    let unutulan = 0;
    for (const c of uc) {
      const hedef = new Date(ayBasi(3).getFullYear(), ayBasi(3).getMonth(), 1);
      const son = new Date(ayBasi(3).getFullYear(), ayBasi(3).getMonth() + 1, 1);
      const r = await p.counterReading.updateMany({
        where: {
          tenantId: tenant.id, deviceId: c.id, billed: true,
          readingDate: { gte: hedef, lt: son },
          calculatedCost: { gt: 0 },
        },
        data: { billed: false },
      });
      unutulan += r.count;
    }

    // 2) İNANDIRICI OLMAYAN OKUMA.
    // Sayaç artık cihazın kendi e-postasından insansız geliyor; yanlış bir
    // sayıyı durduracak kimse yok. Ekran fatura kesilmeden önceki SON
    // insanlı nokta. Şüphe ölçütü: kendi hızının 5 katı VE en az 5.000
    // sayfa. Buradaki senaryo gerçek hayatta sık: müşteri yıl sonu
    // katalog/rapor basımı yapmış ya da sayaç yanlış okunmuş.
    const aday = cihazlar.find((c) => !sessizCihazlar.has(c.id) && c.aylikSb >= 1500);
    let supheliYazildi = 0;
    if (aday) {
      const sicrama = Math.max(9000, aday.aylikSb * 8);
      // Makinenin sayacı + sıçrama; fark SON OKUMADAN (kart). Bu ay okuması
      // olmayan makinede fark bu ayın kısmi kullanımını da içerir.
      const yeniSb = aday.makineSb + sicrama;
      const yeniRenkli = aday.makineRenkli;
      const farkSb = Math.max(0, yeniSb - aday.counterBlack);
      const farkRenkli = Math.max(0, yeniRenkli - aday.counterColor);
      // Son okumadan SONRA olmalı: önüne düşerse "son okuma" bu satır olmaz.
      let t3 = gunOnce(2);
      if (aday.sonOkumaTarih && t3 <= aday.sonOkumaTarih) t3 = new Date(aday.sonOkumaTarih.getTime() + 3600000);
      const asim = Math.max(0, farkSb - (aday.includedBlack || 0));
      await p.counterReading.create({
        data: {
          tenantId: tenant.id, deviceId: aday.id, readingDate: t3,
          counterBlack: yeniSb, counterColor: yeniRenkli,
          deltaBlack: farkSb, deltaColor: farkRenkli,
          calculatedCost: Math.round((asim * Number(aday.pricePerBlack) + farkRenkli * Number(aday.pricePerColor || 0)) * 100) / 100,
          monthlyRent: 0,
          source: 'CIHAZ_EPOSTA',
          billed: false, createdAt: t3,
        },
      });
      await p.device.update({ where: { id: aday.id }, data: { counterBlack: yeniSb, counterColor: yeniRenkli } });
      aday.counterBlack = aday.makineSb = yeniSb;
      aday.counterColor = aday.makineRenkli = yeniRenkli;
      aday.sonOkumaTarih = t3;
      supheliYazildi = 1;
    }
    console.log(`  kaçan gelir: ${unutulan} geçmiş dönem okuması faturalanmamış · ${supheliYazildi} şüpheli okuma`);
  }

  // ── TONER DEĞİŞİMLERİ → VERİM SAHADA ÖLÇÜLÜYOR ────────────────────────
  // Her cihaza üç değişim yazılıyor: ilki referans, sonraki ikisi GÖZLEM.
  // Böylece hem cihaz hem model bazında verim ölçülmüş oluyor ve Sarf
  // Takibi ekranı ilk günden çalışıyor — kimse bir sayı yazmadan.
  let degisim = 0, gozlem = 0, tonerFisNo = 0, tonerFisi = 0;
  for (const c of cihazlar) {
    const tonerAd = c.mdl.toner;
    const parca = parcaHarita.get(tonerAd);
    if (!parca) continue;

    const kanallar = [{ kanal: 'BLACK', verim: c.mdl.verim, sayac: c.counterBlack, parcaAd: tonerAd }];
    if (c.mdl.renkli && c.mdl.tonerR && parcaHarita.get(c.mdl.tonerR)) {
      kanallar.push({ kanal: 'COLOR', verim: c.mdl.verimR ?? c.mdl.verim, sayac: c.counterColor, parcaAd: c.mdl.tonerR });
    }

    for (const k of kanallar) {
      const pr = parcaHarita.get(k.parcaAd);
      // Son değişimden bu yana ne kadar basıldığı: bazı cihazlarda tonerin
      // BİTMEK ÜZERE olması için bilerek yüksek seçiliyor.
      const kalanOran = rnd(0, 100) < 22 ? rnd(85, 96) / 100 : rnd(15, 70) / 100;
      const sonDegisimSayac = Math.max(0, k.sayac - Math.round(k.verim * kalanOran));
      // Beş değişim, 11 aya yayılmış: gelir penceresi 12 ay olduğu için
      // maliyet de aynı pencereye dağılmalı. Dört aya sıkıştırılsaydı
      // kârlılık, maliyeti eksik sayıp marjı olduğundan yüksek gösterirdi.
      const oncekiler = [];
      let imlec = sonDegisimSayac;
      for (let n = 0; n < 5; n++) {
        if (imlec <= 0) break;
        oncekiler.unshift(imlec);
        imlec -= Math.round(k.verim * (rnd(92, 108) / 100));
      }

      let onceki = null;
      for (let i = 0; i < oncekiler.length; i++) {
        const deger = oncekiler[i];
        const olculen = onceki === null ? null : deger - onceki;
        const tarih = gunOnce(330 - i * Math.floor(300 / Math.max(1, oncekiler.length - 1)) + rnd(-6, 6));

        // ── TONER DEĞİŞİMİ BİR SERVİS FİŞİDİR ────────────────────────────
        // Gerçek akışta toner stoktan FİŞLE çıkıyor; maliyet oraya
        // yazılıyor ve sözleşme kârlılığına oradan giriyor. İlk kurulumda
        // bu fişler yazılmamıştı ve sonuç sessizce yanlıştı: en büyük
        // maliyet kalemi hesaba hiç girmediği için bütün sözleşmeler
        // %95 marjla çalışıyor göründü.
        const fis = await p.serviceTicket.create({
          data: {
            tenantId: tenant.id, deviceId: c.id, customerId: c.customerId,
            // Uygulamanın kendi biçimi (lib/ticket-number: SF-<sıra>): demoda açılan
            // yeni fiş bu sıranın devamı olsun, "SF-1" diye en baştan başlamasın.
            ticketNumber: `SF-${++tonerFisNo}`,
            status: 'DELIVERED', priority: 'NORMAL',
            createdByUserId: patron.id, assignedUserId: teknisyen.id,
            // SARF DEĞİŞİMİ, arıza değil. 'TONER' yazılsaydı bu 230 fiş
            // güvenilirlik raporunda arıza sayılır ve her modelin en sık
            // "arızası" toner çıkardı — rapor hangi modelin gerçekten
            // bozulduğunu söyleyemezdi.
            faultCategory: 'CONSUMABLE',
            issueText: `${k.kanal === 'COLOR' ? 'Renkli' : 'S/B'} toner bitti`,
            actionText: `${k.parcaAd} takıldı, sayaç kaydedildi.`,
            laborCost: 0, totalCost: pr.satis,
            paymentStatus: 'PAID',
            createdAt: tarih, updatedAt: tarih, statusUpdatedAt: tarih,
          },
        });
        await p.ticketPart.create({
          data: {
            tenantId: tenant.id, ticketId: fis.id, partId: pr.id, quantity: 1,
            unitPrice: pr.satis, unitCost: pr.maliyet ?? null, createdAt: tarih,
          },
        });
        // Takılan toner stoktan DÜŞER. İlk kurulumda bu satır yoktu:
        // 227 toner fişe yazılmış ama raftan hiç eksilmemiş görünüyordu.
        await p.part.update({ where: { id: pr.id }, data: { stockQty: { decrement: 1 } } });
        tonerFisi++;

        await p.tonerChange.create({
          data: {
            tenantId: tenant.id, deviceId: c.id, channel: k.kanal,
            counterValue: deger, changedAt: tarih,
            observedYield: olculen && olculen >= 100 && olculen <= 200000 ? olculen : null,
            partId: pr.id, source: 'FIS', note: k.parcaAd,
          },
        });
        degisim++;
        if (olculen) gozlem++;
        onceki = deger;
      }
      await p.device.update({
        where: { id: c.id },
        data: k.kanal === 'BLACK'
          ? { tonerResetBlack: sonDegisimSayac, tonerChangedAt: gunOnce(30) }
          : { tonerResetColor: sonDegisimSayac, tonerChangedAt: gunOnce(30) },
      });
    }
  }
  console.log(`  ${degisim} toner değişimi (${tonerFisi} fiş) → ${gozlem} verim gözlemi (kimse elle girmedi)`);

  // ── SAYAÇ E-POSTASI KUYRUĞU ───────────────────────────────────────────
  // Cihazların kendi gönderdiği sayaç raporları. Kuyruk BİLEREK karışık:
  // çoğu eşleşip okumaya dönüşmüş, biri hiç eşleşmemiş (seri tanınmıyor),
  // biri de okunamamış. Hepsi eşleşseydi ekran hiçbir şey anlatmazdı;
  // hiçbiri eşleşmeseydi kanal çalışmıyor sanılırdı.
  {
    const epostali = cihazlar.slice(0, 12);
    for (let i = 0; i < epostali.length; i++) {
      const c = epostali[i];
      const gun = rnd(1, 20);
      await p.counterEmail.create({
        data: {
          tenantId: tenant.id, deviceId: c.id,
          fromAddress: `${c.brand.toLowerCase()}-${c.serialNo.toLowerCase()}@cihaz.demoburo.example`,
          subject: `Counter Report / Sayac Raporu — ${c.serialNo}`,
          rawText: [
            `Device: ${c.brand} ${c.model}`,
            `Serial Number: ${c.serialNo}`,
            `Total Black: ${c.counterBlack}`,
            c.counterColor ? `Total Color: ${c.counterColor}` : 'Total Color: 0',
            `Report Date: ${gunOnce(gun).toLocaleDateString('tr-TR')}`,
          ].join('\n'),
          serial: c.serialNo,
          parsedBlack: c.counterBlack, parsedColor: c.counterColor ?? 0,
          status: 'ISLENDI', receivedAt: gunOnce(gun),
        },
      });
    }
    // Seri tanınmadı: bu satır bayinin TEK TIKLA cihazla eşleştirmesini
    // bekliyor. Eşleşmezse o cihazın sayacı her ay sessizce kaybolur.
    await p.counterEmail.create({
      data: {
        tenantId: tenant.id,
        fromAddress: 'noreply@kyoceradocumentsolutions.example',
        subject: 'Counter Report — KM-A4821X',
        rawText: 'Device: Kyocera ECOSYS M2540dn\nSerial Number: KM-A4821X\nTotal Black: 48210\nTotal Color: 0',
        serial: 'KM-A4821X', parsedBlack: 48210, parsedColor: 0,
        status: 'BEKLIYOR', receivedAt: gunOnce(2),
      },
    });
    // Okunamayan biçim: ek ZIP içinde gelmiş, metin çıkarılamamış.
    await p.counterEmail.create({
      data: {
        tenantId: tenant.id,
        fromAddress: 'reports@canon-oip.example',
        subject: 'Meter Read Report (attachment)',
        rawText: 'Rapor ek dosyada (ZIP). Metin gövdesinde sayaç yok.',
        status: 'HATA', hata: 'Sayaç değeri bulunamadı — rapor ek dosyada geliyor.',
        receivedAt: gunOnce(5),
      },
    });
  }

  // ── SERVİS FİŞLERİ ────────────────────────────────────────────────────
  let fisNo = 0, fisSayisi = 0;
  for (const c of cihazlar) {
    // Cihaz başına 1-4 arıza (6 ayda). Daha azını üretince aşınma
    // parçaları model başına üç kullanıma ulaşmıyor ve fişteki "bu
    // modelde en çok kullanılanlar" önerisi yalnız toneri gösteriyordu.
    //
    // YAŞLI CİHAZ DAHA ÇOK BOZULUR. Bu bir süsleme değil, ürünün anlattığı
    // şeyin ta kendisi: yenileme kararı "yaşlı" olduğu için değil, yaşlı
    // OLDUĞU İÇİN sürekli servis yediği için verilir. Yaşı arızadan
    // bağımsız dağıtsaydık demo yaşlı ama hiç bozulmayan makineler
    // üretirdi ve yenileme raporu yine boş kalırdı.
    const kac = c.yasli ? rnd(4, 7) : rnd(1, 4);
    for (let i = 0; i < kac; i++) {
      const a = secim(ARIZALAR);
      const kapali = rnd(0, 100) < 78;
      // AÇIK FİŞ ESKİ OLAMAZ. İlk kurulumda bütün fişler yıla yayılıyordu
      // ve panoda "300 gün" bekleyen açık fişler çıkıyordu — hiçbir bayi
      // fişi on ay açık bırakmaz, demo ihmal edilmiş bir işletme gibi
      // görünüyordu. Kapanmışlar yıla yayılı, açıklar bu ayın işi.
      const tarih = kapali ? gunOnce(rnd(12, 350)) : gunOnce(rnd(0, 11));
      const iscilik = secim([0, 0, 450, 600, 750]);

      const fis = await p.serviceTicket.create({
        data: {
          tenantId: tenant.id, deviceId: c.id, customerId: c.customerId,
          ticketNumber: `SF-${tonerFisNo + ++fisNo}`,
          status: kapali ? secim(['DELIVERED', 'READY']) : secim(['NEW', 'IN_SERVICE', 'WAITING_FOR_PART']),
          priority: secim(['LOW', 'NORMAL', 'NORMAL', 'HIGH']),
          createdByUserId: patron.id, assignedUserId: teknisyen.id,
          faultCategory: a.k, issueText: a.m, actionText: kapali ? a.i : null,
          laborCost: iscilik, totalCost: iscilik,
          paymentStatus: kapali && rnd(0, 100) < 70 ? 'PAID' : 'UNPAID',
          createdAt: tarih, updatedAt: tarih, statusUpdatedAt: tarih,
        },
      });
      fisSayisi++;

      // Parça takıldıysa: stoktan düşer VE o günün maliyeti fişe donar.
      if (kapali && rnd(0, 100) < 62) {
        // Takılan parça ARIZAYLA UYUMLU: rastgele parça takmak, "bu modelde
        // en çok kullanılanlar" önerisini de anlamsız yapardı.
        const adAdaylari = a.k === 'TONER' ? [c.mdl.toner]
          : a.k === 'PAPER_JAM' || a.k === 'ROLLER' ? ['Kağıt Alma Pateni (set)', 'Transfer Rulosu']
            : a.k === 'PERIODIC_MAINTENANCE' ? ['Fuser Film Kılıfı', 'Kağıt Alma Pateni (set)']
              : a.k === 'FUSER' ? ['Fuser Film Kılıfı']
                : a.k === 'DRUM' ? ['Kyocera DK-1150 Drum Ünitesi']
                  : ['Fuser Film Kılıfı', 'Transfer Rulosu'];
        const pr = parcaHarita.get(secim(adAdaylari));
        if (pr) {
          const adet = rnd(1, 2);
          await p.ticketPart.create({
            data: {
              tenantId: tenant.id, ticketId: fis.id, partId: pr.id, quantity: adet,
              unitPrice: pr.satis, unitCost: pr.maliyet ?? null, createdAt: tarih,
            },
          });
          await p.part.update({ where: { id: pr.id }, data: { stockQty: { decrement: adet } } });
          const toplam = iscilik + pr.satis * adet;
          await p.serviceTicket.update({ where: { id: fis.id }, data: { totalCost: toplam } });

          await p.accountEntry.create({
            data: {
              tenantId: tenant.id, customerId: c.customerId, ticketId: fis.id,
              type: 'SALE', product: `Servis ${fis.ticketNumber}`, amount: toplam,
              method: 'OPEN_ACCOUNT', notes: 'Servis fişi', createdByName: 'Serkan Yalçın', date: tarih,
            },
          });
        }
      }
    }
  }
  console.log(`  ${fisSayisi} arıza fişi (+ ${tonerFisi} toner fişi)`);

  // ── STOK DENKLEŞTİRME ─────────────────────────────────────────────────
  // Yıl boyunca tüketilen parça, açılış alışlarından fazla olabiliyor ve
  // stok EKSİYE düşüyordu. Eksi stok gerçek hayatta olmaz: bayi biterken
  // yeniden alır. Tüketim belli olduktan sonra eksik kalan miktar üç ayrı
  // alışa bölünerek yıla yayılıyor — tedarikçi karşılaştırması da bundan
  // besleniyor.
  //
  // Ortalama maliyet bu alışlarla yeniden hesaplanıyor ama FİŞLERE
  // DONDURULMUŞ maliyetlere DOKUNULMUYOR: o fişin o günkü maliyeti neyse
  // odur, sonraki alışlar geçmişi değiştirmez.
  {
    const TEDARIKCILER = ['Anadolu Bilgisayar', 'Kadıköy Ofis', 'Acil Tedarik'];
    let ekAlis = 0;
    const hepsi = await p.part.findMany({
      where: { tenantId: tenant.id },
      select: { id: true, name: true, stockQty: true, avgCost: true, buyPrice: true, minStock: true },
      // Sıra sabit: sırasız sorguda veritabanı her bayide başka sıra döndürüyor,
      // kritik kalan üç parça ve rastgele sayıların sırası hesaptan hesaba değişiyordu.
      orderBy: { sku: 'asc' },
    });
    // Üç parça BİLEREK kritik seviyede bırakılıyor: "Kritik Stok" kartı
    // sıfır gösterseydi o uyarının ne işe yaradığı anlaşılmazdı.
    const kritikler = new Set(hepsi.slice(0, 3).map((x) => x.id));
    for (const parca of hepsi) {
      const hedefKalan = kritikler.has(parca.id)
        ? Math.max(0, parca.minStock - rnd(0, 2))
        : parca.minStock + rnd(1, 6);
      const eksik = hedefKalan - parca.stockQty;
      if (eksik <= 0) continue;

      // Üç parti: yılın başı, ortası, sonu. Miktarlar eşit bölünüyor,
      // artan son partiye ekleniyor.
      const parti = [Math.floor(eksik / 3), Math.floor(eksik / 3), eksik - 2 * Math.floor(eksik / 3)]
        .filter((n) => n > 0);
      let stok = Math.max(0, parca.stockQty);
      let ortalama = parca.avgCost === null ? null : Number(parca.avgCost);
      const temel = Number(parca.buyPrice) || Number(parca.avgCost) || 0;
      let gun = 300;
      for (let i = 0; i < parti.length; i++) {
        const adet = parti[i];
        // Fiyat yıl içinde oynuyor — sabit fiyat, ortalama maliyetin
        // neden gerekli olduğunu gösteremezdi.
        const birim = Math.round(temel * (1 + (rnd(-8, 14) / 100)));
        ortalama = stok > 0 && ortalama
          ? Math.round(((stok * ortalama + adet * birim) / (stok + adet)) * 100) / 100
          : birim;
        stok += adet;
        await p.partPurchase.create({
          data: {
            tenantId: tenant.id, partId: parca.id, quantity: adet, unitCost: birim,
            supplier: TEDARIKCILER[(i + parti.length) % TEDARIKCILER.length],
            invoiceNo: `A-2026${String(rnd(1000, 9999))}`,
            purchasedAt: gunOnce(gun), avgAfter: ortalama,
          },
        });
        ekAlis++;
        gun -= Math.floor(260 / parti.length);
      }
      await p.part.update({
        where: { id: parca.id },
        data: { stockQty: hedefKalan, avgCost: ortalama },
      });
    }
    console.log(`  stok denkleştirildi: ${ekAlis} ek alış, eksi stok kalmadı`);
  }

  // ── SÖZLEŞMELER ───────────────────────────────────────────────────────
  // Her müşteriye bir sözleşme. Biri BİLEREK eski fiyatta (Kuzey Nakliyat)
  // ve kârlılık ekranında hedefin altında çıkıyor; ekranın anlatacağı
  // hikâye o.
  let sozNo = 0;
  for (let i = 0; i < musteriler.length; i++) {
    const m = musteriler[i];
    const kendi = cihazlar.filter((c) => c.customerId === m.id);
    if (!kendi.length) continue;

    const baslangic = gunOnce(rnd(400, 900));
    const bitis = new Date(baslangic.getTime() + 730 * 86400000);
    const soz = await p.contract.create({
      data: {
        tenantId: tenant.id, customerId: m.id,
        contractNo: `${bayi.onEk}-SZL-${String(++sozNo).padStart(3, '0')}`,
        startDate: baslangic, endDate: bitis,
        noticeDays: 30, autoRenew: true, renewMonths: 12,
        escalationMonths: 12, escalationRate: 25,
        lastEscalationAt: (i === 3 || i === 6) ? null : gunOnce(rnd(60, 340)),
        status: 'AKTIF',
        notes: (i === 3 || i === 6) ? 'İki yıldır zam yapılmadı — yenilemede konuşulacak.' : null,
      },
    });
    for (const c of kendi) {
      await p.contractDevice.create({
        data: {
          tenantId: tenant.id, contractId: soz.id, deviceId: c.id,
          monthlyRent: c.monthlyRent, pricePerBlack: c.pricePerBlack,
          pricePerColor: c.pricePerColor, includedBlack: c.includedBlack,
        },
      });
    }
  }
  console.log(`  ${sozNo} sözleşme`);

  // ── FATURALAR (son 4 ay) + TAHSİLAT ───────────────────────────────────
  let faturaNo = 0, faturaSayisi = 0;
  for (let ay = 12; ay >= 1; ay--) {
    const d = ayBasi(ay);
    const per = donem(d);
    const tarih = new Date(d.getFullYear(), d.getMonth(), 28);

    for (const m of musteriler) {
      const kendi = cihazlar.filter((c) => c.customerId === m.id);
      if (!kendi.length) continue;

      const satirlar = [];
      let ara = 0;
      for (const c of kendi) {
        satirlar.push({
          kind: 'RENTAL', description: `${c.brand} ${c.model} — ${per} kira`,
          deviceId: c.id, quantity: 1, unitPrice: Number(c.monthlyRent), lineTotal: Number(c.monthlyRent),
        });
        ara += Number(c.monthlyRent);

        const sbAdet = Math.max(0, c.aylikSb - (c.includedBlack || 0));
        if (sbAdet > 0) {
          const tutar = Math.round(sbAdet * Number(c.pricePerBlack) * 100) / 100;
          satirlar.push({
            kind: 'COUNTER', description: `S/B sayaç ${sbAdet.toLocaleString('tr-TR')} sayfa`,
            deviceId: c.id, quantity: sbAdet, unitPrice: Number(c.pricePerBlack), lineTotal: tutar,
          });
          ara += tutar;
        }
        if (c.aylikRenkli > 0 && c.pricePerColor) {
          const tutar = Math.round(c.aylikRenkli * Number(c.pricePerColor) * 100) / 100;
          satirlar.push({
            kind: 'COUNTER', description: `Renkli sayaç ${c.aylikRenkli.toLocaleString('tr-TR')} sayfa`,
            deviceId: c.id, quantity: c.aylikRenkli, unitPrice: Number(c.pricePerColor), lineTotal: tutar,
          });
          ara += tutar;
        }
      }
      ara = Math.round(ara * 100) / 100;
      const kdv = Math.round(ara * 0.2 * 100) / 100;
      const toplam = Math.round((ara + kdv) * 100) / 100;

      // Eski aylar ödenmiş, son ay açık — Tahsilat ekranı iş göstersin.
      const odendi = ay >= 2;
      const fatura = await p.customerInvoice.create({
        data: {
          tenantId: tenant.id, customerId: m.id,
          // Uygulamanın kendi biçimi (lib/invoicing nextInvoiceNumber): sayaç
          // önce artar sonra kullanılır, yıl faturanın yılı. Sonda bayinin
          // sayacı son numaraya çekiliyor: ziyaretçinin kestiği ilk fatura
          // "SF-FAT-…-00002" diye başka biçimde en baştan başlamasın.
          invoiceNumber: `SF-FAT-${tarih.getFullYear()}-${String(++faturaNo).padStart(5, '0')}`,
          period: per, invoiceDate: tarih,
          dueDate: new Date(tarih.getTime() + 15 * 86400000),
          status: odendi ? 'PAID' : 'OPEN',
          subtotal: ara, vatRate: 20, vatAmount: kdv, totalAmount: toplam,
          paidAmount: odendi ? toplam : 0, paidAt: odendi ? new Date(tarih.getTime() + rnd(3, 14) * 86400000) : null,
          createdAt: tarih,
          lines: { create: satirlar.map((s) => ({ ...s, tenantId: tenant.id })) },
        },
      });
      faturaSayisi++;

      if (odendi) {
        const odemeTarih = new Date(tarih.getTime() + rnd(3, 14) * 86400000);
        const odeme = await p.payment.create({
          data: {
            tenantId: tenant.id, customerId: m.id, amount: toplam,
            method: secim(['TRANSFER', 'TRANSFER', 'CASH']),
            paymentDate: odemeTarih, reconciled: true,
            notes: `${per} dönemi tahsilatı`,
          },
        });
        await p.invoicePayment.create({
          data: { tenantId: tenant.id, invoiceId: fatura.id, paymentId: odeme.id, amount: toplam, allocatedAt: odemeTarih },
        });
        // NAKİT ESASLI GELİR: muhasebe özeti Payment'ı değil
        // FinancialTransaction'ı okuyor; ikisi de yazılmazsa
        // "tahsilat var ama muhasebede yok" çelişkisi görünür.
        await p.financialTransaction.create({
          data: {
            tenantId: tenant.id, customerId: m.id, invoiceId: fatura.id,
            type: 'INCOME', category: 'COUNTER_FEE', amount: toplam,
            method: odeme.method, description: `Tahsilat — ${fatura.invoiceNumber}`, date: odemeTarih,
          },
        });
      }
    }
  }
  // Yeni fatura bu sıranın devamı: nextInvoiceNumber sayacı artırıp kullanıyor.
  await p.tenant.update({ where: { id: tenant.id }, data: { nextInvoiceSeq: faturaNo } });
  console.log(`  ${faturaSayisi} fatura (12 ay) + tahsilatlar · sonraki fatura no ${faturaNo + 1}`);

  // ── BU HAFTANIN TAHSİLATLARI ──────────────────────────────────────────
  // Açık faturaların birkaçı son günlerde ödeniyor. Olmasaydı pano
  // "bugünkü tahsilat ₺0" derdi ve işletme durmuş gibi görünürdü.
  {
    const acik = await p.customerInvoice.findMany({
      where: { tenantId: tenant.id, status: 'OPEN' },
      // Aynı günün faturaları arasında sıra numarayla sabit: yoksa her hesapta başka fatura ödenmiş çıkıyor.
      orderBy: [{ invoiceDate: 'asc' }, { invoiceNumber: 'asc' }], take: 3,
      select: { id: true, customerId: true, invoiceNumber: true, totalAmount: true },
    });
    for (let i = 0; i < acik.length; i++) {
      const f = acik[i];
      const tutar = Number(f.totalAmount);
      const t = gunOnce(i);
      const odeme = await p.payment.create({
        data: {
          tenantId: tenant.id, customerId: f.customerId, amount: tutar,
          method: secim(['TRANSFER', 'CASH']), paymentDate: t, reconciled: true,
          notes: 'Tahsilat',
        },
      });
      await p.invoicePayment.create({
        data: { tenantId: tenant.id, invoiceId: f.id, paymentId: odeme.id, amount: tutar, allocatedAt: t },
      });
      await p.financialTransaction.create({
        data: {
          tenantId: tenant.id, customerId: f.customerId, invoiceId: f.id,
          type: 'INCOME', category: 'COUNTER_FEE', amount: tutar,
          method: odeme.method, description: `Tahsilat — ${f.invoiceNumber}`, date: t,
        },
      });
      await p.customerInvoice.update({
        where: { id: f.id },
        data: { status: 'PAID', paidAmount: tutar, paidAt: t },
      });
    }
    console.log(`  ${acik.length} tahsilat bu hafta yapıldı (pano boş kalmasın)`);
  }

  // ── SON FATURALANAN DÖNEM ─────────────────────────────────────────────
  // Cihazın hangi döneme kadar faturalandığı yazılmazsa aynı ay iki kez
  // faturalanabilir. Son fatura GEÇEN AYIN; bu ay bilerek açık bırakıldı
  // ki demoda ay sonu faturalaması gerçekten çalıştırılabilsin.
  {
    const sonDonem = donem(ayBasi(1));
    await p.device.updateMany({ where: { tenantId: tenant.id }, data: { lastInvoicedPeriod: sonDonem } });
  }

  // ── GİDERLER ──────────────────────────────────────────────────────────
  for (let ay = 12; ay >= 1; ay--) {
    const d = ayBasi(ay);
    for (const [kod, ad, tutar] of [['RENT', 'Depo kirası', 18000], ['SALARY', 'Personel', 62000], ['FUEL', 'Servis aracı yakıt', 9500], ['PART_PURCHASE', 'Toner alımı', 24000]]) {
      const tarih = new Date(d.getFullYear(), d.getMonth(), 5);
      const miktar = tutar + rnd(-1500, 1500);
      await p.expense.create({
        data: {
          tenantId: tenant.id, category: kod, amount: miktar,
          description: `${donem(d)} — ${ad}`, date: tarih, method: 'TRANSFER',
        },
      });
      await p.financialTransaction.create({
        data: {
          tenantId: tenant.id, type: 'EXPENSE', category: kod, amount: miktar,
          method: 'TRANSFER', description: `${donem(d)} — ${ad}`, date: tarih,
        },
      });
    }
  }

  // ── MÜŞTERİ PANELİ TALEPLERİ ──────────────────────────────────────────
  // Müşteri kendi panelinden arıza bildiriyor ya da sayaç giriyor. Üçü
  // BEKLİYOR: bu ekranın işi o kuyruğu boşaltmak, boş kuyruk anlatmıyor.
  {
    const portalli = musteriler.slice(0, 6);
    const bildirimler = [
      { tur: 'ARIZA', durum: 'BEKLIYOR', aciklama: 'Sabahtan beri kağıt sıkışıyor, arka kapaktan çıkarıyoruz ama tekrarlıyor.' },
      { tur: 'SAYAC', durum: 'BEKLIYOR', aciklama: null },
      { tur: 'ARIZA', durum: 'BEKLIYOR', aciklama: 'Renkli çıktıda sararma var, sunum bastıramıyoruz.' },
      { tur: 'ARIZA', durum: 'ISLENDI', aciklama: 'Tarayıcı ağa bağlanmıyor.', notu: 'IP çakışması giderildi, fiş açıldı.' },
      { tur: 'SAYAC', durum: 'ISLENDI', aciklama: null, notu: 'Okuma kaydedildi.' },
      { tur: 'ARIZA', durum: 'REDDEDILDI', aciklama: 'Kağıt bitti uyarısı geliyor.', notu: 'Kağıt takviyesi müşteride — arıza değil.' },
    ];
    for (let i = 0; i < bildirimler.length; i++) {
      const b = bildirimler[i];
      const m = portalli[i % portalli.length];
      const kendi = cihazlar.filter((c) => c.customerId === m.id);
      const c = kendi[0];
      if (!c) continue;
      const t = gunOnce(b.durum === 'BEKLIYOR' ? rnd(1, 5) : rnd(20, 90));
      await p.portalRequest.create({
        data: {
          tenantId: tenant.id, customerId: m.id, deviceId: c.id,
          tur: b.tur, aciklama: b.aciklama, durum: b.durum, notu: b.notu ?? null,
          sayacBlack: b.tur === 'SAYAC' ? c.counterBlack + rnd(50, 400) : null,
          sayacColor: b.tur === 'SAYAC' ? (c.counterColor || null) : null,
          createdAt: t, islenenAt: b.durum === 'BEKLIYOR' ? null : t,
        },
      });
    }
  }

  // ── WHATSAPP KUYRUĞU ──────────────────────────────────────────────────
  // Müşteri WhatsApp'tan yazıyor ya da sayaç fotoğrafı gönderiyor. Biri
  // TANINMAYAN NUMARADAN: "sisteme ekle" akışı oradan çıkıyor.
  {
    const mesajlar = [
      { m: 0, text: 'Merhaba, makine kağıt çekmiyor. Bugün bakabilir misiniz?', ariza: true, handled: false },
      { m: 1, text: 'Sayaç fotoğrafını gönderiyorum.', foto: true, handled: false },
      { m: 2, text: 'Toner bitmek üzere, yenisini yollayabilir misiniz?', ariza: true, handled: false },
      { m: 3, text: 'Teşekkürler, sorun çözüldü.', handled: true },
    ];
    for (let i = 0; i < mesajlar.length; i++) {
      const x = mesajlar[i];
      const m = musteriler[x.m];
      await p.whatsAppMessage.create({
        data: {
          tenantId: tenant.id, customerId: m.id,
          waMessageId: `wamid.DEMO${Date.now()}${i}`,
          fromPhone: `9${m.phone.replace(/\D/g, '')}`,
          contactName: m.name,
          text: x.text,
          mediaId: x.foto ? 'DEMO-MEDIA-1' : null, mediaType: x.foto ? 'image' : null,
          receivedAt: gunOnce(rnd(1, 8)),
          handled: x.handled, isFaultReport: !!x.ariza,
        },
      });
    }
    // Tanınmayan numara: sistemde müşterisi yok.
    await p.whatsAppMessage.create({
      data: {
        tenantId: tenant.id, customerId: null,
        waMessageId: `wamid.DEMO${Date.now()}X`,
        fromPhone: '905367778899', contactName: 'Burak Şen',
        text: 'Merhaba, fotokopi kiralama fiyatlarınızı öğrenebilir miyim?',
        receivedAt: gunOnce(1), handled: false,
      },
    });
  }

  // ── BAYİ PAZARI İLANLARI ──────────────────────────────────────────────
  // Bu bayinin SATTIKLARI. Komşu bayilerin ilanları ayrıca kuruluyor
  // (komsulariKur) ve beş demo hesabı da aynı pazarı görüyor.
  {
    const ilanlar = [
      { kind: 'PART', title: 'Kyocera TK-1170 Toner (orijinal)', brand: 'Kyocera', model: 'TK-1170', condition: 'SIFIR', category: 'Toner', price: 1150, quantity: 6, unit: 'adet' },
      { kind: 'MACHINE', title: 'Canon imageRUNNER 2425 — sözleşmeden çıkan', brand: 'Canon', model: 'imageRUNNER 2425', condition: 'IKINCI_EL', category: 'Fotokopi', price: 28500, quantity: 1, unit: 'adet' },
      { kind: 'PART', title: 'Fuser Film Kılıfı (HP/Canon uyumlu)', brand: 'HP', model: '2035/LBP', condition: 'SIFIR', category: 'Yedek Parça', price: 520, quantity: 9, unit: 'adet' },
      { kind: 'MACHINE', title: 'Kyocera ECOSYS M2540dn — düşük sayaç', brand: 'Kyocera', model: 'ECOSYS M2540dn', condition: 'IKINCI_EL', category: 'Yazıcı', price: 12900, quantity: 2, unit: 'adet' },
    ];
    for (const x of ilanlar) {
      await p.marketListing.create({
        data: {
          sellerTenantId: tenant.id, ...x,
          description: `${bayi.ad} stoğundan. Fatura kesilir, kargo alıcıya aittir.`,
          city: bayi.sehir, status: 'ACTIVE',
          createdAt: gunOnce(rnd(3, 60)),
        },
      });
    }
    console.log(`  bayi pazarı: ${ilanlar.length} kendi ilanı`);
  }

  // ── TEKLİF ────────────────────────────────────────────────────────────
  // Aday müşteri: henüz kayıtlı değil. Ölçülmüş modellerden fiyat çıkıyor.
  const teklif = await p.teklif.create({
    data: {
      tenantId: tenant.id, teklifNo: `TKF-${BUGUN.getFullYear()}-0001`,
      musteriAdi: 'Boğaziçi Denetim ve Danışmanlık',
      yetkili: 'Aylin Kaya', telefon: '05329990055', eposta: 'aylin@bogazicidenetim.example',
      durum: 'TASLAK', gecerlilikGun: 30,
      notlar: 'Mevcut tedarikçileriyle sözleşmeleri 2 ay sonra bitiyor. Üç katta toplam 4 makine.',
      satirlar: {
        create: [
          { tenantId: tenant.id, marka: 'Kyocera', model: 'ECOSYS M2540dn', adet: 2, aylikSayfaSb: 4200, aylikSayfaRenkli: 0, mevcutAylikTutar: 3900 },
          { tenantId: tenant.id, marka: 'Canon', model: 'imageRUNNER 2425', adet: 1, aylikSayfaSb: 6500, aylikSayfaRenkli: 0, mevcutAylikTutar: 3400 },
          { tenantId: tenant.id, marka: 'Ricoh', model: 'IM 350F', adet: 1, aylikSayfaSb: 3100, aylikSayfaRenkli: 0, mevcutAylikTutar: 2150 },
        ],
      },
    },
  });
  console.log(`  1 teklif (${teklif.teklifNo})`);

  // ── AĞ TARAYICI ───────────────────────────────────────────────────────
  // Demonun en çok soru alan ekranı: sistem hangi makinenin sıkıştığını,
  // hangisinin toneri ya da drumu bittiğini KENDİSİ söylüyor. Veri yoksa
  // ekran boş açılır ve anlatılamaz. En büyük müşterinin ağında birkaç saat
  // önce bir tarama var: makineleri eşleşiyor (sayaçlar onay bekliyor),
  // ikisi sistemde kayıtlı değil — "cihaz olarak ekle" kutusu görünsün.
  //
  // ⚠ Ölçüm 3 günden eskiyse panel onu güncel saymaz (DURUM_TAZE_MS):
  // demo günü sabahı bu betik bir kez çalıştırılmalı.
  let agUyari = 0;
  {
    const ana = musteriler[0];
    const agCihazlari = await p.device.findMany({
      // Yalnız bu kurulumun makineleri: aynı anda demoya cihaz açıp silen bir
      // test (test-sayac-olcek, test-seri-ogrenme) taramaya girip kurulumu
      // "kayıt bulunamadı" ile yarıda kesiyordu.
      where: { tenantId: tenant.id, customerId: ana.id, id: { in: cihazlar.map((c) => c.id) } },
      orderBy: { serialNo: 'asc' },
      select: { id: true, brand: true, model: true, serialNo: true, counterBlack: true, counterColor: true },
    });
    const taramaAni = new Date(BUGUN.getTime() - 3 * 3600000);
    const dun = new Date(taramaAni.getTime() - 86400000);
    // Makine başına cihazın kendi söylediği: biri sıkışık ve toneri bitiyor,
    // biri servis istiyor, birinin drumu bitmek üzere; gerisi temiz.
    const DURUMLAR = [
      { siyah: 6, renk: 52, uyarilar: ['SIKISMA'] },
      { siyah: 58, renk: 37, uyarilar: ['SERVIS_GEREKLI'] },
      { siyah: 71, renk: 64, uyarilar: [], drum: 8 },
      { siyah: 44, renk: 81, uyarilar: [] },
      { siyah: 90, renk: 58, uyarilar: [] },
      { siyah: 33, renk: 70, uyarilar: [] },
    ];
    const satirlar = [];
    const makine = new Map(cihazlar.map((c) => [c.id, c]));
    for (let i = 0; i < agCihazlari.length; i++) {
      const d = agCihazlari[i];
      const durum = DURUMLAR[i % DURUMLAR.length];
      const renkli = (d.counterColor ?? 0) > 0;
      // ── "SON OKUMA" UYGULAMANIN KURALIYLA ──
      // Ekrandaki son okuma ve "+N" faturayı belirleyen sayıdır: cihazın SON
      // OKUMASI, okuması hiç yoksa kart (lib/sayac-tarama karsilastirmaSayaci).
      // Burada kart yazılıyordu; kart okumadan ayrışınca ekran "+377" dedi,
      // onay 1.748 sayfa faturaladı.
      const son = await p.counterReading.findFirst({ where: { deviceId: d.id }, orderBy: { readingDate: 'desc' }, select: { counterBlack: true, counterColor: true } });
      const sonSiyah = son ? son.counterBlack : d.counterBlack;
      const sonRenkli = son ? son.counterColor : d.counterColor;
      // Tarama makinenin KENDİ sayacını okur: son okumadan bu yana basılanla
      // birlikte. Son okumanın ÜSTÜNDE olmalı; altında kalırsa onay "geriledi" der.
      const m = makine.get(d.id);
      const sb = Math.max(sonSiyah ?? 0, m?.makineSb ?? 0) + rnd(180, 900);
      // Tek renkli makinede renkli sayaç değişmez: son okumadaki değer (cihazSonucu kuralı).
      const rk = renkli ? Math.max(sonRenkli ?? 0, m?.makineRenkli ?? 0) + rnd(60, 400) : (sonRenkli ?? 0);
      const kalemler = [
        { ad: 'Black Toner', yuzde: durum.siyah, tur: 'TONER' },
        ...(renkli ? [{ ad: 'Cyan Toner', yuzde: durum.renk, tur: 'TONER' }] : []),
        { ad: 'Drum Unit', yuzde: durum.drum ?? rnd(35, 90), tur: 'PARCA' },
      ];
      const olcum = { siyah: durum.siyah, renkli: renkli ? durum.renk : null };
      const parca = Math.min(...kalemler.filter((k) => k.tur === 'PARCA').map((k) => k.yuzde));
      await p.device.update({
        where: { id: d.id },
        data: {
          olcumAt: taramaAni, olcumSiyah: olcum.siyah, olcumRenkli: olcum.renkli, olcumParca: parca, olcumSarf: kalemler,
          cihazUyarilari: durum.uyarilar, uyariAt: durum.uyarilar.length ? dun : null,
        },
      });
      if (durum.uyarilar.length) {
        agUyari++;
        await p.cihazOlayi.createMany({ data: durum.uyarilar.map((kod) => ({ tenantId: tenant.id, deviceId: d.id, kod, basladi: dun, gorulme: 2 })) });
      }
      satirlar.push({
        ip: `192.168.1.${21 + i}`, marka: d.brand, model: d.model, seri: d.serialNo, deviceId: d.id,
        toplam: sb + (renkli ? rk : 0), siyah: sb, renkli: rk, ayrim: renkli ? 'DOGRULANDI' : 'TEK_RENK', sebep: null,
        sonSiyah, sonRenkli, durum: 'YAZILABILIR',
        sarf: kalemler.map((k) => ({ ad: k.ad, yuzde: k.yuzde })), uyarilar: durum.uyarilar, olcum,
        durumOkundu: true, kalemler, parca,
      });
    }
    // Sistemde kayıtlı olmayan iki yazıcı: müşterinin kendi aldığı ya da
    // henüz girilmemiş makineler. "Cihaz olarak ekle" kutusu bunlar için.
    const kayitsiz = [
      { marka: 'HP', model: 'HP LaserJet Pro M404dn', seri: `PHCBR${bayi.veriN ?? bayi.n}${rnd(1000, 9999)}`, sb: rnd(12000, 30000), toner: 63, ad: 'Black Cartridge HP 59A' },
      { marka: 'Pantum', model: 'Pantum M7100DW', seri: `CA2${bayi.veriN ?? bayi.n}${rnd(100000, 999999)}`, sb: rnd(6000, 15000), toner: 18, ad: 'Black Toner' },
    ];
    kayitsiz.forEach((k, i) => satirlar.push({
      ip: `192.168.1.${60 + i}`, marka: k.marka, model: k.model, seri: k.seri, deviceId: null,
      toplam: k.sb, siyah: k.sb, renkli: 0, ayrim: 'TEK_RENK', sebep: null, sonSiyah: null, sonRenkli: null, durum: 'ESLESMEDI',
      sarf: [{ ad: k.ad, yuzde: k.toner }], uyarilar: [], olcum: { siyah: k.toner, renkli: null },
      durumOkundu: true, kalemler: [{ ad: k.ad, yuzde: k.toner, tur: 'TONER' }], parca: null,
    }));
    await p.sayacTaramasi.create({
      data: {
        tenantId: tenant.id, createdAt: taramaAni, bilgisayar: 'RESEPSIYON-PC', surum: TARAYICI_SURUMU, taranan: 254,
        bulunan: satirlar.length, eslesen: agCihazlari.length, yazilabilir: agCihazlari.length, yazilan: 0, sonuc: satirlar,
      },
    });
    console.log(`  ağ tarayıcı: ${ana.name} ağında ${satirlar.length} yazıcı · ${agUyari} uyarı · ${kayitsiz.length} yazıcı eklenmeyi bekliyor`);

    // ── KAÇAN TONER (lib/kacan-toner.ts) ──────────────────────────────────
    // Tarayıcı, toneri bugün dolu görünen makinelerde tonerin birkaç hafta
    // önce bitmeye yakından doluya sıçradığını görmüş; bayi o arada toner
    // vermemiş (fiş, sevk, satış yok) → müşteri başka yerden almış. Değişim,
    // makinenin son (fişli) değişiminden sonraya konur ki "bayi verdi"
    // sayılmasın; 7 günden eski olmalı ki liste onu göstersin.
    let kacan = 0;
    for (let i = 0; i < agCihazlari.length && kacan < 3; i++) {
      if (DURUMLAR[i % DURUMLAR.length].siyah < 44) continue;
      const d = agCihazlari[i];
      const son = await p.tonerChange.findFirst({ where: { deviceId: d.id, channel: 'BLACK' }, orderBy: { changedAt: 'desc' }, select: { changedAt: true, counterValue: true } });
      const sonAn = son?.changedAt.getTime() ?? gunOnce(60).getTime();
      const an = Math.min(gunOnce(8 + kacan * 5).getTime(), sonAn + 18 * 86400000);
      if (an - sonAn < 5 * 86400000 || an > gunOnce(8).getTime()) continue;
      const sayac = Math.max((son?.counterValue ?? 0) + 1, (d.counterBlack ?? 0) - rnd(300, 900));
      await p.tonerChange.create({
        data: {
          tenantId: tenant.id, deviceId: d.id, channel: 'BLACK', counterValue: sayac, changedAt: new Date(an),
          observedYield: null, partId: null, source: 'TARAYICI', note: `%${rnd(4, 9)} → %${rnd(93, 98)}`,
        },
      });
      kacan++;
    }
    console.log(`  kaçan toner: ${kacan} değişim tarayıcıda görüldü, bayiden toner gitmemiş`);
  }

  await import('./seed-demo-parca-omru.mjs').then((m) => m.parcaOmruDemosu(p, tenant.id)).catch((e) => console.log(`  ⚠ parça ömrü demosu kurulamadı: ${e?.message ?? e}`));
  await import('./seed-demo-emanet.mjs').then((m) => m.emanetDemosunuKur(p, tenant.id)).then((r) => console.log(`  emanet: ${r.satir} defter satırı (müşteride duran toner)`)).catch((e) => console.error('  ⚠ emanet demosu kurulamadı:', e?.message ?? e));
  await import('./seed-demo-depo.mjs').then((m) => m.depoDemosunuKur(p, tenant.id)).then((r) => console.log(`  depolar: ${r.depo} depo/araç · ${r.satir} stok satırı`)).catch((e) => console.error('  ⚠ depo demosu kurulamadı:', e?.message ?? e));

  // ── ÖZET ──────────────────────────────────────────────────────────────
  const say = async (f) => f;
  console.log('');
  console.log(`  YÖNETİCİ  : ${PATRON}`);
  console.log(`  TEKNİSYEN : ${TEKNISYEN}`);
  console.log(`  ŞİFRE     : ${bayi.ekipTest ? '(sunucudaki EKIP_TEST_SIFRE)' : bayi.sifre ?? SIFRE}`);
  console.log(`  ${musteriler.length} müşteri · ${cihazlar.length} makine · ${okuma} sayaç okuması`);
  console.log(`  ${fisSayisi + tonerFisi} servis fişi · ${faturaSayisi} fatura · ${sozNo} sözleşme`);
  console.log(`  ${gozlem} toner verimi SAHADA ÖLÇÜLDÜ (elle girilen: 0)`);
  console.log('');
  return { bayi, tenantId: tenant.id, patron: PATRON, teknisyen: TEKNISYEN, musteri: musteriler.length, cihaz: cihazlar.length };
}

/**
 * KURULAN DEMOYU DOĞRULA.
 *
 * Aşağıdaki özet "her hesapta şu hikâyeler var" diyor. Bunu KONTROL ETMEDEN
 * yazmak, demoyu açan kişiye olmayan bir şeyi vaat etmek olur — ve o kişi
 * boş ekranı gördüğünde ürüne değil, ilk cümleye güvenmeyi bırakır.
 *
 * Her madde, o özelliği gösteren ekranın gerçekten veri bulacağı anlamına
 * gelir; eksik olan varsa özet onu SÖYLÜYOR.
 */
const ARIZA_DEGIL = ['CONSUMABLE', 'PERIODIC_MAINTENANCE', 'INSTALLATION'];

async function dogrula(tenantId) {
  const yilOnce = new Date(BUGUN.getTime() - 365 * 86400000);
  const ayBasiSimdi = new Date(BUGUN.getFullYear(), BUGUN.getMonth(), 1);

  const cihazlar = await p.device.findMany({
    where: { tenantId, isRental: true },
    select: { id: true, installedAt: true },
  });
  const otomatik = await p.counterReading.findMany({
    where: { tenantId, source: 'CIHAZ_EPOSTA' },
    select: { deviceId: true, readingDate: true },
  });
  const sonOtomatik = new Map();
  for (const o of otomatik) {
    const v = sonOtomatik.get(o.deviceId);
    if (!v || o.readingDate > v) sonOtomatik.set(o.deviceId, o.readingDate);
  }
  let calisan = 0, duran = 0, kurulmamis = 0;
  for (const c of cihazlar) {
    const son = sonOtomatik.get(c.id);
    if (!son) kurulmamis++;
    else if ((BUGUN - son) / 86400000 > 45) duran++;
    else calisan++;
  }

  const fisler = await p.serviceTicket.findMany({
    where: { tenantId, deletedAt: null, createdAt: { gte: yilOnce } },
    select: { deviceId: true, faultCategory: true },
  });
  const arizaSayisi = new Map();
  for (const f of fisler) {
    if (!f.faultCategory || ARIZA_DEGIL.includes(f.faultCategory)) continue;
    arizaSayisi.set(f.deviceId, (arizaSayisi.get(f.deviceId) || 0) + 1);
  }
  const yenileme = cihazlar.filter((c) =>
    c.installedAt
    && (BUGUN - c.installedAt) / (86400000 * 30.44) >= 60
    && (arizaSayisi.get(c.id) || 0) >= 3).length;

  const [toner, gecmisKayip, sozlesme, teklif, ilan, epostaKuyruk, eksikVergi, kritikStok] = await Promise.all([
    p.tonerChange.count({ where: { tenantId } }),
    p.counterReading.count({ where: { tenantId, billed: false, readingDate: { lt: ayBasiSimdi } } }),
    p.contract.count({ where: { tenantId } }),
    p.teklif.count({ where: { tenantId } }),
    p.marketListing.count({ where: { sellerTenantId: tenantId } }),
    p.counterEmail.count({ where: { tenantId } }),
    p.customer.count({ where: { tenantId, OR: [{ taxNo: null }, { legalName: null }, { eInvoiceUser: null }] } }),
    p.part.count({ where: { tenantId, stockQty: { lte: 2 } } }),
  ]);
  // Ağ Tarayıcı: panelin "Cihaz durumu" listesi ve "cihaz olarak ekle" kutusu dolu mu.
  const agUyarisi = await p.device.count({ where: { tenantId, cihazUyarilari: { isEmpty: false } } });
  const sonTarama = await p.sayacTaramasi.findFirst({ where: { tenantId }, orderBy: { createdAt: 'desc' }, select: { sonuc: true } });
  const eklenecek = (Array.isArray(sonTarama?.sonuc) ? sonTarama.sonuc : []).filter((s) => s.durum === 'ESLESMEDI' && !s.deviceId).length;

  return [
    ['otomatik sayaç gönderen', calisan],
    ['gönderiyordu-durdu', duran],
    ['hiç göndermedi', kurulmamis],
    ['ölçülmüş toner değişimi', toner],
    ['yenileme adayı', yenileme],
    ['geçmiş dönem faturalanmamış', gecmisKayip],
    ['sözleşme', sozlesme],
    ['teklif', teklif],
    ['pazar ilanı', ilan],
    ['sayaç e-postası', epostaKuyruk],
    ['vergi bilgisi eksik müşteri', eksikVergi],
    ['kritik stok', kritikStok],
    ['ağ tarayıcı uyarısı', agUyarisi],
    ['taramadan eklenecek yazıcı', eklenecek],
  ];
}

async function main() {
  console.log('\n═══ DEMO HESAPLARI KURULUYOR ═══');

  const sonuclar = [];
  for (const bayi of HESAPLAR) {
    // EKİP TEST HESAPLARI KALICI (kurucu kararı 2026-11-26): ekip (ör. muhasebe
    // stajyeri) haftalarca aynı hesapta çalışıp karşılaştırma yapıyor; her gece
    // silinmesi emeğini götürüyordu. Kurulu hesaba dokunulmaz, yalnız şifresi
    // güncel EKIP_TEST_SIFRE'ye çekilir ve girişi açılır. Hesap yoksa ilk kez
    // kurulur. Bir hesabı baştan kurmak için o bayi süper admin'den silinir;
    // sonraki turda yeniden kurulur. Herkese açık demo her gece sıfırlanır.
    if (bayi.ekipTest) {
      const kurulu = await p.tenant.findFirst({ where: { slug: bayi.slug, ekipTest: true, demo: true }, select: { id: true } });
      if (kurulu) {
        const ozet = await sifreOzeti(bayi);
        const g = await p.user.updateMany({
          where: { tenantId: kurulu.id, email: { in: [patronEpostasi(bayi), teknisyenEpostasi(bayi)] } },
          data: { passwordHash: ozet, isActive: true },
        });
        console.log(`\n═══ ${bayi.ad}: kalıcı ekip test hesabı, veri korundu (${g.count} kullanıcının şifresi güncel) ═══`);
        continue;
      }
    }
    sonuclar.push(await kur(bayi));
  }

  // Ekip test hesabı kapatıldıysa (şifre kaldırıldı ya da sayı azaldı) fazla
  // kalanları SİLME: girişlerini kapat. Sorun bildirimleri ve veri durur.
  const acikSluglar = EKIP_TESTLERI.map((b) => b.slug);
  const kapanan = await p.user.updateMany({
    where: { isActive: true, tenant: { ekipTest: true, demo: true, slug: { notIn: acikSluglar } } },
    data: { isActive: false },
  });
  if (kapanan.count) console.log(`\n  ekip test: ${kapanan.count} kullanıcının girişi kapatıldı (hesap açık değil)`);

  // Komşu bayiler ORTAK: beş demo hesabı da aynı pazarı görüyor. Her hesap
  // için ayrı komşu kurmak pazarı beş kopyaya bölerdi.
  await komsulariKur();
  await import('./seed-demo-memnuniyet.mjs').then((m) => m.memnuniyetDemosu(p, sonuclar.map((s) => s.tenantId))).catch((e) => console.error(`  ⚠ memnuniyet demosu kurulamadı: ${e?.message ?? e}`));

  // Baskı merkezi demosu: ayrı hesap türü, bayi tohumunu paylaşmıyor. Kurulamazsa
  // bayi demoları yine ayakta kalır (gece tazelemesi durmasın).
  const matbaa = await import('./seed-demo-matbaa.mjs')
    .then(async (m) => m.matbaaDemosu(p, { sifreOzeti: await bcrypt.hash(SIFRE, DEMO_SIFRE_MALIYETI) }))
    .catch((e) => { console.error(`  ⚠ matbaa demosu kurulamadı: ${e?.message ?? e}`); return null; });

  // Her hesap için iddiayı ÖLÇ. Eksik varsa özet onu söylesin.
  console.log('\n\n═══ DOĞRULAMA ═══\n');
  let eksikToplam = 0;
  for (const s of sonuclar) {
    const satirlar = await dogrula(s.tenantId);
    const eksikler = satirlar.filter(([, n]) => n === 0).map(([ad]) => ad);
    eksikToplam += eksikler.length;
    console.log(`  ${s.bayi.n}. ${s.bayi.ad}`);
    console.log(`     ${satirlar.map(([ad, n]) => `${ad}: ${n}`).join(' · ')}`);
    if (eksikler.length) console.log(`     ⚠ EKSİK: ${eksikler.join(', ')}`);
    console.log('');
  }

  console.log('\n═══ HAZIR — GİRİŞ BİLGİLERİ ═══\n');
  console.log('  Adres: giriş sayfasından /login\n');
  console.log('  #  BAYİ                        YÖNETİCİ            TEKNİSYEN');
  console.log('  ─  ──────────────────────────  ──────────────────  ──────────────────');
  for (const s of sonuclar) {
    console.log(`  ${s.bayi.n}  ${s.bayi.ad.padEnd(26)}  ${s.patron.padEnd(18)}  ${s.teknisyen}`);
  }
  console.log(`\n  ŞİFRE (1–5): ${SIFRE}  ·  herkese açık demo (6): giriş sayfasındaki 'Demoyu dene'`);
  if (EKIP_TESTLERI.length) console.log(`  EKİP TEST (${EKIP_TESTLERI[0].n}–${EKIP_TESTLERI.at(-1).n}): şifre sunucudaki EKIP_TEST_SIFRE`);
  else console.log('  EKİP TEST: kapalı (EKIP_TEST_SIFRE tanımlı değil ya da 10 karakterden kısa)');
  console.log('  1 numaralı hesaba demo@demo.com / tekniker@demo.com da girer.');
  if (matbaa) console.log(`  BASKI MERKEZİ: ${matbaa.eposta} (tezgah: ${matbaa.tezgah}, operatör: ${matbaa.operator}) · şifre 1–5 ile aynı · ${matbaa.is} iş`);
  console.log('');
  if (eksikToplam === 0) {
    console.log(`  ${sonuclar.length} hesabın HEPSİNDE ölçülerek doğrulandı: susan sayaç, ölçülmüş toner`);
    console.log('  verimi, yenileme adayı yaşlı makine, geçmiş dönem kaybı, sözleşme,');
    console.log('  teklif, pazar ilanı, eksik vergi bilgisi, kritik stok. Modüller açık.');
  } else {
    console.log(`  ⚠ ${eksikToplam} maddede veri üretilemedi — yukarıdaki DOĞRULAMA listesine bakın.`);
  }
  console.log('');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => p.$disconnect());
