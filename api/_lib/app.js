import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { q } from './db.js';
import { signToken, verifyToken, hashPassword, checkPassword } from './auth.js';

const app = express();

const ALLOWED_ORIGINS = (process.env.CORS_ORIGIN || 'https://routy.dequa.ir,http://localhost:8080,http://localhost:3000')
  .split(',').map(s => s.trim()).filter(Boolean);
const ALLOW_ALL = ALLOWED_ORIGINS.includes('*');

app.use(cors({
  origin: (origin, cb) => {
    if (ALLOW_ALL) return cb(null, true);
    if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    return cb(new Error('CORS blocked: ' + origin));
  },
  credentials: true
}));
app.use(express.json({ limit: '5mb' }));

// Rate limit auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'too many requests, try later' }
});

// ---------- helpers ----------
function uid() { return crypto.randomUUID(); }
function now() { return new Date().toISOString(); }

function authMiddleware(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'unauthorized' });
  try {
    const payload = verifyToken(token);
    req.userId = payload.sub;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'invalid or expired token' });
  }
}

function ok(res, data) { res.json(data); }
function fail(res, status, msg) { res.status(status).json({ error: msg }); }

// Build a dynamic UPDATE ... SET for provided fields. fields: {col: value} where value may be null (will be set).
function buildUpdate(table, allowed, body, id, userId) {
  const sets = [];
  const vals = [];
  let i = 1;
  for (const col of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, col)) {
      sets.push(`${col} = $${i++}`);
      vals.push(body[col]);
    }
  }
  if (sets.length === 0) return null;
  sets.push('updated_at = now()');
  vals.push(id, userId);
  const sql = `UPDATE ${table} SET ${sets.join(', ')} WHERE id = $${i} AND user_id = $${i + 1} RETURNING *`;
  return { sql, vals };
}

// ---------- Auth ----------
app.post('/api/auth/register', authLimiter, async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    const n = String(name || '').trim();
    const em = String(email || '').trim().toLowerCase();
    const pw = String(password || '');
    if (n.length < 1 || n.length > 80) return fail(res, 400, 'invalid name');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) || em.length > 120) return fail(res, 400, 'invalid email');
    if (pw.length < 8 || pw.length > 200) return fail(res, 400, 'password must be at least 8 characters');
    const hash = await hashPassword(pw);
    const r = await q('INSERT INTO users (name, email, password_hash) VALUES ($1,$2,$3) RETURNING id,name,email', [n, em, hash]);
    const user = r.rows[0];
    await seedUser(user.id);
    const token = signToken(user.id);
    ok(res, { token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (e) {
    if (String(e.message).toLowerCase().includes('unique')) return fail(res, 409, 'email already registered');
    console.error('register error', e);
    fail(res, 500, 'server error');
  }
});

app.post('/api/auth/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const em = String(email || '').trim().toLowerCase();
    const r = await q('SELECT id,name,email,password_hash FROM users WHERE email=$1', [em]);
    const user = r.rows[0];
    if (!user) return fail(res, 401, 'invalid credentials');
    const okPw = await checkPassword(String(password || ''), user.password_hash);
    if (!okPw) return fail(res, 401, 'invalid credentials');
    const token = signToken(user.id);
    ok(res, { token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (e) {
    console.error('login error', e);
    fail(res, 500, 'server error');
  }
});

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  const r = await q('SELECT id,name,email FROM users WHERE id=$1', [req.userId]);
  if (!r.rows[0]) return fail(res, 404, 'not found');
  ok(res, { user: r.rows[0] });
});

app.put('/api/auth/profile', authMiddleware, async (req, res) => {
  const { name, email } = req.body || {};
  const sets = []; const vals = []; let i = 1;
  if (name !== undefined) { sets.push(`name = $${i++}`); vals.push(String(name).trim().slice(0, 80)); }
  if (email !== undefined) { sets.push(`email = $${i++}`); vals.push(String(email).trim().toLowerCase().slice(0, 120)); }
  if (sets.length === 0) return fail(res, 400, 'nothing to update');
  sets.push('updated_at = now()');
  vals.push(req.userId);
  const r = await q(`UPDATE users SET ${sets.join(', ')} WHERE id = $${i} RETURNING id,name,email`, vals);
  if (!r.rows[0]) return fail(res, 404, 'not found');
  ok(res, { user: r.rows[0] });
});

async function seedUser(userId) {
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
  // No dummy goals/tasks/habits/notes seeded: new users start with a clean slate
  // so it is obvious that data is persisted in the database, not localStorage.
}

// ---------- mappers ----------
function mapGoal(r) { return { id:r.id, parentGoalId:r.parent_goal_id, level:r.level, title:r.title, desc:r.description, category:r.category, start:r.start, target:r.target, measure:r.measure, progress:r.progress, status:r.status, milestones:r.milestones, createdAt:r.created_at, updatedAt:r.updated_at }; }
function mapTask(r) { return { id:r.id, title:r.title, desc:r.description, priority:r.priority, status:r.status, due:r.due, category:r.category, goalId:r.goal_id, routineId:r.routine_id, notes:r.notes, repeat:r.repeat, repeatDays:r.repeat_days, completions:r.completions, completedAt:r.completed_at, createdAt:r.created_at, updatedAt:r.updated_at }; }
function mapHabit(r) { return { id:r.id, name:r.name, freq:r.freq, linkedGoalId:r.linked_goal_id, completedDates:r.completed_dates, createdAt:r.created_at, updatedAt:r.updated_at }; }
function mapNote(r) { return { id:r.id, title:r.title, content:r.content, category:r.category, linkedGoalId:r.linked_goal_id, createdAt:r.created_at, updatedAt:r.updated_at }; }

// ---------- Goals ----------
app.get('/api/goals', authMiddleware, async (req, res) => {
  const r = await q('SELECT * FROM goals WHERE user_id=$1 ORDER BY created_at DESC', [req.userId]);
  ok(res, { goals: r.rows.map(mapGoal) });
});
app.post('/api/goals', authMiddleware, async (req, res) => {
  const b = req.body || {};
  if (!b.title || String(b.title).trim().length === 0) return fail(res, 400, 'title required');
  const r = await q('INSERT INTO goals (user_id,parent_goal_id,level,title,description,category,start,target,measure,progress,status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *',
    [req.userId, b.parentGoalId||null, b.level||'monthly', String(b.title).trim(), b.desc||'', b.category||'', b.start||null, b.target||null, b.measure||'', Number(b.progress)||0, b.status||'active']);
  ok(res, { goal: mapGoal(r.rows[0]) });
});
app.put('/api/goals/:id', authMiddleware, async (req, res) => {
  const b = req.body || {};
  const allowed = ['title','description','category','start','target','measure','progress','status','parent_goal_id','level'];
  const body = {};
  for (const k of ['title','desc','category','start','target','measure','progress','status','parentGoalId','level']) {
    if (Object.prototype.hasOwnProperty.call(b, k)) {
      const col = k === 'desc' ? 'description' : (k === 'parentGoalId' ? 'parent_goal_id' : k);
      body[col] = b[k];
    }
  }
  // validate status
  if (body.status && !['active','completed','paused','cancelled'].includes(body.status)) return fail(res, 400, 'invalid status');
  if (body.progress !== undefined) body.progress = Number(body.progress);
  const upd = buildUpdate('goals', allowed, body, req.params.id, req.userId);
  if (!upd) return fail(res, 400, 'nothing to update');
  const r = await q(upd.sql, upd.vals);
  if (!r.rows[0]) return fail(res, 404, 'not found');
  ok(res, { goal: mapGoal(r.rows[0]) });
});
app.delete('/api/goals/:id', authMiddleware, async (req, res) => {
  const r = await q('DELETE FROM goals WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
  if (r.rowCount === 0) return fail(res, 404, 'not found');
  await q('UPDATE tasks SET goal_id=NULL WHERE goal_id=$1 AND user_id=$2', [req.params.id, req.userId]);
  ok(res, { ok: true });
});

// ---------- Tasks ----------
app.get('/api/tasks', authMiddleware, async (req, res) => {
  const r = await q('SELECT * FROM tasks WHERE user_id=$1 ORDER BY created_at DESC', [req.userId]);
  ok(res, { tasks: r.rows.map(mapTask) });
});
app.post('/api/tasks', authMiddleware, async (req, res) => {
  const b = req.body || {};
  if (!b.title || String(b.title).trim().length === 0) return fail(res, 400, 'title required');
  const r = await q(`INSERT INTO tasks (user_id,title,description,priority,status,due,category,goal_id,routine_id,notes,repeat,repeat_days,completions) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
    [req.userId, String(b.title).trim(), b.desc||'', b.priority||'med', b.status||'todo', b.due||null, b.category||'', b.goalId||null, b.routineId||null, b.notes||'', b.repeat||'none', JSON.stringify(b.repeatDays||[]), JSON.stringify(b.completions||[])]);
  ok(res, { task: mapTask(r.rows[0]) });
});
app.put('/api/tasks/:id', authMiddleware, async (req, res) => {
  const b = req.body || {};
  const allowed = ['title','description','priority','status','due','category','goal_id','routine_id','notes','repeat','repeat_days','completions','completed_at'];
  // accept camelCase
  const body = { ...b };
  if (Object.prototype.hasOwnProperty.call(b, 'desc')) { body.description = b.desc; delete body.desc; }
  if (Object.prototype.hasOwnProperty.call(b, 'goalId')) { body.goal_id = b.goalId; delete body.goalId; }
  if (Object.prototype.hasOwnProperty.call(b, 'routineId')) { body.routine_id = b.routineId; delete body.routineId; }
  if (Object.prototype.hasOwnProperty.call(b, 'repeatDays')) { body.repeat_days = b.repeatDays; delete body.repeatDays; }
  if (Object.prototype.hasOwnProperty.call(b, 'completedAt')) { body.completed_at = b.completedAt; delete body.completedAt; }
  if (body.priority && !['low','med','high'].includes(body.priority)) return fail(res, 400, 'invalid priority');
  if (body.status && !['todo','inprogress','done'].includes(body.status)) return fail(res, 400, 'invalid status');
  if (body.repeat && !['none','daily','weekdays','weekly'].includes(body.repeat)) return fail(res, 400, 'invalid repeat');
  if (body.repeat_days !== undefined) body.repeat_days = JSON.stringify(body.repeat_days);
  if (body.completions !== undefined) body.completions = JSON.stringify(body.completions);
  const upd = buildUpdate('tasks', allowed, body, req.params.id, req.userId);
  if (!upd) return fail(res, 400, 'nothing to update');
  const r = await q(upd.sql, upd.vals);
  if (!r.rows[0]) return fail(res, 404, 'not found');
  ok(res, { task: mapTask(r.rows[0]) });
});
app.delete('/api/tasks/:id', authMiddleware, async (req, res) => {
  const r = await q('DELETE FROM tasks WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
  if (r.rowCount === 0) return fail(res, 404, 'not found');
  ok(res, { ok: true });
});

// ---------- Habits ----------
app.get('/api/habits', authMiddleware, async (req, res) => {
  const r = await q('SELECT * FROM habits WHERE user_id=$1 ORDER BY created_at DESC', [req.userId]);
  ok(res, { habits: r.rows.map(mapHabit) });
});
app.post('/api/habits', authMiddleware, async (req, res) => {
  const b = req.body || {};
  if (!b.name || String(b.name).trim().length === 0) return fail(res, 400, 'name required');
  const r = await q('INSERT INTO habits (user_id,name,freq,linked_goal_id,completed_dates) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [req.userId, String(b.name).trim(), b.freq||'daily', b.linkedGoalId||null, JSON.stringify(b.completedDates||[])]);
  ok(res, { habit: mapHabit(r.rows[0]) });
});
app.put('/api/habits/:id', authMiddleware, async (req, res) => {
  const b = req.body || {};
  const body = { ...b };
  if (Object.prototype.hasOwnProperty.call(b, 'completedDates')) { body.completed_dates = b.completedDates; delete body.completedDates; }
  if (Object.prototype.hasOwnProperty.call(b, 'linkedGoalId')) { body.linked_goal_id = b.linkedGoalId; delete body.linkedGoalId; }
  if (body.freq && !['daily','weekly'].includes(body.freq)) return fail(res, 400, 'invalid freq');
  if (body.completed_dates !== undefined) body.completed_dates = JSON.stringify(body.completed_dates);
  const allowed = ['name','freq','linked_goal_id','completed_dates'];
  const upd = buildUpdate('habits', allowed, body, req.params.id, req.userId);
  if (!upd) return fail(res, 400, 'nothing to update');
  const r = await q(upd.sql, upd.vals);
  if (!r.rows[0]) return fail(res, 404, 'not found');
  ok(res, { habit: mapHabit(r.rows[0]) });
});
app.delete('/api/habits/:id', authMiddleware, async (req, res) => {
  const r = await q('DELETE FROM habits WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
  if (r.rowCount === 0) return fail(res, 404, 'not found');
  ok(res, { ok: true });
});

// ---------- Notes ----------
app.get('/api/notes', authMiddleware, async (req, res) => {
  const r = await q('SELECT * FROM notes WHERE user_id=$1 ORDER BY created_at DESC', [req.userId]);
  ok(res, { notes: r.rows.map(mapNote) });
});
app.post('/api/notes', authMiddleware, async (req, res) => {
  const b = req.body || {};
  if (!b.title || String(b.title).trim().length === 0) return fail(res, 400, 'title required');
  const r = await q('INSERT INTO notes (user_id,title,content,category,linked_goal_id) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [req.userId, String(b.title).trim(), b.content||'', b.category||'', b.linkedGoalId||null]);
  ok(res, { note: mapNote(r.rows[0]) });
});
app.put('/api/notes/:id', authMiddleware, async (req, res) => {
  const b = req.body || {};
  const body = { ...b };
  if (Object.prototype.hasOwnProperty.call(b, 'linkedGoalId')) { body.linked_goal_id = b.linkedGoalId; delete body.linkedGoalId; }
  const allowed = ['title','content','category','linked_goal_id'];
  const upd = buildUpdate('notes', allowed, body, req.params.id, req.userId);
  if (!upd) return fail(res, 400, 'nothing to update');
  const r = await q(upd.sql, upd.vals);
  if (!r.rows[0]) return fail(res, 404, 'not found');
  ok(res, { note: mapNote(r.rows[0]) });
});
app.delete('/api/notes/:id', authMiddleware, async (req, res) => {
  const r = await q('DELETE FROM notes WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
  if (r.rowCount === 0) return fail(res, 404, 'not found');
  ok(res, { ok: true });
});

// ---------- Routines ----------
function mapRoutine(r) { return { id:r.id, name:r.name, description:r.description, goalId:r.goal_id, items:r.items, active:r.active, createdAt:r.created_at, updatedAt:r.updated_at }; }

app.get('/api/routines', authMiddleware, async (req, res) => {
  const r = await q('SELECT * FROM routines WHERE user_id=$1 ORDER BY created_at DESC', [req.userId]);
  ok(res, { routines: r.rows.map(mapRoutine) });
});
app.post('/api/routines', authMiddleware, async (req, res) => {
  const b = req.body || {};
  if (!b.name || String(b.name).trim().length === 0) return fail(res, 400, 'name required');
  const items = Array.isArray(b.items) ? b.items : [];
  const r = await q('INSERT INTO routines (user_id,name,description,goal_id,items,active) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
    [req.userId, String(b.name).trim(), b.description||'', b.goalId||null, JSON.stringify(items), b.active !== false]);
  ok(res, { routine: mapRoutine(r.rows[0]) });
});
app.put('/api/routines/:id', authMiddleware, async (req, res) => {
  const b = req.body || {};
  const body = { ...b };
  if (Object.prototype.hasOwnProperty.call(b, 'goalId')) { body.goal_id = b.goalId; delete body.goalId; }
  if (Object.prototype.hasOwnProperty.call(b, 'items')) { body.items = JSON.stringify(b.items); }
  const allowed = ['name','description','goal_id','items','active'];
  const upd = buildUpdate('routines', allowed, body, req.params.id, req.userId);
  if (!upd) return fail(res, 400, 'nothing to update');
  const r = await q(upd.sql, upd.vals);
  if (!r.rows[0]) return fail(res, 404, 'not found');
  ok(res, { routine: mapRoutine(r.rows[0]) });
});
app.delete('/api/routines/:id', authMiddleware, async (req, res) => {
  const r = await q('DELETE FROM routines WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
  if (r.rowCount === 0) return fail(res, 404, 'not found');
  await q('UPDATE tasks SET routine_id=NULL WHERE routine_id=$1 AND user_id=$2', [req.params.id, req.userId]);
  ok(res, { ok: true });
});

// ---------- Categories ----------
app.get('/api/categories', authMiddleware, async (req, res) => {
  const r = await q('SELECT kind,name FROM categories WHERE user_id=$1', [req.userId]);
  const out = { goals: [], tasks: [], notes: [] };
  for (const row of r.rows) { if (out[row.kind]) out[row.kind].push(row.name); }
  ok(res, { categories: out });
});
app.post('/api/categories', authMiddleware, async (req, res) => {
  const { kind, name } = req.body || {};
  if (!['goals','tasks','notes','routines'].includes(kind)) return fail(res, 400, 'invalid kind');
  if (!name || String(name).trim().length === 0) return fail(res, 400, 'name required');
  await q('INSERT INTO categories (user_id,kind,name) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [req.userId, kind, String(name).trim()]);
  ok(res, { ok: true });
});

// ---------- Planner ----------
app.get('/api/planner', authMiddleware, async (req, res) => {
  const r = await q('SELECT week_priorities, week_goals FROM planner WHERE user_id=$1', [req.userId]);
  const row = r.rows[0] || { week_priorities: [], week_goals: [] };
  ok(res, { planner: { weekPriorities: row.week_priorities, weekGoals: row.week_goals } });
});
app.put('/api/planner', authMiddleware, async (req, res) => {
  const b = req.body || {};
  const wp = Array.isArray(b.weekPriorities) ? b.weekPriorities : [];
  const wg = Array.isArray(b.weekGoals) ? b.weekGoals : [];
  await q(`INSERT INTO planner (user_id, week_priorities, week_goals, updated_at) VALUES ($1,$2,$3,now())
           ON CONFLICT (user_id) DO UPDATE SET week_priorities=EXCLUDED.week_priorities, week_goals=EXCLUDED.week_goals, updated_at=now()`,
    [req.userId, JSON.stringify(wp), JSON.stringify(wg)]);
  ok(res, { ok: true });
});

// ---------- Settings ----------
app.get('/api/settings', authMiddleware, async (req, res) => {
  const r = await q('SELECT notifications FROM settings WHERE user_id=$1', [req.userId]);
  ok(res, { settings: r.rows[0] || { notifications: false } });
});
app.put('/api/settings', authMiddleware, async (req, res) => {
  const b = req.body || {};
  await q(`INSERT INTO settings (user_id, notifications, updated_at) VALUES ($1,$2,now())
           ON CONFLICT (user_id) DO UPDATE SET notifications=EXCLUDED.notifications, updated_at=now()`,
    [req.userId, !!b.notifications]);
  ok(res, { ok: true });
});

// ---------- Export ----------
app.get('/api/export', authMiddleware, async (req, res) => {
  const [goals, tasks, habits, notes, routines, cats, pl, st] = await Promise.all([
    q('SELECT * FROM goals WHERE user_id=$1', [req.userId]),
    q('SELECT * FROM tasks WHERE user_id=$1', [req.userId]),
    q('SELECT * FROM habits WHERE user_id=$1', [req.userId]),
    q('SELECT * FROM notes WHERE user_id=$1', [req.userId]),
    q('SELECT * FROM routines WHERE user_id=$1', [req.userId]),
    q('SELECT kind,name FROM categories WHERE user_id=$1', [req.userId]),
    q('SELECT week_priorities, week_goals FROM planner WHERE user_id=$1', [req.userId]),
    q('SELECT notifications FROM settings WHERE user_id=$1', [req.userId])
  ]);
  const categories = { goals: [], tasks: [], notes: [] };
  for (const c of cats.rows) if (categories[c.kind]) categories[c.kind].push(c.name);
  const plannerRow = pl.rows[0] || { week_priorities: [], week_goals: [] };
  ok(res, {
    version: 1,
    goals: goals.rows.map(mapGoal),
    tasks: tasks.rows.map(mapTask),
    habits: habits.rows.map(mapHabit),
    notes: notes.rows.map(mapNote),
    routines: routines.rows.map(mapRoutine),
    categories,
    planner: { weekPriorities: plannerRow.week_priorities, weekGoals: plannerRow.week_goals },
    settings: st.rows[0] || { notifications: false }
  });
});

// ---------- Health ----------
app.get('/api/health', (req, res) => ok(res, { ok: true, service: 'routy-api' }));

// 404 handler (JSON, not HTML)
app.use((req, res) => fail(res, 404, 'not found'));

// Error handler (no stack leak)
app.use((err, req, res, next) => {
  console.error('API error:', err && err.message);
  if (err && err.message && err.message.startsWith('CORS blocked')) return fail(res, 403, 'origin not allowed');
  fail(res, 500, 'server error');
});

export default app;
export { app };
