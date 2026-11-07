import { useEffect, useState } from 'react';
import { Plus, FolderKanban, CalendarDays } from 'lucide-react';
import api from '../api/client';
import Modal from '../components/Modal';
import ProjectDetails from './ProjectDetails';
export default function Projects(){
 const [projects,setProjects]=useState([]),[teams,setTeams]=useState([]),[modal,setModal]=useState(false),[selected,setSelected]=useState(null),[form,setForm]=useState({teamId:'',name:'',description:'',dueDate:''}),[error,setError]=useState('');
 const load=()=>Promise.all([api.get('/projects'),api.get('/teams')]).then(([p,t])=>{setProjects(p.data.projects);setTeams(t.data.teams);if(!form.teamId&&t.data.teams[0])setForm(f=>({...f,teamId:String(t.data.teams[0].id)}));});
 useEffect(()=>{load().catch(e=>setError(e.response?.data?.message||'Unable to load projects.'));},[]);
 const create=async e=>{e.preventDefault();setError('');try{await api.post('/projects',{...form,teamId:Number(form.teamId)});setModal(false);setForm(f=>({...f,name:'',description:'',dueDate:''}));load();}catch(x){setError(x.response?.data?.message||'Could not create project.');}};
 if(selected)return <ProjectDetails project={selected} onBack={()=>{setSelected(null);load();}}/>;
 return <><div className="page-heading"><div><p className="eyebrow">WORKSPACE</p><h1>Projects</h1><p className="muted">Plan work and keep every team aligned.</p></div><button className="primary-button" onClick={()=>setModal(true)} disabled={!teams.length}><Plus size={16}/> New project</button></div>
 {error&&<div className="error-box">{error}</div>}<div className="cards-grid">{projects.map(p=><button className="project-card" key={p.id} onClick={()=>setSelected(p)}><div className="project-card-top"><span className="team-symbol"><FolderKanban/></span><span className={`status status-${p.status}`}>{p.status}</span></div><h3>{p.name}</h3><p className="muted">{p.description||'No description added.'}</p><div className="project-footer"><span>{p.team_name}</span><span><CalendarDays size={14}/>{p.due_date?new Date(p.due_date).toLocaleDateString():'No due date'}</span></div></button>)}</div>
 {!projects.length&&<div className="empty-state panel"><FolderKanban size={32}/><h3>No projects yet</h3><p>{teams.length?'Create your first project.':'Create a team before adding a project.'}</p></div>}
 {modal&&<Modal title="Create project" onClose={()=>setModal(false)}><form onSubmit={create}><label>Team<select value={form.teamId} onChange={e=>setForm({...form,teamId:e.target.value})} required>{teams.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label><label>Project name<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></label><label>Description<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><label>Due date<input type="date" value={form.dueDate} onChange={e=>setForm({...form,dueDate:e.target.value})}/></label>{error&&<div className="error-box">{error}</div>}<button className="primary-button full">Create project</button></form></Modal>}
 </>;
}
