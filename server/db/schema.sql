DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS tutors;

CREATE TABLE tutors (
  id          VARCHAR(20)  PRIMARY KEY,          
  first_name  VARCHAR(50)  NOT NULL,
  last_name   VARCHAR(50)  NOT NULL,
  email       VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE sessions (
  id          SERIAL       PRIMARY KEY,
  subject     VARCHAR(50)  NOT NULL,
  courses     TEXT[]       NOT NULL CHECK (cardinality(courses) > 0),
  type        VARCHAR(10)  NOT NULL CHECK (type IN ('drop-in', 'request', 'tbd')),
  day         VARCHAR(10)  CHECK (day IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')),
  start_time  TIME,
  end_time    TIME,
  location    VARCHAR(50),
  tutor_id    VARCHAR(20)  REFERENCES tutors(id) ON DELETE SET NULL,
  notes       TEXT         NOT NULL DEFAULT '',

  CHECK (
    type <> 'drop-in'
    OR (day IS NOT NULL AND start_time IS NOT NULL AND end_time IS NOT NULL
        AND location IS NOT NULL AND end_time > start_time)
  )
);