import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { AUTH_COOKIE, SHOP_ID_COOKIE } from '@/lib/session';

export async function GET(request: Request) {
  const cookieStore = await cookies();

  cookieStore.delete(AUTH_COOKIE);
  cookieStore.delete(SHOP_ID_COOKIE);

  return NextResponse.redirect(new URL('/', request.url));
}
