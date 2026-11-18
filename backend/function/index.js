// ROUTY API — Neon Function (Node.js)
// Deploy to Neon Functions. Set env var DATABASE_URL (and JWT_SECRET).
import express from 'express';
import cors from 'cors';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const { Pool } = pg;
const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '5mb' }));

const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production';

function uid() { return crypto.randomUUID(); }
function now() { return new Date().toISOString(); }

async function q(text, params = []) {
  const r = await pool.query(text, params);
  return r;
}

function authMiddleware(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'unauthorized' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.userId = payload.sub;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'invalid token' });
  }
}

// ---------- Auth ----------
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) return res.status(400).json({ error: 'missing fields' });
    if (String(password).length < 4) return res.status(400).json({ error: 'password too short' });
    const hash = await bcrypt.hash(String(password), 10);
    const r = await q('INSERT INTO users (name, email, password_hash) VALUES ($1,$2,$3) RETURNING id,name,email', [String(name).trim(), String(email).trim().toLowerCase(), hash]);
    const user = r.rows[0];
    // seed defaults
    await seedUser(user.id);
    const token = jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (e) {
    if (String(e.message).includes('unique')) return res.status(409).json({ error: 'email exists' });
    console.error(e);
    res.status(500).json({ error: 'server error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const r = await q('SELECT id,name,email,password_hash FROM users WHERE email=$1', [String(email||'').trim().toLowerCase()]);
    const user = r.rows[0];
    if (!user) return res.status(401).json({ error: 'invalid credentials' });
    const ok = await bcrypt.compare(String(password||''), user.password_hash);
    if (!ok) return res.status(401).json({ error: 'invalid credentials' });
    const token = jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'server error' });
  }
});

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  const r = await q('SELECT id,name,email FROM users WHERE id=$1', [req.userId]);
  res.json({ user: r.rows[0] });
});

app.put('/api/auth/profile', authMiddleware, async (req, res) => {
  const { name, email } = req.body || {};
  const r = await q('UPDATE users SET name=COALESCE($1,name), email=COALESCE($2,email), updated_at=now() WHERE id=$3 RETURNING id,name,email', [name, email, req.userId]);
  res.json({ user: r.rows[0] });
});

async function seedUser(userId) {
  const today = new Date().toISOString().slice(0, 10);
  // categories
  const cats = [
    ['goals','Personal'],['goals','Learning'],['goals','Work'],['goals','Health'],
    ['tasks','Work'],['tasks','Study'],['tasks','Personal'],['tasks','Health'],
    ['notes','Journal'],['notes','Ideas'],['notes','Work']
  ];
  for (const [kind, name] of cats) {
    await q('INSERT INTO categories (user_id,kind,name) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [userId, kind, name]);
  }
  await q('INSERT INTO planner (user_id) VALUES ($1) ON CONFLICT DO NOTHING', [userId]);
  await q('INSERT INTO settings (user_id) VALUES ($1) ON CONFLICT DO NOTHING', [userId]);
  // seed goals
  const goals = [
    ['English C1','Learning','2025-11-30',78],
    ['Russian B2','Learning','2025-12-15',62],
    ['YouTube Monetization','Work','2026-02-28',45]
  ];
  for (const [title, cat, target, prog] of goals) {
    await q('INSERT INTO goals (user_id,title,category,target,progress) VALUES ($1,$2,$3,$4,$5)', [userId, title, cat, target, prog]);
  }
  // seed tasks
  const tasks = [
    ['English - 1 hour practice','Listening, reading, vocabulary','high','Study',today],
    ['Russian - 1 hour practice','Vocabulary and grammar','high','Study',today],
    ['30 min Listening','','med','Study',today],
    ['Edit YouTube Video','','med','Work',today]
  ];
  for (const [title, desc, prio, cat, due] of tasks) {
    await q('INSERT INTO tasks (user_id,title,desc,priority,category,due) VALUES ($1,$2,$3,$4,$5,$6)', [userId, title, desc, prio, cat, due]);
  }
  await q("INSERT INTO tasks (user_id,title,priority,category,status,completed_at) VALUES ($1,'Study English Grammar','med','Study','done',now())", [userId]);
  // seed habits
  await q("INSERT INTO habits (user_id,name,freq) VALUES ($1,'English practice (1h)','daily')", [userId]);
  await q("INSERT INTO habits (user_id,name,freq) VALUES ($1,'Russian practice (1h)','daily')", [userId]);
  // seed note
  await q("INSERT INTO notes (user_id,title,content,category) VALUES ($1,'Today''s Note','Today is a great day to learn and grow...','Journal')", [userId]);
}

// ---------- Generic helpers ----------
function mapGoal(r) { return { id:r.id, title:r.title, desc:r.desc, category:r.category, start:r.start, target:r.target, measure:r.measure, progress:r.progress, status:r.status, milestones:r.milestones, createdAt:r.created_at, updatedAt:r.updated_at }; }
function mapTask(r) { return { id:r.id, title:r.title, desc:r.desc, priority:r.priority, status:r.status, due:r.due, category:r.category, goalId:r.goal_id, notes:r.notes, repeat:r.repeat, repeatDays:r.repeat_days, completions:r.completions, completedAt:r.completed_at, createdAt:r.created_at, updatedAt:r.updated_at }; }
function mapHabit(r) { return { id:r.id, name:r.name, freq:r.freq, completedDates:r.completed_dates, createdAt:r.created_at, updatedAt:r.updated_at }; }
function mapNote(r) { return { id:r.id, title:r.title, content:r.content, category:r.category, createdAt:r.created_at, updatedAt:r.updated_at }; }

// ---------- Goals ----------
app.get('/api/goals', authMiddleware, async (req, res) => {
  const r = await q('SELECT * FROM goals WHERE user_id=$1 ORDER BY created_at DESC', [req.userId]);
  res.json({ goals: r.rows.map(mapGoal) });
});
app.post('/api/goals', authMiddleware, async (req, res) => {
  const b = req.body || {};
  const r = await q('INSERT INTO goals (user_id,title,desc,category,start,target,measure,progress,status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *',
    [req.userId, b.title, b.desc||'', b.category||'', b.start||null, b.target||null, b.measure||'', b.progress||0, b.status||'active']);
  res.json({ goal: mapGoal(r.rows[0]) });
});
app.put('/api/goals/:id', authMiddleware, async (req, res) => {
  const b = req.body || {};
  const r = await q(`UPDATE goals SET title=COALESCE($1,title), desc=COALESCE($2,desc), category=COALESCE($3,category),
    start=COALESCE($4,start), target=COALESCE($5,target), measure=COALESCE($6,measure), progress=COALESCE($7,progress),
    status=COALESCE($8,status), updated_at=now() WHERE id=$9 AND user_id=$10 RETURNING *`,
    [b.title, b.desc, b.category, b.start, b.target, b.measure, b.progress, b.status, req.params.id, req.userId]);
  if (!r.rows[0]) return res.status(404).json({ error: 'not found' });
  res.json({ goal: mapGoal(r.rows[0]) });
});
app.delete('/api/goals/:id', authMiddleware, async (req, res) => {
  await q('DELETE FROM goals WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
  await q('UPDATE tasks SET goal_id=NULL WHERE goal_id=$1 AND user_id=$2', [req.params.id, req.userId]);
  res.json({ ok: true });
});

// ---------- Tasks ----------
app.get('/api/tasks', authMiddleware, async (req, res) => {
  const r = await q('SELECT * FROM tasks WHERE user_id=$1 ORDER BY created_at DESC', [req.userId]);
  res.json({ tasks: r.rows.map(mapTask) });
});
app.post('/api/tasks', authMiddleware, async (req, res) => {
  const b = req.body || {};
  const r = await q(`INSERT INTO tasks (user_id,title,desc,priority,status,due,category,goal_id,notes,repeat,repeat_days,completions) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
    [req.userId, b.title, b.desc||'', b.priority||'med', b.status||'todo', b.due||null, b.category||'', b.goalId||null, b.notes||'', b.repeat||'none', JSON.stringify(b.repeatDays||[]), JSON.stringify(b.completions||[])]);
  res.json({ task: mapTask(r.rows[0]) });
});
app.put('/api/tasks/:id', authMiddleware, async (req, res) => {
  const b = req.body || {};
  const r = await q(`UPDATE tasks SET title=COALESCE($1,title), desc=COALESCE($2,desc), priority=COALESCE($3,priority),
    status=COALESCE($4,status), due=COALESCE($5,due), category=COALESCE($6,category), goal_id=$7, notes=COALESCE($8,notes),
    repeat=COALESCE($9,repeat), repeat_days=COALESCE($10,repeat_days), completions=COALESCE($11,completions),
    completed_at=$12, updated_at=now() WHERE id=$13 AND user_id=$14 RETURNING *`,
    [b.title, b.desc, b.priority, b.status, b.due, b.category, b.goalId, b.notes, b.repeat,
      b.repeatDays ? JSON.stringify(b.repeatDays) : null,
      b.completions ? JSON.stringify(b.completions) : null,
      b.completedAt, req.params.id, req.userId]);
  if (!r.rows[0]) return res.status(404).json({ error: 'not found' });
  res.json({ task: mapTask(r.rows[0]) });
});
app.delete('/api/tasks/:id', authMiddleware, async (req, res) => {
  await q('DELETE FROM tasks WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
  res.json({ ok: true });
});

// ---------- Habits ----------
app.get('/api/habits', authMiddleware, async (req, res) => {
  const r = await q('SELECT * FROM habits WHERE user_id=$1 ORDER BY created_at DESC', [req.userId]);
  res.json({ habits: r.rows.map(mapHabit) });
});
app.post('/api/habits', authMiddleware, async (req, res) => {
  const b = req.body || {};
  const r = await q('INSERT INTO habits (user_id,name,freq,completed_dates) VALUES ($1,$2,$3,$4) RETURNING *',
    [req.userId, b.name, b.freq||'daily', JSON.stringify(b.completedDates||[])]);
  res.json({ habit: mapHabit(r.rows[0]) });
});
app.put('/api/habits/:id', authMiddleware, async (req, res) => {
  const b = req.body || {};
  const r = await q('UPDATE habits SET name=COALESCE($1,name), freq=COALESCE($2,freq), completed_dates=COALESCE($3,completed_dates), updated_at=now() WHERE id=$4 AND user_id=$5 RETURNING *',
    [b.name, b.freq, b.completedDates ? JSON.stringify(b.completedDates) : null, req.params.id, req.userId]);
  if (!r.rows[0]) return res.status(404).json({ error: 'not found' });
  res.json({ habit: mapHabit(r.rows[0]) });
});
app.delete('/api/habits/:id', authMiddleware, async (req, res) => {
  await q('DELETE FROM habits WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
  res.json({ ok: true });
});

// ---------- Notes ----------
app.get('/api/notes', authMiddleware, async (req, res) => {
  const r = await q('SELECT * FROM notes WHERE user_id=$1 ORDER BY created_at DESC', [req.userId]);
  res.json({ notes: r.rows.map(mapNote) });
});
app.post('/api/notes', authMiddleware, async (req, res) => {
  const b = req.body || {};
  const r = await q('INSERT INTO notes (user_id,title,content,category) VALUES ($1,$2,$3,$4) RETURNING *',
    [req.userId, b.title, b.content||'', b.category||'']);
  res.json({ note: mapNote(r.rows[0]) });
});
app.put('/api/notes/:id', authMiddleware, async (req, res) => {
  const b = req.body || {};
  const r = await q('UPDATE notes SET title=COALESCE($1,title), content=COALESCE($2,content), category=COALESCE($3,category), updated_at=now() WHERE id=$4 AND user_id=$5 RETURNING *',
    [b.title, b.content, b.category, req.params.id, req.userId]);
  if (!r.rows[0]) return res.status(404).json({ error: 'not found' });
  res.json({ note: mapNote(r.rows[0]) });
});
app.delete('/api/notes/:id', authMiddleware, async (req, res) => {
  await q('DELETE FROM notes WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
  res.json({ ok: true });
});

// ---------- Categories ----------
app.get('/api/categories', authMiddleware, async (req, res) => {
  const r = await q('SELECT kind,name FROM categories WHERE user_id=$1', [req.userId]);
  const out = { goals: [], tasks: [], notes: [] };
  for (const row of r.rows) { if (out[row.kind]) out[row.kind].push(row.name); }
  res.json({ categories: out });
});
app.post('/api/categories', authMiddleware, async (req, res) => {
  const { kind, name } = req.body || {};
  await q('INSERT INTO categories (user_id,kind,name) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [req.userId, kind, name]);
  res.json({ ok: true });
});

// ---------- Planner ----------
app.get('/api/planner', authMiddleware, async (req, res) => {
  const r = await q('SELECT week_priorities, week_goals FROM planner WHERE user_id=$1', [req.userId]);
  const row = r.rows[0] || { week_priorities: [], week_goals: [] };
  res.json({ planner: { weekPriorities: row.week_priorities, weekGoals: row.week_goals } });
});
app.put('/api/planner', authMiddleware, async (req, res) => {
  const b = req.body || {};
  await q(`INSERT INTO planner (user_id, week_priorities, week_goals, updated_at) VALUES ($1,$2,$3,now())
           ON CONFLICT (user_id) DO UPDATE SET week_priorities=EXCLUDED.week_priorities, week_goals=EXCLUDED.week_goals, updated_at=now()`,
    [req.userId, JSON.stringify(b.weekPriorities||[]), JSON.stringify(b.weekGoals||[])]);
  res.json({ ok: true });
});

// ---------- Settings ----------
app.get('/api/settings', authMiddleware, async (req, res) => {
  const r = await q('SELECT notifications FROM settings WHERE user_id=$1', [req.userId]);
  res.json({ settings: r.rows[0] || { notifications: false } });
});
app.put('/api/settings', authMiddleware, async (req, res) => {
  const b = req.body || {};
  await q(`INSERT INTO settings (user_id, notifications, updated_at) VALUES ($1,$2,now())
           ON CONFLICT (user_id) DO UPDATE SET notifications=EXCLUDED.notifications, updated_at=now()`,
    [req.userId, !!b.notifications]);
  res.json({ ok: true });
});

// ---------- Export / Import ----------
app.get('/api/export', authMiddleware, async (req, res) => {
  const [goals, tasks, habits, notes, cats, pl, st] = await Promise.all([
    q('SELECT * FROM goals WHERE user_id=$1', [req.userId]),
    q('SELECT * FROM tasks WHERE user_id=$1', [req.userId]),
    q('SELECT * FROM habits WHERE user_id=$1', [req.userId]),
    q('SELECT * FROM notes WHERE user_id=$1', [req.userId]),
    q('SELECT kind,name FROM categories WHERE user_id=$1', [req.userId]),
    q('SELECT week_priorities, week_goals FROM planner WHERE user_id=$1', [req.userId]),
    q('SELECT notifications FROM settings WHERE user_id=$1', [req.userId])
  ]);
  const categories = { goals: [], tasks: [], notes: [] };
  for (const c of cats.rows) if (categories[c.kind]) categories[c.kind].push(c.name);
  const plannerRow = pl.rows[0] || { week_priorities: [], week_goals: [] };
  res.json({
    version: 1,
    goals: goals.rows.map(mapGoal),
    tasks: tasks.rows.map(mapTask),
    habits: habits.rows.map(mapHabit),
    notes: notes.rows.map(mapNote),
    categories,
    planner: { weekPriorities: plannerRow.week_priorities, weekGoals: plannerRow.week_goals },
    settings: st.rows[0] || { notifications: false }
  });
});

// ---------- Health ----------
app.get('/api/health', (req, res) => res.json({ ok: true, service: 'routy-api' }));

app.listen(process.env.PORT || 8080, () => console.log('ROUTY API listening'));
export default app;
