# Karşılayıcı — telefon + WhatsApp asistanı (ücretli ek modül)

Dal: `karsilayici` · 24 Kasım 2026 · Push ve yayın YAPILMADI.

> **Gerçek Meta ve gerçek Retell ile DENENMEDİ.** Bütün testler sahte Meta (imzalı
> webhook + sahte Graph sunucusu) ve sahte Retell (imzalı araç ve olay istekleri) ile
> yapıldı. Aşağıdaki "İlk gerçek deneme" yapılmadan hiçbir bayiye açılmamalı.

## Ne yapar

Bayinin müşterisi arar ya da WhatsApp'tan yazar. Asistan:

1. müşteriyi numarasının son 10 hanesinden tanır,
2. hangi cihaz olduğunu (seri no ya da model), arızayı ve işin durup durmadığını sorar,
3. Servis'te bir **arıza kaydı** açar ve müşteriye **kayıt numarasını** söyler (`AK-12`),
4. müşteri insan isterse ya da asistan takılırsa bayiyi çağırır; bu çağrı kayda geçer.

Kaydı **bayi onaylar**: cihazı seçer, teknisyeni atar, "Fişi aç" der. Servis fişi
(`SF-…`) ancak o zaman açılır. WhatsApp'tan gelen kayıtta müşteriye
"AK-12 için SF-345 açıldı" diye yazılır.

Konuşma ve kayıt Servis'in verisidir: WhatsApp yazışması `WhatsAppMessage`'ta,
telefon görüşmesinin yazıya dökülmüş metni `AjanGorusmesi`'nde, insan çağrıları
`AjanDevri`'de durur. Ses kaydı **tutulmaz** (Retell'de 30 gün kalır, sonra silinir).

Bu iş, `main`'de zaten olan "telefon ajanı"nın (devir notu: `TELEFON-AJANI-DEVIR.md`)
üstüne kuruldu. Sesli katman Klinik'ten taşınmadı, çünkü Servis'teki
`lib/ses-cekirdek/` Klinik'teki katmanın daha gelişmiş, alan bilmeyen hâli
(Klinik'teki Retell düzeltmeleri burada zaten var). Klinik'ten alınan fikir
**platform geneli acil kapatma** oldu (aşağıda).

## Açma ve kapama — üç kapı

| Kapı | Kim | Nerede | Kapalıyken |
|---|---|---|---|
| Ücretli modül `KARSILAYICI` | Platform ekibi | Süper Admin → Bayi → Abonelik → modül listesi | Hiçbir şey değişmez: WhatsApp'ta eski otomatik cevap, telefonda yalnız aktarma, ekran kilitli, görüşme metni saklanmaz |
| Bayinin düğmesi | Bayi yöneticisi | Karşılayıcı ekranı → "Ajanı aç" | Modül yoksa düğme açılmaz (403) |
| Acil kapatma | Platform ekibi | Coolify env `KARSILAYICI_KAPALI=1` + yeniden başlat | Bütün bayilerde bot susar, hat açık kalır |

Modül **hiçbir ücretli paketin varsayılanında yok**; süper admin bayi bazında açar.
Kod tabanının "denemede ve demoda her şey görünsün" kuralı gereği **deneme
hesabında ve demoda görünür**. Denemede WhatsApp yolu bayi düğmeyi açarsa çalışır
(kural tabanlı, 24 saat penceresinde ücretsiz); telefon için hat ve Retell kurulumu
platform ekibinde olduğundan denemede kendiliğinden çalışmaz. İstemezsen
`PLAN_MODULES.trial` listesinden çıkarmak tek satır.

**Fiyat:** `src/lib/plan-pricing.ts` → `EK_MODUL_FIYAT.KARSILAYICI.aylik = null`.
Tutar uydurulmadı. Sen söyleyince buraya yazılacak; abonelik faturasına bağlamak
ayrı bir iş (şimdi hiçbir faturaya yansımıyor). Süper admin kartında "Aylık ücret:
belirlenmedi" yazar.

## Bilerek böyle

- **Kayıt numarası fiş numarası değil.** Otomatik fiş yok kuralı korunuyor: asistan
  kayıt açar, fişi bayi açar. Müşteri yine de bir numara alır ve onunla sorabilir.
- **Tanınmayan numaraya WhatsApp'tan cevap yok.** Telefonda tanınmayan arayanın
  kaydı alınır ("Tanınmayan numara" etiketiyle), müşteri bilgisi söylenmez.
- **"Böyle bir kayıt yok" denmez.** Başkasının ya da olmayan kaydı soran, kendi
  kaydını soranla aynı nötr cevabı alır.
- **Tek seferde tek soru.** WhatsApp'ta önce cihaz (iki ve daha çok cihazı varsa),
  sonra "İşiniz tamamen durdu mu? EVET ya da HAYIR". Mesajda "acil / iş durdu"
  yazıyorsa sorulmaz. Müşteri soruyu atlarsa soru düşer, mesaj normal işlenir.
- **Fiş açıldı mesajı yalnız WhatsApp kaydında** ve müşterinin son mesajından
  sonraki 24 saat içinde gider (Meta şablonsuz mesaja bu pencerede izin veriyor,
  ücretsiz). Telefon kaydında mesaj gitmez; onaylı bir şablon gerekir.
- **Görüşme metni modül varken saklanır.** Retell'in `call_ended` olayından; ajan
  kimliği tanınmıyorsa (aynı Retell hesabındaki başka ürün) saklanmaz.

## Senin yapacakların

### 1. Meta (WhatsApp) — vergi levhası geldiği için artık yapılabilir

1. business.facebook.com → İşletme Ayarları → **İşletme doğrulaması** (vergi levhası ile).
2. developers.facebook.com → Uygulama oluştur (tür: İşletme) → **WhatsApp** ürününü ekle.
3. WhatsApp → API Kurulumu → platformun numarasını ekle ve doğrula. Bu numaranın
   **Phone number ID** değeri `WHATSAPP_PHONE_ID` olur.
4. İşletme Ayarları → Sistem Kullanıcıları → yönetici sistem kullanıcısı → uygulamaya
   ata → **kalıcı jeton** üret (izinler: `whatsapp_business_messaging`,
   `whatsapp_business_management`). Bu `WHATSAPP_TOKEN` olur.
5. Uygulama → Ayarlar → Temel → **Uygulama sırrı** → `WHATSAPP_APP_SECRET`.
6. Rastgele bir doğrulama sözcüğü seç → `WHATSAPP_VERIFY_TOKEN`.
7. WhatsApp → Yapılandırma → Webhook: adres `https://<alan adı>/api/whatsapp/webhook`,
   doğrulama sözcüğü 6. adımdaki; **messages** alanına abone ol.
8. Uygulamayı **Canlı** moda al.

Karşılayıcının kendi mesajları şablon gerektirmez (müşteri yazdıktan sonraki 24 saat).

### 2. Retell (telefon)

1. Retell hesabı → API anahtarı → `RETELL_API_KEY`.
2. Türkçe, lisanslı bir ses seç → ses kimliği `RETELL_VOICE_ID`.
3. Türkiye numarası: 0850 ya da sabit hat, abonelik **bayinin adına**; SIP üzerinden
   Retell'e içe aktar (Phone Numbers → Import).
4. Coolify'a ortam değişkenlerini gir (aşağıdaki tablo), yeniden başlat.
5. Süper Admin → test bayisi → Abonelik → **Karşılayıcı** modülünü aç.
6. Süper Admin → test bayisi → Özet → "Telefon ajanı" kartı → hat numarası + aktarma
   numarası (cep telefonu; yapay zekâ hattına yönlenen numara olmasın) →
   **"Kaydet ve ajanı kur"**.
7. Retell panelinde bak: iki ajan ("… servis hattı", "… aktarma"), numara aktarma
   ajanına bağlı, gelen arama adresi `…/api/voice/webhook`.

### 3. Ortam değişkenleri (Coolify)

| Değişken | Ne | Yoksa |
|---|---|---|
| `WHATSAPP_APP_SECRET` | Meta uygulama sırrı (webhook imzası) | Webhook hiçbir mesajı kabul etmez (403) |
| `WHATSAPP_VERIFY_TOKEN` | Webhook kaydındaki doğrulama sözcüğü | Meta webhook'u kaydedemez |
| `WHATSAPP_TOKEN` | Sistem kullanıcısının kalıcı jetonu | Müşteriye cevap gitmez (kayıt yine açılır) |
| `WHATSAPP_PHONE_ID` | Platform numarasının Phone number ID'si | Paylaşımlı numaraya gelen mesaj bayiye bağlanmaz |
| `RETELL_API_KEY` | Retell anahtarı; araç ve olay imzaları da bununla doğrulanır | Telefon uçları kapalı (401), arama aktarmaya düşer |
| `RETELL_VOICE_ID` | Türkçe ses | Ajan kurulamaz |
| `VOICE_TOOL_SECRET` | En az 16 karakter rastgele (`openssl rand -hex 24`) | Araç ucu kapalı |
| `VOICE_TOOL_BASE_URL` | Dışarıdan erişilen https adres, ör. `https://nextusservis.com` | Ajan kurulamaz |
| `KARSILAYICI_KAPALI` | Acil kapatma: `1` | Boş = normal çalışma |

Hepsi fail-closed: eksik olan kanal kapalı kalır, hat açık kalır.

### 4. Yayın

Bu dal push edilmedi. `servis-takip`'te push = Coolify dağıtımı. Göç
(`20261124100000_karsilayici`) yalnız ekler ve açılışta kendiliğinden uygulanır.

### 5. Fiyatı söyle

`EK_MODUL_FIYAT.KARSILAYICI.aylik` boş duruyor.

## İlk gerçek deneme (yapılmadan bayiye açılmaz)

1. Test bayisinde modülü aç, ajanı kur, **ajanı kapalı tut**, numarayı ara → "Sizi
   hemen yetkilimize bağlıyorum" ve aktarma.
2. Ajanı aç, kayıtlı bir müşterinin numarasından ara: yapay zekâ beyanı, cihaz, arıza,
   "işiniz durdu mu", **kayıt numarası**. Kayıt Karşılayıcı ekranında görünmeli; görüşme
   bitince "Konuşmayı gör" metni göstermeli.
3. "Bir yetkiliyle görüşmek istiyorum" de → arama aktarma numarasına geçmeli; "İnsan
   istendi" listesine düşmeli.
4. Aynı müşterinin WhatsApp'ından arıza yaz → kayıt numarası, cihaz/aciliyet sorusu.
5. Kaydı ekrandan onayla → müşteriye WhatsApp'tan "AK-… için SF-… açıldı".

Özellikle bakılacaklar: araç çağrılarında `X-Retell-Signature` gerçekten geliyor mu;
Türkiye SIP hattında `from_number` arayanın numarası mı; `call_ended` olayında
`transcript` dolu mu; Türkçe telaffuz; araç cevabı 8 saniyeyi geçiyor mu.

## Testler

| Test | Ne | Gerekli |
|---|---|---|
| `node scripts/test-telefon-ajani.mjs` | Saf kurallar, imza, çekirdek, kaynak bekçisi (193) | Hiçbir şey |
| `node scripts/test-telefon-ajani-eszamanli.mjs` | Veritabanında: eşzamanlılık, kayıt numarası, modül kapısı, acil kapatma (49) | Yerel veritabanı |
| `node scripts/test-karsilayici-uctan-uca.mjs` | Gerçek HTTP: sahte Meta + sahte Retell; WhatsApp'tan ve telefondan kayıt, bayi onayı, modül kapalıyken etkisizlik, bayiler arası sızıntı | `npm run build` + yerel veritabanı |

## Kalanlar

- Fiyatı yazmak ve abonelik faturasına bağlamak.
- Telefon kaydında fiş açılınca müşteriye haber (onaylı WhatsApp şablonu ya da SMS).
- Görüşme metinleri ve reddedilen kayıtlar için saklama süresi (KVKK). Bayi
  sözleşmesine "müşterilerinizin konuşma metinleri sunucuda saklanır" maddesi.
- Süper admin genel panelinde bütün bayilerin kayıt sayaçları.
