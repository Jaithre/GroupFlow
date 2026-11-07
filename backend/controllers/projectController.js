import { query } from '../config/db.js';
import { requireTeamMember, requireProjectMember } from '../utils/permissions.js';

export async function getProjects(req, res) {
  const { teamId } = req.query;
  let sql = `SELECT p.*, t.name AS team_name,
    (SELECT COUNT(*) FROM tasks x WHERE x.project_id = p.id)::int AS task_count
    FROM projects p JOIN teams t ON t.id = p.team_id
    JOIN team_members tm ON tm.team_id = t.id WHERE tm.user_id = $1`;
  const params = [req.user.id];
  if (teamId) { sql += ' AND p.team_id = $2'; params.push(teamId); }
  sql += ' ORDER BY p.created_at DESC';
  const result = await query(sql, params);
  res.json({ projects: result.rows });
}

export async function createProject(req, res) {
  const { teamId, name, description = '', startDate = null, dueDate = null } = req.body;
  if (!teamId || !name?.trim()) return res.status(400).json({ message: 'Team and project name are required.' });
  if (!(await requireTeamMember(teamId, req.user.id))) return res.status(403).json({ message: 'Team membership required.' });
  const result = await query(
    `INSERT INTO projects (team_id,name,description,start_date,due_date,created_by)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [teamId, name.trim(), description, startDate || null, dueDate || null, req.user.id]
  );
  res.status(201).json({ project: result.rows[0] });
}

export async function getProject(req, res) {
  const access = await requireProjectMember(req.params.id, req.user.id);
  if (!access) return res.status(403).json({ message: 'Project access denied.' });
  const result = await query('SELECT * FROM projects WHERE id = $1', [req.params.id]);
  if (!result.rowCount) return res.status(404).json({ message: 'Project not found.' });
  res.json({ project: result.rows[0] });
}

export async function updateProject(req, res) {
  const access = await requireProjectMember(req.params.id, req.user.id);
  if (!access) return res.status(403).json({ message: 'Project access denied.' });
  const { name, description, status, startDate, dueDate } = req.body;
  const result = await query(
    `UPDATE projects SET name=COALESCE($1,name), description=COALESCE($2,description),
     status=COALESCE($3,status), start_date=COALESCE($4,start_date),
     due_date=COALESCE($5,due_date), updated_at=NOW()
     WHERE id=$6 RETURNING *`,
    [name, description, status, startDate, dueDate, req.params.id]
  );
  res.json({ project: result.rows[0] });
}

export async function deleteProject(req, res) {
  const access = await requireProjectMember(req.params.id, req.user.id);
  if (!access) return res.status(403).json({ message: 'Project access denied.' });
  await query('DELETE FROM projects WHERE id = $1', [req.params.id]);
  res.json({ message: 'Project deleted.' });
}
