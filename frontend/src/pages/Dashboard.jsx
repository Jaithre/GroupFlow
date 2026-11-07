import { useEffect, useState } from 'react';
import { FolderKanban, Users, ListTodo, CircleCheck, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/client';
export default function Dashboard() {
  const [data,setData]=useState(null); const [error,setError]=useState('');
  useEffect(()=>{api.get('/dashboard').then(r=>setData(r.data)).catch(e=>setError(e.response?.data?.message||'Could not load dashboard.'));},[]);
  if(error)return <div className="error-box">{error}</div>;
  if(!data)return <div className="loading">Loading dashboard…</div>;
  const s=data.stats;
  const cards=[['Teams',s.teams,Users],['Projects',s.projects,FolderKanban],['To do',s.tasks.todo,ListTodo],['Completed',s.tasks.done,CircleCheck]];
  return <><div className="page-heading"><div><p className="eyebrow">OVERVIEW</p><h1>Dashboard</h1><p className="muted">Here’s what’s happening across your workspace.</p></div><Link className="secondary-button" to="/projects">View projects <ArrowUpRight size={16}/></Link></div>
    <div className="stats-grid">{cards.map(([label,value,Icon])=><div className="stat-card" key={label}><div className="stat-top"><span>{label}</span><Icon size={19}/></div><strong>{value}</strong></div>)}</div>
    <section className="panel"><div className="panel-heading"><div><h2>Recent tasks</h2><p className="muted">Latest tasks from your teams</p></div><Link to="/projects">All projects <ArrowUpRight size={15}/></Link></div>
      {data.recentTasks.length===0?<div className="empty-state"><FolderKanban size={30}/><h3>No tasks yet</h3><p>Create a team and project to start tracking work.</p><Link className="primary-button" to="/teams">Create a team</Link></div>:
      <div className="task-list">{data.recentTasks.map(t=><div className="task-row" key={t.id}><div><b>{t.title}</b><small>{t.project_name}</small></div><span className={`status status-${t.status}`}>{t.status.replace('_',' ')}</span><span className={`priority priority-${t.priority}`}>{t.priority}</span></div>)}</div>}
    </section>
  </>;
}
