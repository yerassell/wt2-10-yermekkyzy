DROP TABLE IF EXISTS enrollments CASCADE;
DROP TABLE IF EXISTS courses CASCADE;
DROP TABLE IF EXISTS students CASCADE;

CREATE TABLE students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_code varchar(20) NOT NULL UNIQUE CHECK (char_length(student_code) >= 3),
  full_name varchar(200) NOT NULL CHECK (char_length(full_name) >= 2),
  email varchar(200),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code varchar(6) NOT NULL UNIQUE CHECK (code ~ '^[A-Z]{2}[0-9]{4}$'),
  title varchar(200) NOT NULL CHECK (char_length(title) >= 2),
  credits int NOT NULL CHECK (credits BETWEEN 1 AND 10),
  trimester int NOT NULL CHECK (trimester BETWEEN 1 AND 12),
  language varchar(2) NOT NULL CHECK (language IN ('en', 'ru', 'kz')),
  capacity int NOT NULL CHECK (capacity BETWEEN 1 AND 500),
  seats_taken int NOT NULL DEFAULT 0 CHECK (seats_taken >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (seats_taken <= capacity)
);

CREATE TABLE enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
  grade_percent numeric(5,2) CHECK (grade_percent IS NULL OR (grade_percent BETWEEN 0 AND 100)),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, course_id)
);

CREATE INDEX idx_enrollments_student ON enrollments(student_id);
CREATE INDEX idx_enrollments_course ON enrollments(course_id);
CREATE INDEX idx_courses_title ON courses(title);
CREATE INDEX idx_courses_language ON courses(language);