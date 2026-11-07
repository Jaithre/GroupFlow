import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, FolderKanban, LogOut, Workflow } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
export default function Layout() {
  const { user, logout } = useAuth(); const navigate = useNavigate();
  const signOut = () => { logout(); navigate('/login'); };
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-icon"><Workflow size={21}/></span><span>GroupFlow</span></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>
        <NavLink to="/"><LayoutDashboard size={18}/> Dashboard</NavLink>
        <NavLink to="/teams"><Users size={18}/> Teams</NavLink>
        <NavLink to="/projects"><FolderKanban size={18}/> Projects</NavLink>
      </nav>
      <div className="sidebar-bottom"><div className="avatar">{user?.name?.[0]?.toUpperCase()}</div><div className="user-meta"><b>{user?.name}</b><small>{user?.email}</small></div><button className="icon-button" title="Log out" onClick={signOut}><LogOut size={17}/></button></div>
    </aside>
    <main className="main-area"><header className="topbar"><span>Workspace / <b>Overview</b></span><span className="top-user">Welcome, {user?.name?.split(' ')[0]}</span></header><div className="page-content"><Outlet/></div></main>
  </div>;
}
