import { query } from '../config/db.js';

export async function getDashboard(req, res) {
  const [teams, projects, tasks, recent] = await Promise.all([
    query('SELECT COUNT(*)::int AS count FROM team_members WHERE user_id=$1', [req.user.id]),
    query(`SELECT COUNT(*)::int AS count FROM projects p JOIN team_members tm ON tm.team_id=p.team_id WHERE tm.user_id=$1`, [req.user.id]),
    query(`SELECT t.status, COUNT(*)::int AS count FROM tasks t
      JOIN projects p ON p.id=t.project_id JOIN team_members tm ON tm.team_id=p.team_id
      WHERE tm.user_id=$1 GROUP BY t.status`, [req.user.id]),
    query(`SELECT t.id,t.title,t.status,t.priority,t.due_date,p.name AS project_name
      FROM tasks t JOIN projects p ON p.id=t.project_id JOIN team_members tm ON tm.team_id=p.team_id
      WHERE tm.user_id=$1 ORDER BY t.created_at DESC LIMIT 6`, [req.user.id])
  ]);
  const counts = { todo: 0, in_progress: 0, done: 0 };
  tasks.rows.forEach(row => { counts[row.status] = row.count; });
  res.json({ stats: { teams: teams.rows[0].count, projects: projects.rows[0].count, tasks: counts }, recentTasks: recent.rows });
}
