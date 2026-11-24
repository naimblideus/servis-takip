import { NextRequest, NextResponse } from 'next/server';
import { requireTenantUser, authErrorResponse } from '@/lib/api-auth';
import { ucHatasi } from '@/lib/uc-hata';
import { devirGoruldu } from '@/lib/telefon-ajani-veri';

/**
 * POST /api/telefon-ajani/devirler/[id] — { islem: 'goruldu' }: bayi insan
 * çağrısını gördü (rozet düşer, kayıt silinmez). Kayıt yalnız bu bayininse.
 */
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user, tenantId } = await requireTenantUser();
    const { id } = await params;
    const g = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    if (g.islem !== 'goruldu') return ucHatasi('GECERSIZ_ISTEK', 400);
    if (!(await devirGoruldu(tenantId, id, user))) return ucHatasi('BULUNAMADI', 404);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return authErrorResponse(e);
  }
}
