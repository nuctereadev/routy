-- ROUTY database schema (PostgreSQL / Neon)
-- Run once in the Neon SQL Editor.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  email         TEXT NOT NULL UNIQUE CHECK (char_length(email) BETWEEN 5 AND 120),
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS goals (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_goal_id UUID REFERENCES goals(id) ON DELETE SET NULL,
  level          TEXT NOT NULL DEFAULT 'monthly' CHECK (level IN ('yearly','monthly','weekly','custom')),
  title          TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  desc           TEXT NOT NULL DEFAULT '',
  category       TEXT NOT NULL DEFAULT '',
  start          DATE,
  target         DATE,
  measure        TEXT NOT NULL DEFAULT '',
  progress       INT  NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','paused','cancelled')),
  milestones     JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tasks (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title        TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  desc         TEXT NOT NULL DEFAULT '',
  priority     TEXT NOT NULL DEFAULT 'med' CHECK (priority IN ('low','med','high')),
  status       TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo','inprogress','done')),
  due          DATE,
  category     TEXT NOT NULL DEFAULT '',
  goal_id      UUID REFERENCES goals(id) ON DELETE SET NULL,
  routine_id   UUID,
  notes        TEXT NOT NULL DEFAULT '',
  repeat       TEXT NOT NULL DEFAULT 'none' CHECK (repeat IN ('none','daily','weekdays','weekly','custom')),
  repeat_days  JSONB NOT NULL DEFAULT '[]'::jsonb,
  completions  JSONB NOT NULL DEFAULT '[]'::jsonb,
  completed_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS routines (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  description TEXT NOT NULL DEFAULT '',
  goal_id     UUID REFERENCES goals(id) ON DELETE SET NULL,
  items       JSONB NOT NULL DEFAULT '[]'::jsonb,
  active      BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS habits (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name            TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  freq            TEXT NOT NULL DEFAULT 'daily' CHECK (freq IN ('daily','weekly')),
  linked_goal_id  UUID REFERENCES goals(id) ON DELETE SET NULL,
  completed_dates JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notes (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  content    TEXT NOT NULL DEFAULT '',
  category   TEXT NOT NULL DEFAULT '',
  linked_goal_id UUID REFERENCES goals(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind    TEXT NOT NULL CHECK (kind IN ('goals','tasks','notes','routines')),
  name    TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  UNIQUE (user_id, kind, name)
);

CREATE TABLE IF NOT EXISTS planner (
  user_id         UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  week_priorities JSONB NOT NULL DEFAULT '[]'::jsonb,
  week_goals      JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  user_id       UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  notifications BOOLEAN NOT NULL DEFAULT false,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_goals_user       ON goals(user_id);
CREATE INDEX IF NOT EXISTS idx_goals_parent     ON goals(parent_goal_id);
CREATE INDEX IF NOT EXISTS idx_goals_level      ON goals(user_id, level);
CREATE INDEX IF NOT EXISTS idx_tasks_user       ON tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_due        ON tasks(user_id, due);
CREATE INDEX IF NOT EXISTS idx_tasks_goal       ON tasks(goal_id);
CREATE INDEX IF NOT EXISTS idx_tasks_routine    ON tasks(routine_id);
CREATE INDEX IF NOT EXISTS idx_routines_user    ON routines(user_id);
CREATE INDEX IF NOT EXISTS idx_habits_user      ON habits(user_id);
CREATE INDEX IF NOT EXISTS idx_notes_user       ON notes(user_id);
CREATE INDEX IF NOT EXISTS idx_categories_user  ON categories(user_id, kind);
