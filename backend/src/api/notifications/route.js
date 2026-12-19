import {privateJson, readJsonBody} from '../../lib/http-response.js';
import {getServerSession} from '../../lib/auth-context.js';
import {authOptions} from '../../lib/auth.js';
import {database} from '../../lib/mongodb.js';
import {loadNotificationFeed, resolveNotificationUser} from '../../lib/notifications.js';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.role) return privateJson({error: 'Sign in to an active workspace first'}, {status: 401});
  try {
    const db = await database();
    const user = await resolveNotificationUser(db, session.user);
    if (!user) return privateJson({error: 'Workspace access revoked'}, {status: 403});
    return privateJson(await loadNotificationFeed(db, user), {headers: {'Cache-Control': 'private, no-store'}});
  } catch {return privateJson({error: 'Notifications are unavailable'}, {status: 503});}
}
