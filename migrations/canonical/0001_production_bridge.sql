-- Puente idempotente para instalaciones anteriores al sistema canónico.
-- No elimina tablas, columnas ni datos.

ALTER TABLE courses ADD COLUMN IF NOT EXISTS is_live boolean DEFAULT false;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS live_details jsonb;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS is_disabled boolean DEFAULT false;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS coming_soon boolean DEFAULT false;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS tech_human_specialization boolean DEFAULT false;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS lxp_enrollment_url text;

ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS updated_at timestamp DEFAULT CURRENT_TIMESTAMP;
UPDATE enrollments SET updated_at = COALESCE(updated_at, created_at, CURRENT_TIMESTAMP) WHERE updated_at IS NULL;

ALTER TABLE modules ADD COLUMN IF NOT EXISTS video_url text NOT NULL DEFAULT '';
ALTER TABLE modules ADD COLUMN IF NOT EXISTS video_parts jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE modules ADD COLUMN IF NOT EXISTS presentation_url text NOT NULL DEFAULT '';
ALTER TABLE modules ADD COLUMN IF NOT EXISTS resources_url text NOT NULL DEFAULT '';

ALTER TABLE teams ADD COLUMN IF NOT EXISTS role_color text NOT NULL DEFAULT 'blue';
ALTER TABLE testimonials ADD COLUMN IF NOT EXISTS "order" integer NOT NULL DEFAULT 1;

ALTER TABLE live_course_registrations ADD COLUMN IF NOT EXISTS first_name text;
ALTER TABLE live_course_registrations ADD COLUMN IF NOT EXISTS last_name text;
ALTER TABLE live_course_registrations ADD COLUMN IF NOT EXISTS guardian_first_name text;
ALTER TABLE live_course_registrations ADD COLUMN IF NOT EXISTS guardian_last_name text;

CREATE TABLE IF NOT EXISTS allies (
  id serial PRIMARY KEY,
  name text NOT NULL DEFAULT '',
  image text NOT NULL,
  "order" integer NOT NULL
);

CREATE TABLE IF NOT EXISTS countries (
  id serial PRIMARY KEY,
  name text NOT NULL,
  code text NOT NULL,
  students text NOT NULL,
  "order" integer NOT NULL
);

CREATE TABLE IF NOT EXISTS qr_codes (
  id serial PRIMARY KEY,
  name text NOT NULL DEFAULT '',
  target_url text NOT NULL,
  short_code text UNIQUE,
  use_short_url boolean NOT NULL DEFAULT false,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS qr_codes_short_code_uidx ON qr_codes (short_code);

CREATE TABLE IF NOT EXISTS presentation_cards (
  id serial PRIMARY KEY,
  name text NOT NULL,
  role_title text NOT NULL,
  bio text NOT NULL DEFAULT '',
  image text NOT NULL DEFAULT '',
  slug text NOT NULL UNIQUE,
  direction text NOT NULL DEFAULT 'direccion-sede',
  theme jsonb NOT NULL DEFAULT '{}'::jsonb,
  linked_in text,
  instagram text,
  twitter text,
  github text,
  youtube text,
  tiktok text,
  whatsapp text,
  email text,
  website text,
  links jsonb NOT NULL DEFAULT '[]'::jsonb,
  assigned_user_id integer REFERENCES users(id) ON DELETE SET NULL,
  is_published boolean NOT NULL DEFAULT false,
  pinned_at timestamp,
  view_count integer NOT NULL DEFAULT 0,
  "order" integer NOT NULL DEFAULT 1,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS presentation_cards_assigned_user_unique
  ON presentation_cards (assigned_user_id);

CREATE TABLE IF NOT EXISTS integration_forms (
  id serial PRIMARY KEY,
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  schema jsonb NOT NULL,
  spreadsheet_id text,
  spreadsheet_tab text DEFAULT 'Respuestas',
  is_published boolean NOT NULL DEFAULT true,
  access_mode text NOT NULL DEFAULT 'public',
  allowed_user_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  allow_multiple_submissions boolean NOT NULL DEFAULT false,
  icon text,
  notify_enabled boolean NOT NULL DEFAULT true,
  notify_sender_id text NOT NULL DEFAULT 'contacto',
  notify_recipients jsonb NOT NULL DEFAULT '[]'::jsonb,
  pinned_at timestamp,
  view_count integer NOT NULL DEFAULT 0,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE integration_forms ADD COLUMN IF NOT EXISTS access_mode text NOT NULL DEFAULT 'public';
ALTER TABLE integration_forms ADD COLUMN IF NOT EXISTS allowed_user_ids jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE integration_forms ADD COLUMN IF NOT EXISTS allow_multiple_submissions boolean NOT NULL DEFAULT false;
ALTER TABLE integration_forms ADD COLUMN IF NOT EXISTS icon text;
ALTER TABLE integration_forms ADD COLUMN IF NOT EXISTS notify_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE integration_forms ADD COLUMN IF NOT EXISTS notify_sender_id text NOT NULL DEFAULT 'contacto';
ALTER TABLE integration_forms ADD COLUMN IF NOT EXISTS notify_recipients jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE integration_forms ADD COLUMN IF NOT EXISTS pinned_at timestamp;
ALTER TABLE integration_forms ADD COLUMN IF NOT EXISTS view_count integer NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS integration_responses (
  id serial PRIMARY KEY,
  form_id integer NOT NULL REFERENCES integration_forms(id) ON DELETE CASCADE,
  email text NOT NULL,
  answers jsonb NOT NULL,
  submitted_at timestamp DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS integration_responses_form_email_unique
  ON integration_responses (form_id, email);

CREATE TABLE IF NOT EXISTS module_progress (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  module_id integer NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  completed boolean NOT NULL DEFAULT false,
  video_progress integer NOT NULL DEFAULT 0,
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS module_progress_user_module_unique
  ON module_progress (user_id, module_id);

CREATE TABLE IF NOT EXISTS module_comments (
  id serial PRIMARY KEY,
  module_id integer NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS module_comments_module_id_idx
  ON module_comments (module_id, created_at DESC);

CREATE TABLE IF NOT EXISTS certificates (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id integer NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  enrollment_id integer NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  code text NOT NULL,
  student_name text NOT NULL,
  program_title text NOT NULL,
  issued_at timestamp DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS certificates_user_course_unique ON certificates (user_id, course_id);
CREATE UNIQUE INDEX IF NOT EXISTS certificates_code_unique ON certificates (code);

CREATE TABLE IF NOT EXISTS email_automation_settings (
  id serial PRIMARY KEY,
  enabled boolean NOT NULL DEFAULT false,
  recipients jsonb NOT NULL DEFAULT '[]'::jsonb,
  cc_recipients jsonb NOT NULL DEFAULT '[]'::jsonb,
  bcc_recipients jsonb NOT NULL DEFAULT '[]'::jsonb,
  start_date text NOT NULL DEFAULT '2026-09-14',
  send_hour integer NOT NULL DEFAULT 9,
  send_weekday integer NOT NULL DEFAULT 1,
  sender_id text NOT NULL DEFAULT 'contacto',
  active_semester text NOT NULL DEFAULT 'AD26',
  calendar_version integer NOT NULL DEFAULT 0,
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE email_automation_settings ADD COLUMN IF NOT EXISTS cc_recipients jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE email_automation_settings ADD COLUMN IF NOT EXISTS bcc_recipients jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE email_automation_settings ADD COLUMN IF NOT EXISTS sender_id text NOT NULL DEFAULT 'contacto';
ALTER TABLE email_automation_settings ADD COLUMN IF NOT EXISTS active_semester text NOT NULL DEFAULT 'AD26';
ALTER TABLE email_automation_settings ADD COLUMN IF NOT EXISTS calendar_version integer NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS email_groups (
  id serial PRIMARY KEY,
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'semester',
  color text NOT NULL DEFAULT 'blue',
  start_date text,
  end_date text,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS email_week_templates (
  id serial PRIMARY KEY,
  week_index integer NOT NULL UNIQUE,
  label text NOT NULL,
  send_date text,
  subject text NOT NULL,
  body_text text NOT NULL,
  body_html text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  group_id integer,
  preset_key text,
  recipients_override jsonb,
  send_hour integer,
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE email_week_templates ADD COLUMN IF NOT EXISTS send_date text;
ALTER TABLE email_week_templates ADD COLUMN IF NOT EXISTS group_id integer;
ALTER TABLE email_week_templates ADD COLUMN IF NOT EXISTS preset_key text;
ALTER TABLE email_week_templates ADD COLUMN IF NOT EXISTS recipients_override jsonb;
ALTER TABLE email_week_templates ADD COLUMN IF NOT EXISTS send_hour integer;

CREATE TABLE IF NOT EXISTS email_automation_logs (
  id serial PRIMARY KEY,
  kind text NOT NULL,
  week_index integer,
  template_id integer,
  send_date text,
  recipients jsonb NOT NULL DEFAULT '[]'::jsonb,
  subject text NOT NULL DEFAULT '',
  status text NOT NULL,
  error_message text,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE email_automation_logs ADD COLUMN IF NOT EXISTS send_date text;

CREATE TABLE IF NOT EXISTS inedito_reto_settings (
  id serial PRIMARY KEY,
  video_url text NOT NULL DEFAULT '',
  email_subject text NOT NULL DEFAULT 'WCA | INÉDITO — Tu acceso al Reto',
  email_body_text text NOT NULL DEFAULT '',
  email_body_html text NOT NULL DEFAULT '',
  link_ttl_hours integer NOT NULL DEFAULT 72,
  sender_id text NOT NULL DEFAULT 'contacto',
  from_name text NOT NULL DEFAULT 'WCA | INÉDITO',
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE inedito_reto_settings ADD COLUMN IF NOT EXISTS sender_id text NOT NULL DEFAULT 'contacto';
ALTER TABLE inedito_reto_settings ADD COLUMN IF NOT EXISTS from_name text NOT NULL DEFAULT 'WCA | INÉDITO';

CREATE TABLE IF NOT EXISTS inedito_reto_tokens (
  id serial PRIMARY KEY,
  token text NOT NULL UNIQUE,
  email text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  is_test boolean NOT NULL DEFAULT false,
  expires_at timestamp,
  opened_at timestamp,
  completed_at timestamp,
  created_by integer REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS inedito_reto_tokens_status_idx ON inedito_reto_tokens (status);
CREATE INDEX IF NOT EXISTS inedito_reto_tokens_created_at_idx ON inedito_reto_tokens (created_at DESC);

CREATE TABLE IF NOT EXISTS inedito_landing_settings (
  id serial PRIMARY KEY,
  is_enabled boolean NOT NULL DEFAULT true,
  content jsonb,
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE inedito_landing_settings ADD COLUMN IF NOT EXISTS content jsonb;

CREATE TABLE IF NOT EXISTS org_chart_people (
  id serial PRIMARY KEY,
  sede_id text NOT NULL DEFAULT 'monterrey',
  parent_id integer REFERENCES org_chart_people(id) ON DELETE SET NULL,
  direction_key text NOT NULL,
  role_kind text NOT NULL DEFAULT 'member',
  name text NOT NULL,
  role_title text NOT NULL DEFAULT '',
  email text,
  phone text,
  photo_url text,
  social_links jsonb NOT NULL DEFAULT '[]'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS org_chart_people_sede_idx ON org_chart_people (sede_id);

CREATE TABLE IF NOT EXISTS site_content (
  key text PRIMARY KEY,
  data jsonb NOT NULL,
  updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by text
);
