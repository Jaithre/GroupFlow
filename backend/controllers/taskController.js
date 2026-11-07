import { query } from '../config/db.js';
import { requireProjectMember } from '../utils/permissions.js';

export async function getTasks(req, res) {
  const { projectId } = req.query;
  if (!projectId) return res.status(400).json({ message: 'projectId query parameter is required.' });
  if (!(await requireProjectMember(projectId, req.user.id))) return res.status(403).json({ message: 'Project access denied.' });
  const result = await query(
    `SELECT t.*, u.name AS assignee_name, creator.name AS creator_name
     FROM tasks t LEFT JOIN users u ON u.id=t.assigned_to
     JOIN users creator ON creator.id=t.created_by
     WHERE t.project_id=$1 ORDER BY t.created_at DESC`,
    [projectId]
  );
  res.json({ tasks: result.rows });
}

export async function createTask(req, res) {
  const { projectId, title, description = '', priority = 'medium', assignedTo = null, dueDate = null } = req.body;
  if (!projectId || !title?.trim()) return res.status(400).json({ message: 'Project and task title are required.' });
  const access = await requireProjectMember(projectId, req.user.id);
  if (!access) return res.status(403).json({ message: 'Project access denied.' });
  if (!['low','medium','high'].includes(priority)) return res.status(400).json({ message: 'Invalid priority.' });
  if (assignedTo) {
    const member = await query('SELECT 1 FROM team_members WHERE team_id=$1 AND user_id=$2', [access.team_id, assignedTo]);
    if (!member.rowCount) return res.status(400).json({ message: 'Assignee must belong to the project team.' });
  }
  const result = await query(
    `INSERT INTO tasks (project_id,title,description,priority,assigned_to,due_date,created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [projectId,title.trim(),description,priority,assignedTo,dueDate || null,req.user.id]
  );
  res.status(201).json({ task: result.rows[0] });
}

export async function updateTask(req, res) {
  const task = await query('SELECT project_id FROM tasks WHERE id=$1', [req.params.id]);
  if (!task.rowCount) return res.status(404).json({ message: 'Task not found.' });
  const access = await requireProjectMember(task.rows[0].project_id, req.user.id);
  if (!access) return res.status(403).json({ message: 'Task access denied.' });
  const { title, description, status, priority, assignedTo, dueDate } = req.body;
  if (status && !['todo','in_progress','done'].includes(status)) return res.status(400).json({ message: 'Invalid task status.' });
  if (priority && !['low','medium','high'].includes(priority)) return res.status(400).json({ message: 'Invalid priority.' });
  const result = await query(
    `UPDATE tasks SET title=COALESCE($1,title), description=COALESCE($2,description),
     status=COALESCE($3,status), priority=COALESCE($4,priority),
     assigned_to=CASE WHEN $5::text='__NULL__' THEN NULL ELSE COALESCE($5::bigint,assigned_to) END,
     due_date=COALESCE($6,due_date), updated_at=NOW()
     WHERE id=$7 RETURNING *`,
    [title,description,status,priority,assignedTo === null ? '__NULL__' : assignedTo ?? null,dueDate,req.params.id]
  );
  res.json({ task: result.rows[0] });
}

export async function deleteTask(req, res) {
  const task = await query('SELECT project_id FROM tasks WHERE id=$1', [req.params.id]);
  if (!task.rowCount) return res.status(404).json({ message: 'Task not found.' });
  if (!(await requireProjectMember(task.rows[0].project_id, req.user.id))) return res.status(403).json({ message: 'Task access denied.' });
  await query('DELETE FROM tasks WHERE id=$1', [req.params.id]);
  res.json({ message: 'Task deleted.' });
}

export async function getComments(req, res) {
  const task = await query('SELECT project_id FROM tasks WHERE id=$1', [req.params.id]);
  if (!task.rowCount) return res.status(404).json({ message: 'Task not found.' });
  if (!(await requireProjectMember(task.rows[0].project_id, req.user.id))) return res.status(403).json({ message: 'Task access denied.' });
  const result = await query(
    `SELECT c.*,u.name AS author_name FROM task_comments c JOIN users u ON u.id=c.user_id
     WHERE c.task_id=$1 ORDER BY c.created_at`,
    [req.params.id]
  );
  res.json({ comments: result.rows });
}

export async function addComment(req, res) {
  const body = req.body.body?.trim();
  if (!body) return res.status(400).json({ message: 'Comment cannot be empty.' });
  const task = await query('SELECT project_id FROM tasks WHERE id=$1', [req.params.id]);
  if (!task.rowCount) return res.status(404).json({ message: 'Task not found.' });
  if (!(await requireProjectMember(task.rows[0].project_id, req.user.id))) return res.status(403).json({ message: 'Task access denied.' });
  const result = await query(
    'INSERT INTO task_comments (task_id,user_id,body) VALUES ($1,$2,$3) RETURNING *',
    [req.params.id,req.user.id,body]
  );
  res.status(201).json({ comment: result.rows[0] });
}
