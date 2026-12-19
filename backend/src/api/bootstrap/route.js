import {privateJson} from '../../lib/http-response.js';
import {getServerSession} from '../../lib/auth-context.js';
import {resolveMembership} from '../../lib/auth.js';
import {database} from '../../lib/mongodb.js';
import {backfillRecordCodes} from '../../lib/codes.js';
import {canRead, normalizeEmail, RESOURCES, scopeQuery, validIdentity} from '../../lib/access.js';

const unauthorized = (message, status) => privateJson({error: message}, {status});

export async function GET() {
  const session = await getServerSession();
  if (!validIdentity(session?.user)) {
    return unauthorized('Sign in to an active workspace first', 401);
  }

  try {
    const membership = await resolveMembership(session.user.email, session.user.workspaceId);
    if (!membership) return unauthorized('Workspace access revoked', 403);

    const user = {
      ...session.user,
      email: normalizeEmail(session.user.email),
      role: membership.role,
      workspaceId: membership.workspaceId,
    };
    const db = await database();
    const resources = RESOURCES.filter((resource) => canRead(user, resource) && resource !== 'memberships');
    const [rows, workspace] = await Promise.all([
      Promise.all(resources.map(async (resource) => {
        const records = await db.collection(resource)
          .find(scopeQuery(user, resource), {projection: {_id: 0}})
          .sort(resource === 'audit' ? {createdAt: -1} : {createdAt: 1})
          .limit(1000)
          .toArray();
        await backfillRecordCodes(db, resource, user.workspaceId, records);
        return [resource, records];
      })),
      db.collection('workspaces').findOne(
        {id: user.workspaceId},
        {projection: {_id: 0, membershipLock: 0}},
      ),
    ]);

    if (!workspace) return unauthorized('Workspace unavailable', 503);
    const workspaceData = {
      ...workspace,
      role: membership.role,
      memberCode: membership.memberCode,
    };
    const recordsByResource = Object.fromEntries(rows);

    if (membership.role === 'admin') {
      const members = await db.collection('memberships')
        .find({workspaceId: user.workspaceId}, {projection: {_id: 0}})
        .limit(1000)
        .toArray();
      await backfillRecordCodes(db, 'memberships', user.workspaceId, members);
      recordsByResource.memberships = members;
    }

    return privateJson({records: recordsByResource, workspace: workspaceData});
  } catch {
    return unauthorized('Workspace unavailable', 503);
  }
}
