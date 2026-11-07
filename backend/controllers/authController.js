import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';

function makeToken(user) {
  return jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

export async function register(req, res) {
  const { name, email, password } = req.body;
  if (!name?.trim() || !email?.trim() || !password)
    return res.status(400).json({ message: 'Name, email and password are required.' });
  if (password.length < 8)
    return res.status(400).json({ message: 'Password must contain at least 8 characters.' });

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
  if (existing.rowCount) return res.status(409).json({ message: 'An account with this email already exists.' });

  const passwordHash = await bcrypt.hash(password, 12);
  const result = await query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, created_at',
    [name.trim(), normalizedEmail, passwordHash]
  );
  const user = result.rows[0];
  res.status(201).json({ message: 'Account created.', user, token: makeToken(user) });
}

export async function login(req, res) {
  const { email, password } = req.body;
  if (!email?.trim() || !password) return res.status(400).json({ message: 'Email and password are required.' });
  const result = await query('SELECT * FROM users WHERE email = $1', [email.trim().toLowerCase()]);
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash)))
    return res.status(401).json({ message: 'Invalid email or password.' });
  const safeUser = { id: user.id, name: user.name, email: user.email, created_at: user.created_at };
  res.json({ message: 'Login successful.', user: safeUser, token: makeToken(safeUser) });
}

export async function me(req, res) {
  const result = await query('SELECT id, name, email, created_at FROM users WHERE id = $1', [req.user.id]);
  if (!result.rowCount) return res.status(404).json({ message: 'User not found.' });
  res.json({ user: result.rows[0] });
}
