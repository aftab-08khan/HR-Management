import {getServerSession} from '../../lib/auth-context.js';
import {authOptions, resolveMembership} from '../../lib/auth.js';
import {database} from '../../lib/mongodb.js';
import {validIdentity} from '../../lib/access.js';
import {readOwnProfile, RecordDetailError} from '../../lib/record-details.js';

const respond = (body, status = 200) => Response.json(body, {status, headers: {'Cache-Control': 'private, no-store'}});
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!validIdentity(session?.user)) return respond({error: 'Sign in to an active workspace first'}, 401);
    const membership = await resolveMembership(session.user.email, session.user.workspaceId);
    if (!membership) return respond({error: 'Workspace access revoked'}, 403);
    const user = {...session.user, role: membership.role, workspaceId: membership.workspaceId};
    return respond(await readOwnProfile(await database(), user));
  } catch (error) {
    if (error instanceof RecordDetailError) return respond({error: error.message}, error.status);
    return respond({error: 'Your profile is unavailable'}, 503);
  }
}
