import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getBaseUrl } from '@egp/api-client';
import { ACCESS_COOKIE_NAME } from '@/lib/auth-crypto';
import { getAuthMe, hasPermission } from '@/lib/auth-guard';
import { getForwardedClientHeaders } from '@/lib/api';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || !/^\d+$/.test(id)) {
    return NextResponse.json({ message: 'Invalid invoice ID' }, { status: 400 });
  }

  const me = await getAuthMe();
  if (!me) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (!hasPermission(me, 'action.invoices.pdf')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const cookieStore = await cookies();
  const bearerToken = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  const forwarded = await getForwardedClientHeaders();
  const download = request.nextUrl.searchParams.get('download') === 'true';
  const showItems = request.nextUrl.searchParams.get('showItems') !== 'false';
  const backendUrl = `${getBaseUrl()}/invoices/${id}/pdf?download=${download}&showItems=${showItems}`;

  const backendRes = await fetch(backendUrl, {
    headers: {
      ...forwarded,
      ...(bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {}),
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
