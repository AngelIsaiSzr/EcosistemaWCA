-- Formularios propios de inscripción y lista de interés para las Rutas de Network.
CREATE TABLE IF NOT EXISTS route_applications (
  id serial PRIMARY KEY,
  route_slug text NOT NULL,
  form_kind text NOT NULL,
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  organization text NOT NULL,
  role text NOT NULL,
  preferred_modality text NOT NULL,
  message text NOT NULL,
  created_at timestamp DEFAULT NOW()
);
