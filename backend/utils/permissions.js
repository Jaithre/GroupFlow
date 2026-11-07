import { query } from '../config/db.js';

export async function requireTeamMember(teamId, userId) {
  const result = await query(
    'SELECT role FROM team_members WHERE team_id = $1 AND user_id = $2',
    [teamId, userId]
  );
  return result.rows[0] || null;
}

export async function requireProjectMember(projectId, userId) {
  const result = await query(
    `SELECT p.id, p.team_id FROM projects p
     JOIN team_members tm ON tm.team_id = p.team_id
     WHERE p.id = $1 AND tm.user_id = $2`,
    [projectId, userId]
  );
  return result.rows[0] || null;
}
