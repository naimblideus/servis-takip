/**
 * TELEFON AJANI — EKRAN METİNLERİ (TR/EN).
 *
 * Ana sözlükte (tr.ts/en.ts) değil, burada: ajan ekranları kendi başına
 * duruyor (bkz. matbaa-metin.ts). Menü adı ve uç hataları ana sözlükte.
 * İki dil aynı anahtarları taşımak ZORUNDA (`typeof tr`).
 *
 * Müşteriye söylenen/yazılan cümleler burada DEĞİL: onlar lib/telefon-ajani.ts
 * içinde, Türkçe (bayilerin müşterisi Türk).
 */
import type { HazirlikKodu, OneriVerisi } from './telefon-ajani';
import type { KurulumKodu } from './ses-cekirdek/retell-govde';

const tr = {
  baslik: 'Karşılayıcı',
  alt: 'Arıza hattınızı ve WhatsApp’ınızı karşılayan yapay zekâ asistanı. Müşteriyi numarasından tanır; cihazı, arızayı ve aciliyeti sorar, müşteriye kayıt numarası verir. Kaydı siz onaylayıp teknisyen atarsınız; fiş ancak o zaman açılır.',

  kart: {
    baslik: 'Asistanın açtığı arıza kayıtları',
    bos: 'Bekleyen kayıt yok.',
    buAy: 'Bu ay asistan {acilan} kayıt açtı · {onaylanan} tanesi onaylandı',
    bekleyenler: 'Bekleyenler',
    gecmis: 'Geçmiş',
    sayfaya: 'Karşılayıcı →',
  },
  kayit: 'Kayıt {no}',
  konusma: {
    goster: 'Konuşmayı gör',
    gizle: 'Konuşmayı gizle',
    yok: 'Bu görüşmenin metni henüz gelmedi.',
    musteri: 'Müşteri',
    asistan: 'Asistan',
    giden: 'Giden',
    sure: 'Süre: {sn} sn',
    aktarildi: 'Arama yetkiliye aktarıldı.',
  },
  devir: {
    baslik: 'İnsan istendi',
    alt: 'Müşteri bir yetkiliyle görüşmek istedi ya da asistan takıldı. Telefonda arama size aktarılır; WhatsApp’ta buraya düşer.',
    bos: 'Görülmemiş çağrı yok.',
    gordum: 'Gördüm',
    yeniler: 'Yeniler',
    tumu: 'Tümü',
    sebep: {
      fiyat: 'Fiyat sordu',
      sikayet: 'Şikâyet',
      musteri_istedi: 'Yetkiliyle görüşmek istedi',
      anlasilmadi: 'Asistan anlayamadı',
      hata: 'Asistan takıldı',
      diger: 'Diğer',
    } as Record<string, string>,
    sonuc: {
      AKTARILDI: 'Arama size aktarıldı',
      MESAI_DISI: 'Mesai dışıydı, aktarılmadı',
      AKTARMA_YOK: 'Aktarma numarası yok, aktarılmadı',
      BILDIRILDI: 'WhatsApp’tan yazdı',
    } as Record<string, string>,
  },
  kanal: { TELEFON: 'Telefon', WHATSAPP: 'WhatsApp' } as Record<string, string>,
  durum: { BEKLIYOR: 'Bekliyor', ONAYLANDI: 'Onaylandı', REDDEDILDI: 'Reddedildi' } as Record<string, string>,
  mesajdan: 'mesajdan açıldı',
  taninmayan: 'Tanınmayan numara',
  numaraGizli: 'Numara gizli',
  birdenCokMusteri: 'Bu numara birden çok müşteride kayıtlı',
  acil: 'ACİL',
  firma: 'Firma: {ad}',
  arayan: 'Arayan: {ad}',
  soylenen: 'Söylenen cihaz: {metin}',
  cihazBelirsiz: 'Cihaz belirsiz',
  cihazNeden: {
    SERI: 'seri numarasından',
    MODEL: 'modelden',
    TEK_CIHAZ: 'tek cihazı',
    ONERI: 'mesajdan tahmin',
  } as Record<string, string>,
  fiseCevir: 'Fişe çevir',
  reddet: 'Reddet',
  vazgec: 'Vazgeç',
  cihaz: 'Cihaz',
  cihazSecin: 'Cihaz seçin',
  adayYok: 'Bu taslak için seçilebilecek cihaz yok. Önce müşteriyi ve cihazı ekleyin ya da taslağı reddedin.',
  teknisyen: 'Teknisyen',
  atamaYok: 'Atama yok',
  oneri: 'Öneri',
  ariza: 'Arıza',
  kategori: 'Kategori',
  kategoriYok: 'Kategori yok',
  oncelik: 'Öncelik',
  oncelikler: { LOW: 'Düşük', NORMAL: 'Normal', HIGH: 'Yüksek', URGENT: 'Acil' } as Record<string, string>,
  fisiAc: 'Fişi aç',
  acildi: '{no} açıldı.',
  fiseGit: 'Fişe git',
  redSebebi: 'Sebep (isteğe bağlı)',
  reddedildi: 'Taslak reddedildi.',
  hata: 'İşlem yapılamadı.',
  yukleniyor: 'Yükleniyor…',

  gerekce: {
    bolge: 'bu bölgede {n} iş',
    marka: 'bu markada {n} iş',
    kategori: '{n} benzer arıza',
    acik: 'şu an {n} açık işi var',
    gecmisYok: 'geçmiş iş yok; en az yüklü',
  },

  sayac: {
    baslik: 'Sayaç',
    buAy: 'Bu ay',
    toplam: 'Toplam',
    acilan: 'Açılan taslak',
    onaylanan: 'Onaylanan',
    mesajdan: 'mesajdan açılan: {n}',
    reddedilen: 'Reddedilen',
    bekleyen: 'Bekleyen',
  },

  ayar: {
    baslik: 'Ajan ayarları',
    acik: 'Ajan açık',
    kapali: 'Ajan kapalı',
    ac: 'Ajanı aç',
    kapat: 'Ajanı kapat',
    acikAciklama: 'Ajan aramaları ve WhatsApp’ı karşılıyor, taslakları buraya bırakıyor.',
    kapaliAciklama: 'Kapatınca ajan susar; hat açık kalır, arayan size aktarılır. WhatsApp eskisi gibi çalışır.',
    asistanAdi: 'Asistanın adı',
    aktarma: 'Aktarma numarası',
    aktarmaIpucu: 'Ajan, gerektiğinde arayanı bu numaraya bağlar. Yapay zekâ hattına yönlendirdiğiniz numara olmasın (döngü olur); cep telefonu önerilir.',
    kaydet: 'Kaydet',
    kaydedildi: 'Kaydedildi.',
    senkronHata: 'Değişiklik kaydedildi ama telefon ajanına gönderilemedi. Birazdan yeniden deneyin.',
    yenidenGonder: 'Yeniden gönder',
    hat: 'Telefon hattı',
    hatYok: 'Hat henüz kurulmadı. Hattı Nextus ekibi kurar.',
    hatVar: 'Ajanın hattı: {no}',
    yalnizYonetici: 'Ajanı yalnız yönetici açıp kapatabilir.',
    platformKapali: 'Asistan şu an platform genelinde geçici olarak kapalı. Hat açık: aramalar size aktarılıyor, WhatsApp mesajları gelen kutusuna düşüyor.',
  },

  hazirlik: {
    baslik: 'Hazırlık',
    tamam: 'Tamam',
    eksik: 'Eksik',
    sesHazir: 'Telefon kanalı hazır.',
    sesEksik: 'Telefon kanalı için eksikler var; WhatsApp kanalı yine çalışır.',
    kod: {
      ANAHTAR: 'Retell anahtarı (sunucu ayarı)',
      SES: 'Ses seçimi (sunucu ayarı)',
      SIR: 'Araç sırrı (sunucu ayarı)',
      ADRES: 'Dışarıdan erişilen https adres (sunucu ayarı)',
      AKTARMA: 'Aktarma numarası',
      HAT: 'Telefon hattı',
      KURULU: 'Ajan kuruldu',
      WHATSAPP: 'WhatsApp bağlı',
    } as Record<HazirlikKodu, string>,
  },

  kurulum: {
    ANAHTAR_YOK: 'Retell anahtarı (RETELL_API_KEY) sunucuda tanımlı değil.',
    ARAC_ADRESI_YOK: 'Dışarıdan erişilen https adres yok: VOICE_TOOL_BASE_URL tanımlanmalı.',
    SIR_YOK: 'Araç sırrı (VOICE_TOOL_SECRET) tanımlı değil ya da 16 karakterden kısa.',
    AKTARMA_YOK: 'Geçerli bir aktarma numarası yok (ya da ajan hattıyla aynı). Bot kapalıyken hat ancak aktarmayla açık kalır.',
    SES_KIMLIGI_YOK: 'Ses seçimi (RETELL_VOICE_ID) sunucuda tanımlı değil.',
    HAT_YOK: 'Hat numarası girilmedi.',
    KIRACI_YOK: 'Bayi bulunamadı.',
    RETELL_HATASI: 'Retell isteği başarısız oldu.',
  } as Record<KurulumKodu, string>,
  uyari: {
    ESKI_HAT_COZULEMEDI: 'Eski hattın bağı çözülemedi; Retell panelinden kontrol edin.',
  } as Record<string, string>,

  superAdmin: {
    baslik: 'Telefon ajanı',
    alt: 'Hattı ve ajanı platform ekibi kurar. Bayi yalnız aç/kapa, asistan adı ve aktarma numarasını değiştirir.',
    hatNumarasi: 'Hat numarası (Retell’deki numara)',
    aktarma: 'Aktarma numarası',
    kaydet: 'Kaydet',
    kur: 'Kaydet ve ajanı kur / güncelle',
    kuruluyor: 'Kuruluyor…',
    kuruldu: 'Kuruldu.',
    sonGonderim: 'Son gönderim: {zaman}',
    sonHata: 'Son hata: {kod}',
    ajanDurumu: 'Bayide ajan: {durum}',
    sayac: 'Taslak: {acilan} · onaylanan: {onaylanan}',
    hatBaskaBayide: 'Bu hat başka bir bayiye tanımlı.',
    gecersizNumara: 'Numara geçersiz.',
    modul: 'Karşılayıcı modülü: {durum}',
    modulAcik: 'pakette',
    modulKapali: 'pakette değil (Abonelik sekmesindeki modül listesinden açılır)',
    fiyat: 'Aylık ücret: {tutar}',
    fiyatYok: 'belirlenmedi',
  },

  /** Fiş aşama geçmişine YAZILAN not — bayinin dilinde. */
  asamaNotu: 'Karşılayıcının arıza kaydından açıldı',
  /** Fişin notu: kanal ve arayan. */
  fisNotu: 'Karşılayıcı · {kanal} · {numara}',
};

export type AjanMetni = typeof tr;

const en: AjanMetni = {
  baslik: 'Receptionist',
  alt: 'An AI assistant that answers your fault line and WhatsApp. It recognises the customer by phone number, asks for the device, the fault and the urgency, and gives the customer a record number. You approve the record and assign a technician; only then is a ticket opened.',

  kart: {
    baslik: 'Fault records opened by the assistant',
    bos: 'No records waiting.',
    buAy: 'This month the assistant opened {acilan} records · {onaylanan} approved',
    bekleyenler: 'Waiting',
    gecmis: 'History',
    sayfaya: 'Receptionist →',
  },
  kayit: 'Record {no}',
  konusma: {
    goster: 'Show conversation',
    gizle: 'Hide conversation',
    yok: 'The transcript of this call has not arrived yet.',
    musteri: 'Customer',
    asistan: 'Assistant',
    giden: 'Sent',
    sure: 'Duration: {sn} s',
    aktarildi: 'The call was put through to a person.',
  },
  devir: {
    baslik: 'A person was asked for',
    alt: 'The customer asked to speak to a person, or the assistant got stuck. On the phone the call is put through to you; on WhatsApp it lands here.',
    bos: 'No unseen requests.',
    gordum: 'Seen',
    yeniler: 'New',
    tumu: 'All',
    sebep: {
      fiyat: 'Asked about price',
      sikayet: 'Complaint',
      musteri_istedi: 'Asked for a person',
      anlasilmadi: 'The assistant could not understand',
      hata: 'The assistant got stuck',
      diger: 'Other',
    },
    sonuc: {
      AKTARILDI: 'Call put through to you',
      MESAI_DISI: 'Outside working hours, not put through',
      AKTARMA_YOK: 'No transfer number, not put through',
      BILDIRILDI: 'Wrote on WhatsApp',
    },
  },
  kanal: { TELEFON: 'Phone', WHATSAPP: 'WhatsApp' },
  durum: { BEKLIYOR: 'Waiting', ONAYLANDI: 'Approved', REDDEDILDI: 'Rejected' },
  mesajdan: 'opened from the message',
  taninmayan: 'Unknown number',
  numaraGizli: 'Hidden number',
  birdenCokMusteri: 'This number belongs to more than one customer',
  acil: 'URGENT',
  firma: 'Company: {ad}',
  arayan: 'Caller: {ad}',
  soylenen: 'Device mentioned: {metin}',
  cihazBelirsiz: 'Device unclear',
  cihazNeden: {
    SERI: 'from serial number',
    MODEL: 'from model',
    TEK_CIHAZ: 'only device',
    ONERI: 'guessed from message',
  },
  fiseCevir: 'Turn into ticket',
  reddet: 'Reject',
  vazgec: 'Cancel',
  cihaz: 'Device',
  cihazSecin: 'Choose a device',
  adayYok: 'There is no device to choose for this draft. Add the customer and the device first, or reject the draft.',
  teknisyen: 'Technician',
  atamaYok: 'Unassigned',
  oneri: 'Suggested',
  ariza: 'Fault',
  kategori: 'Category',
  kategoriYok: 'No category',
  oncelik: 'Priority',
  oncelikler: { LOW: 'Low', NORMAL: 'Normal', HIGH: 'High', URGENT: 'Urgent' },
  fisiAc: 'Open ticket',
  acildi: '{no} opened.',
  fiseGit: 'Go to ticket',
  redSebebi: 'Reason (optional)',
  reddedildi: 'Draft rejected.',
  hata: 'Could not complete the action.',
  yukleniyor: 'Loading…',

  gerekce: {
    bolge: '{n} jobs in this area',
    marka: '{n} jobs on this brand',
    kategori: '{n} similar faults',
    acik: '{n} open jobs right now',
    gecmisYok: 'no past jobs; least busy',
  },

  sayac: {
    baslik: 'Counter',
    buAy: 'This month',
    toplam: 'All time',
    acilan: 'Drafts opened',
    onaylanan: 'Approved',
    mesajdan: 'opened from message: {n}',
    reddedilen: 'Rejected',
    bekleyen: 'Waiting',
  },

  ayar: {
    baslik: 'Agent settings',
    acik: 'Agent on',
    kapali: 'Agent off',
    ac: 'Turn agent on',
    kapat: 'Turn agent off',
    acikAciklama: 'The agent answers calls and WhatsApp and leaves the drafts here.',
    kapaliAciklama: 'When off, the agent stays silent; the line stays open and callers are put through to you. WhatsApp works as before.',
    asistanAdi: 'Assistant name',
    aktarma: 'Transfer number',
    aktarmaIpucu: 'The agent puts callers through to this number when needed. Do not use the number you forward to the AI line (it would loop); a mobile is recommended.',
    kaydet: 'Save',
    kaydedildi: 'Saved.',
    senkronHata: 'The change was saved but could not be sent to the phone agent. Try again shortly.',
    yenidenGonder: 'Send again',
    hat: 'Phone line',
    hatYok: 'The line is not set up yet. The Nextus team sets it up.',
    hatVar: 'Agent line: {no}',
    yalnizYonetici: 'Only an admin can turn the agent on or off.',
    platformKapali: 'The assistant is temporarily off across the platform. The line stays open: calls are put through to you and WhatsApp messages land in the inbox.',
  },

  hazirlik: {
    baslik: 'Readiness',
    tamam: 'Done',
    eksik: 'Missing',
    sesHazir: 'The phone channel is ready.',
    sesEksik: 'The phone channel is missing something; the WhatsApp channel still works.',
    kod: {
      ANAHTAR: 'Retell key (server setting)',
      SES: 'Voice choice (server setting)',
      SIR: 'Tool secret (server setting)',
      ADRES: 'Public https address (server setting)',
      AKTARMA: 'Transfer number',
      HAT: 'Phone line',
      KURULU: 'Agent set up',
      WHATSAPP: 'WhatsApp connected',
    },
  },

  kurulum: {
    ANAHTAR_YOK: 'The Retell key (RETELL_API_KEY) is not set on the server.',
    ARAC_ADRESI_YOK: 'No public https address: set VOICE_TOOL_BASE_URL.',
    SIR_YOK: 'The tool secret (VOICE_TOOL_SECRET) is not set or is shorter than 16 characters.',
    AKTARMA_YOK: 'No valid transfer number (or it equals the agent line). With the bot off, the line stays open only through the transfer.',
    SES_KIMLIGI_YOK: 'The voice choice (RETELL_VOICE_ID) is not set on the server.',
    HAT_YOK: 'No line number entered.',
    KIRACI_YOK: 'Dealer not found.',
    RETELL_HATASI: 'The Retell request failed.',
  },
  uyari: {
    ESKI_HAT_COZULEMEDI: 'The old line could not be released; check it in the Retell dashboard.',
  },

  superAdmin: {
    baslik: 'Phone agent',
    alt: 'The platform team sets up the line and the agent. The dealer only changes on/off, the assistant name and the transfer number.',
    hatNumarasi: 'Line number (the number in Retell)',
    aktarma: 'Transfer number',
    kaydet: 'Save',
    kur: 'Save and set up / update the agent',
    kuruluyor: 'Setting up…',
    kuruldu: 'Set up.',
    sonGonderim: 'Last sent: {zaman}',
    sonHata: 'Last error: {kod}',
    ajanDurumu: 'Agent at dealer: {durum}',
    sayac: 'Drafts: {acilan} · approved: {onaylanan}',
    hatBaskaBayide: 'This line is assigned to another dealer.',
    gecersizNumara: 'Invalid number.',
    modul: 'Receptionist module: {durum}',
    modulAcik: 'in the plan',
    modulKapali: 'not in the plan (turn it on in the module list on the Subscription tab)',
    fiyat: 'Monthly price: {tutar}',
    fiyatYok: 'not set',
  },

  asamaNotu: 'Opened from the Receptionist’s fault record',
  fisNotu: 'Receptionist · {kanal} · {numara}',
};

export function ajanMetni(dil: string | null | undefined): AjanMetni {
  return dil === 'en' ? en : tr;
}

/** {ad} gibi yer tutucuları doldurur. */
export function doldurMetin(kalip: string, degerler: Record<string, string | number>): string {
  return kalip.replace(/\{(\w+)\}/g, (_, k: string) => (k in degerler ? String(degerler[k]) : `{${k}}`));
}

/** Teknisyen önerisinin gerekçesi, okuyanın dilinde: "bu bölgede 7 iş · şu an 2 açık işi var". */
export function gerekceMetni(v: OneriVerisi | null | undefined, m: AjanMetni): string {
  if (!v) return '';
  if (v.gecmisYok) return `${m.gerekce.gecmisYok} · ${doldurMetin(m.gerekce.acik, { n: v.acikIs })}`;
  const parca: string[] = [];
  if (v.bolgeIs > 0) parca.push(doldurMetin(m.gerekce.bolge, { n: v.bolgeIs }));
  if (v.markaIs > 0) parca.push(doldurMetin(m.gerekce.marka, { n: v.markaIs }));
  if (v.kategoriIs > 0) parca.push(doldurMetin(m.gerekce.kategori, { n: v.kategoriIs }));
  parca.push(doldurMetin(m.gerekce.acik, { n: v.acikIs }));
  return parca.join(' · ');
}

/** Ekranda numara: 5321234567 → 0532 123 45 67 (TR); diğerleri olduğu gibi. */
export function numaraGoster(son10: string | null | undefined): string {
  const s = (son10 ?? '').replace(/[^0-9]/g, '');
  if (s.length !== 10) return s;
  return `0${s.slice(0, 3)} ${s.slice(3, 6)} ${s.slice(6, 8)} ${s.slice(8)}`;
}

export { tr as ajanMetniTr, en as ajanMetniEn };
