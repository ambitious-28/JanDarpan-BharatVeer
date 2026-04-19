import { pool } from '../api-server.js';

export async function writeAdminAudit({
  actorId,
  actorRole,
  action,
  targetId = null,
  details = null,
}) {
  await pool.query(
    `INSERT INTO admin_audit_log (actor_id, actor_role, action, target_id, details)
     VALUES ($1, $2, $3, $4, $5::jsonb)`,
    [actorId, actorRole, action, targetId, details ? JSON.stringify(details) : null],
  );
}
