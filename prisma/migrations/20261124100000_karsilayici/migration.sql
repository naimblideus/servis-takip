-- KARŞILAYICI (telefon + WhatsApp asistanı, ücretli ek modül).
-- Yalnız EKLER: iki yeni tablo, iki yeni sütun, bir benzersizlik kuralı.
-- Veri yazmaz (modül açma süper admin ekranından yapılır).
-- İdempotent: her açılışta baştan koşar (apply-migrations.js).

-- Müşteriye söylenen kayıt numarası (AK-12): bayi başına sıra + taslaktaki numara.
ALTER TABLE "TelefonAjani" ADD COLUMN IF NOT EXISTS "sonKayitNo" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "AjanTaslagi" ADD COLUMN IF NOT EXISTS "kayitNo" INTEGER;
CREATE UNIQUE INDEX IF NOT EXISTS "AjanTaslagi_tenantId_kayitNo_key" ON "AjanTaslagi"("tenantId", "kayitNo");

-- İnsan istendi / asistan takıldı: bayiyi çağırma kaydı.
CREATE TABLE IF NOT EXISTS "AjanDevri" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "kanal" TEXT NOT NULL,
    "kaynakKimlik" TEXT NOT NULL,
    "arayanSon10" TEXT NOT NULL,
    "customerId" TEXT,
    "taslakId" TEXT,
    "sebep" TEXT NOT NULL,
    "not" TEXT,
    "sonuc" TEXT NOT NULL,
    "gorulduAt" TIMESTAMP(3),
    "gorenId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AjanDevri_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AjanDevri_tenantId_kanal_kaynakKimlik_key" ON "AjanDevri"("tenantId", "kanal", "kaynakKimlik");
CREATE INDEX IF NOT EXISTS "AjanDevri_tenantId_gorulduAt_createdAt_idx" ON "AjanDevri"("tenantId", "gorulduAt", "createdAt");
DO $$ BEGIN
  ALTER TABLE "AjanDevri" ADD CONSTRAINT "AjanDevri_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Telefon görüşmesinin yazıya dökülmüş metni (ses kaydı tutulmaz).
CREATE TABLE IF NOT EXISTS "AjanGorusmesi" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "callId" TEXT NOT NULL,
    "ajanTuru" TEXT NOT NULL,
    "arayanSon10" TEXT NOT NULL,
    "customerId" TEXT,
    "baslangic" TIMESTAMP(3),
    "bitis" TIMESTAMP(3),
    "sureSn" INTEGER,
    "bitisSebebi" TEXT,
    "aktarildi" BOOLEAN NOT NULL DEFAULT false,
    "metin" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AjanGorusmesi_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AjanGorusmesi_tenantId_callId_key" ON "AjanGorusmesi"("tenantId", "callId");
CREATE INDEX IF NOT EXISTS "AjanGorusmesi_tenantId_createdAt_idx" ON "AjanGorusmesi"("tenantId", "createdAt");
DO $$ BEGIN
  ALTER TABLE "AjanGorusmesi" ADD CONSTRAINT "AjanGorusmesi_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
