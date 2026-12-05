import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getBaseUrl } from '@egp/api-client';
import { ADMIN_COOKIE_NAME, getSessionPayload, createSessionToken } from '@/lib/auth-crypto';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || !/^\d+$/.test(id)) {
    return NextResponse.json({ message: 'Invalid invoice ID' }, { status: 400 });
  }

  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const session = await getSessionPayload(sessionToken);

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  if (session.role !== 'SuperAdmin') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const bearerToken = sessionToken || (await createSessionToken(session.user, session.role));
  const download = request.nextUrl.searchParams.get('download') === 'true';
  const showItems = request.nextUrl.searchParams.get('showItems') !== 'false';
  const backendUrl = `${getBaseUrl()}/invoices/${id}/pdf?download=${download}&showItems=${showItems}`;

  const backendRes = await fetch(backendUrl, {
    headers: {
      Authorization: `Bearer ${bearerToken}`,
      'X-User-Role': session.role,
      'X-User-Name': session.user,
    },
    cache: 'no-store',
  });

  if (!backendRes.ok) {
    const errText = await backendRes.text();
    return new NextResponse(errText || 'Failed to generate invoice PDF', {
      status: backendRes.status,
    });
  }

  const pdfBuffer = await backendRes.arrayBuffer();
  const contentDisposition =
    backendRes.headers.get('content-disposition') ||
    `${download ? 'attachment' : 'inline'}; filename="Invoice-${id}.pdf"`;

  return new NextResponse(pdfBuffer, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': contentDisposition,
      'Cache-Control': 'no-store',
    },
  });
}

