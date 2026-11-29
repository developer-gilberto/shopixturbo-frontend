import { getTokenFromCookie, verifyAuthToken } from '@/lib/session';
import { getSubscriptionSnapshot } from '@/lib/subscription-data';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  const token = await getTokenFromCookie();
  const user = await verifyAuthToken(token);

  if (!token || !user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return Response.json(await getSubscriptionSnapshot(), {
    headers: { 'Cache-Control': 'no-store' },
  });
}
