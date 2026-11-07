import crypto from 'node:crypto';
import { query } from '../config/db.js';
import { requireTeamMember } from '../utils/permissions.js';

export async function getTeams(req, res) {
  const result = await query(
    `SELECT t.*, tm.role,
      (SELECT COUNT(*) FROM team_members x WHERE x.team_id = t.id)::int AS member_count,
      (SELECT COUNT(*) FROM projects p WHERE p.team_id = t.id)::int AS project_count
     FROM teams t JOIN team_members tm ON tm.team_id = t.id
     WHERE tm.user_id = $1 ORDER BY t.created_at DESC`,
    [req.user.id]
  );
  res.json({ teams: result.rows });
}

export async function createTeam(req, res) {
  const { name, description = '' } = req.body;
  if (!name?.trim()) return res.status(400).json({ message: 'Team name is required.' });
  const client = await (await import('../config/db.js')).pool.connect();
  try {
    await client.query('BEGIN');
    let inviteCode;
    for (let i = 0; i < 5; i++) {
      inviteCode = crypto.randomBytes(5).toString('hex').toUpperCase();
      const exists = await client.query('SELECT 1 FROM teams WHERE invite_code = $1', [inviteCode]);
      if (!exists.rowCount) break;
    }
    const created = await client.query(
      'INSERT INTO teams (name, description, invite_code, created_by) VALUES ($1,$2,$3,$4) RETURNING *',
      [name.trim(), description, inviteCode, req.user.id]
    );
    await client.query(
      "INSERT INTO team_members (team_id, user_id, role) VALUES ($1,$2,'owner')",
      [created.rows[0].id, req.user.id]
    );
    await client.query('COMMIT');
    res.status(201).json({ team: created.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK'); throw error;
  } finally { client.release(); }
}

export async function joinTeam(req, res) {
  const code = req.body.inviteCode?.trim().toUpperCase();
  if (!code) return res.status(400).json({ message: 'Invitation code is required.' });
  const team = await query('SELECT id, name FROM teams WHERE invite_code = $1', [code]);
  if (!team.rowCount) return res.status(404).json({ message: 'Invalid invitation code.' });
  const already = await requireTeamMember(team.rows[0].id, req.user.id);
  if (already) return res.status(409).json({ message: 'You are already a member of this team.' });
  await query('INSERT INTO team_members (team_id, user_id) VALUES ($1,$2)', [team.rows[0].id, req.user.id]);
  res.status(201).json({ message: 'Successfully joined team.', team: team.rows[0] });
}

export async function getTeam(req, res) {
  const membership = await requireTeamMember(req.params.id, req.user.id);
  if (!membership) return res.status(403).json({ message: 'You are not a member of this team.' });
  const result = await query('SELECT * FROM teams WHERE id = $1', [req.params.id]);
  if (!result.rowCount) return res.status(404).json({ message: 'Team not found.' });
  res.json({ team: result.rows[0], role: membership.role });
}

export async function getMembers(req, res) {
  const membership = await requireTeamMember(req.params.id, req.user.id);
  if (!membership) return res.status(403).json({ message: 'You are not a member of this team.' });
  const result = await query(
    `SELECT u.id, u.name, u.email, tm.role, tm.joined_at
     FROM team_members tm JOIN users u ON u.id = tm.user_id
     WHERE tm.team_id = $1 ORDER BY tm.joined_at`,
    [req.params.id]
  );
  res.json({ members: result.rows });
}
