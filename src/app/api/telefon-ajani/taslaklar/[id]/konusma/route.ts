import { NextRequest, NextResponse } from 'next/server';
import { requireTenantUser, authErrorResponse } from '@/lib/api-auth';
import { ucHatasi } from '@/lib/uc-hata';
import { taslakKonusmasi } from '@/lib/telefon-ajani-veri';

/**
 * GET /api/telefon-ajani/taslaklar/[id]/konusma — kaydın konuşması:
 * telefonda görüşmenin yazıya dökülmüş metni, WhatsApp'ta yazışma.
 * Konuşma Servis'in verisidir; yalnız bu bayinin kaydı için döner.
 */
export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { tenantId } = await requireTenantUser();
    const { id } = await params;
    const k = await taslakKonusmasi(tenantId, id);
    if (!k) return ucHatasi('BULUNAMADI', 404);
    return NextResponse.json(k);
  } catch (e) {
    return authErrorResponse(e);
  }
}
