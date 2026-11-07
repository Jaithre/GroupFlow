import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Workflow } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
export default function AuthPage({ mode }) {
  const isRegister = mode === 'register'; const { login, register } = useAuth(); const navigate = useNavigate();
  const [form,setForm] = useState({name:'',email:'',password:''}); const [error,setError] = useState(''); const [busy,setBusy] = useState(false);
  const change = e => setForm({...form,[e.target.name]:e.target.value});
  const submit = async e => { e.preventDefault(); setError(''); setBusy(true); try { isRegister ? await register(form.name,form.email,form.password) : await login(form.email,form.password); navigate('/'); } catch(err) { setError(err.response?.data?.message || 'Something went wrong.'); } finally { setBusy(false); } };
  return <div className="auth-page"><div className="auth-card"><div className="auth-brand"><span className="brand-icon"><Workflow/></span><b>GroupFlow</b></div><h1>{isRegister?'Create your account':'Welcome back'}</h1><p className="muted">{isRegister?'Start organizing your team’s work.':'Sign in to continue to your workspace.'}</p>
    <form onSubmit={submit}>{isRegister&&<label>Full name<input name="name" value={form.name} onChange={change} placeholder="Your name" required/></label>}<label>Email address<input type="email" name="email" value={form.email} onChange={change} placeholder="you@example.com" required/></label><label>Password<input type="password" name="password" value={form.password} onChange={change} placeholder="At least 8 characters" minLength="8" required/></label>
    {error&&<div className="error-box">{error}</div>}<button className="primary-button full" disabled={busy}>{busy?'Please wait…':isRegister?'Create account':'Sign in'}</button></form>
    <p className="auth-switch">{isRegister?'Already have an account?':'New to GroupFlow?'} <Link to={isRegister?'/login':'/register'}>{isRegister?'Sign in':'Create an account'}</Link></p>
  </div></div>;
}
