-- Separa testimonios de estudiantes y de participantes empresariales.
ALTER TABLE testimonials ADD COLUMN IF NOT EXISTS audience text NOT NULL DEFAULT 'student';
