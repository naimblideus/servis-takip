import { NextRequest, NextResponse } from 'next/server';
import { requireTenantUser, authErrorResponse } from '@/lib/api-auth';
import { devirListesi } from '@/lib/telefon-ajani-veri';

/**
 * GET /api/telefon-ajani/devirler?secim=YENI|HEPSI — KARŞILAYICI: müşterinin
 * insan istediği ya da asistanın takıldığı anların kaydı. Telefonda arama
 * yetkiliye aktarılmıştır (ya da mesai dışı / aktarma numarası yok diye
 * aktarılamamıştır); WhatsApp'ta bayiye işaret düşmüştür. Görülmemişler
 * menü rozetinde sayılır.
 */
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { tenantId } = await requireTenantUser();
    const secim = new URL(req.url).searchParams.get('secim') === 'HEPSI' ? 'HEPSI' : 'YENI';
    return NextResponse.json({ devirler: await devirListesi(tenantId, secim) });
  } catch (e) {
    return authErrorResponse(e);
  }
}
