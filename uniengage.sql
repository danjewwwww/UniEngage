-- UniEngage database for XAMPP (MariaDB) / MySQL 8.
-- Import this in phpMyAdmin: Import tab > Choose File > Go.
-- WARNING: it drops and recreates the uniengage tables, so re-importing resets all data.
CREATE DATABASE IF NOT EXISTS uniengage CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE uniengage;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS feedback, registrations, org_members, org_follows, activities, organizations, students, users;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role          ENUM('student', 'org') NOT NULL,
  email         VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE students (
  user_id    INT UNSIGNED PRIMARY KEY,
  full_name  VARCHAR(120) NOT NULL,
  student_no VARCHAR(30)  NOT NULL UNIQUE,
  program    VARCHAR(120) NULL,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE organizations (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id      INT UNSIGNED NULL UNIQUE,
  name         VARCHAR(120) NOT NULL,
  type         VARCHAR(60)  NOT NULL,
  description  TEXT NULL,
  officer      VARCHAR(120) NULL,
  base_members INT UNSIGNED NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
);

CREATE TABLE activities (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  org_id      INT UNSIGNED NOT NULL,
  title       VARCHAR(200) NOT NULL,
  category    ENUM('curriculum','cocurricular','social','seminar','workshop','cultural','competition') NOT NULL,
  event_date  DATE NOT NULL,
  start_time  TIME NOT NULL,
  venue       VARCHAR(160) NOT NULL,
  capacity    INT UNSIGNED NOT NULL,
  description TEXT NOT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_date (event_date),
  INDEX idx_category (category),
  FOREIGN KEY (org_id) REFERENCES organizations (id) ON DELETE CASCADE
);

CREATE TABLE registrations (
  activity_id INT UNSIGNED NOT NULL,
  student_id  INT UNSIGNED NOT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (activity_id, student_id),
  FOREIGN KEY (activity_id) REFERENCES activities (id) ON DELETE CASCADE,
  FOREIGN KEY (student_id)  REFERENCES students (user_id) ON DELETE CASCADE
);

CREATE TABLE org_follows (
  student_id INT UNSIGNED NOT NULL,
  org_id     INT UNSIGNED NOT NULL,
  PRIMARY KEY (student_id, org_id),
  FOREIGN KEY (student_id) REFERENCES students (user_id) ON DELETE CASCADE,
  FOREIGN KEY (org_id)     REFERENCES organizations (id) ON DELETE CASCADE
);

CREATE TABLE org_members (
  student_id INT UNSIGNED NOT NULL,
  org_id     INT UNSIGNED NOT NULL,
  PRIMARY KEY (student_id, org_id),
  FOREIGN KEY (student_id) REFERENCES students (user_id) ON DELETE CASCADE,
  FOREIGN KEY (org_id)     REFERENCES organizations (id) ON DELETE CASCADE
);

CREATE TABLE feedback (
  activity_id INT UNSIGNED NOT NULL,
  student_id  INT UNSIGNED NOT NULL,
  rating      TINYINT UNSIGNED NOT NULL,
  comment     VARCHAR(1000) NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (activity_id, student_id),
  CONSTRAINT chk_rating CHECK (rating BETWEEN 1 AND 5),
  FOREIGN KEY (activity_id) REFERENCES activities (id) ON DELETE CASCADE,
  FOREIGN KEY (student_id)  REFERENCES students (user_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------
-- Sample data. Every account below has the password: password123
-- ---------------------------------------------------------------
SET @pw = '$2a$10$7yQ7600Sio7xWPxetboBR.GqUHHxC8/IR/TB5u5w2lE60vYs3uW12';

INSERT INTO users (role, email, password_hash) VALUES
  ('org',     'cssociety@university.edu',     @pw),
  ('student', 'juan.delacruz@university.edu', @pw);

CREATE TEMPORARY TABLE nums (n INT);
INSERT INTO nums (n)
SELECT a.i + b.i * 10 + 1
FROM (SELECT 0 i UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5
      UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) a
CROSS JOIN (SELECT 0 i UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3) b;

-- 40 sample students (student1@university.edu ... student40@university.edu)
INSERT INTO users (role, email, password_hash)
SELECT 'student', CONCAT('student', n, '@university.edu'), @pw FROM nums ORDER BY n;

INSERT INTO students (user_id, full_name, student_no, program) VALUES
  ((SELECT id FROM users WHERE email = 'juan.delacruz@university.edu'), 'Juan Dela Cruz', '2024-00123', 'BS Computer Science');

INSERT INTO students (user_id, full_name, student_no, program)
SELECT u.id,
       CONCAT(ELT(MOD(nums.n, 10) + 1, 'Maria', 'Jose', 'Ana', 'Paolo', 'Bea', 'Miguel', 'Carla', 'Rafael', 'Isabel', 'Gabriel'),
              ' ',
              ELT(MOD(nums.n * 5, 14) + 1, 'Santos', 'Reyes', 'Cruz', 'Bautista', 'Ocampo', 'Garcia', 'Mendoza', 'Torres',
                  'Flores', 'Ramos', 'Aquino', 'Castillo', 'Villanueva', 'Navarro')),
       CONCAT('2024-', 1000 + nums.n),
       'BS Information Technology'
FROM nums JOIN users u ON u.email = CONCAT('student', nums.n, '@university.edu');

INSERT INTO organizations (user_id, name, type, description, officer, base_members) VALUES
  (NULL, 'Student Council', 'Student Government', 'Represents the student body and runs leadership programs, assemblies and campus-wide drives.', NULL, 412),
  (NULL, 'Sports Club', 'Sports', 'Intramurals, varsity tryouts and weekly open gyms across basketball, volleyball and football.', NULL, 268),
  ((SELECT id FROM users WHERE email = 'cssociety@university.edu'), 'CS Society', 'Academic', 'Workshops, hackathons and study groups for computer science and IT students.', 'Ana Reyes', 190),
  (NULL, 'Cybersecurity Guild', 'Academic', 'Capture-the-flag practice, security talks and certification study sessions.', NULL, 86),
  (NULL, 'Cultural Dance Troupe', 'Arts & Culture', 'Folk and contemporary dance performances at campus and city festivals.', NULL, 74),
  (NULL, 'Debate Society', 'Academic', 'Weekly parliamentary debate practice and inter-university tournaments.', NULL, 58),
  (NULL, 'Entrepreneurs'' Circle', 'Professional', 'Startup talks, pitch nights and mentoring from alumni founders.', NULL, 121),
  (NULL, 'Chem Dept.', 'Department', 'Review sessions and lab-safety activities run by the Chemistry Department.', NULL, 0);

-- Activities are dated relative to the day you import this file
CREATE TEMPORARY TABLE seed_acts (
  org VARCHAR(120), title VARCHAR(200), category VARCHAR(20), days_off INT, start_time VARCHAR(5),
  venue VARCHAR(160), capacity INT, taken INT, descr TEXT
);
INSERT INTO seed_acts VALUES
  ('Student Council', 'Leadership & Governance Seminar', 'seminar', 2, '09:00', 'AVR Hall', 150, 40, 'A half-day seminar on student governance, ethical leadership and how to run a successful organization. Open to all year levels. Certificates are given to attendees who stay for the full program.'),
  ('Sports Club', 'Intramurals Opening Ceremony', 'social', 4, '15:00', 'Main Gym', 400, 40, 'Parade of colleges, opening game and the lighting of the torch. Wear your college colors.'),
  ('CS Society', 'Intro to UX Research Workshop', 'workshop', 9, '13:00', 'Rm 302', 40, 34, 'Hands-on session on interviews, usability tests and turning notes into insights. Bring a laptop.'),
  ('Chem Dept.', 'General Chemistry Review Session', 'curriculum', 12, '10:00', 'Sci Bldg 4', 60, 27, 'Problem-solving review for the midterm covering stoichiometry, gases and thermochemistry.'),
  ('Student Council', 'Org Fair: Meet the Clubs', 'cocurricular', 14, '11:00', 'Covered Court', 500, 40, 'Booths from more than 40 student organizations. Sign up, ask questions and join on the spot.'),
  ('Entrepreneurs'' Circle', 'Career Talk: Life After Graduation', 'seminar', 17, '14:00', 'AVR Hall', 200, 40, 'Alumni from tech, finance and public service share how they landed their first jobs.'),
  ('CS Society', 'Campus Hackathon 2026', 'competition', 21, '08:00', 'Innovation Lab', 60, 40, 'A 24-hour hackathon in teams of four. Theme: tools for campus life. Meals provided.'),
  ('Cultural Dance Troupe', 'Cultural Night: Sayaw ng Bayan', 'cultural', 23, '18:00', 'Open Theater', 250, 40, 'An evening of folk dances, music and food booths from regional student groups.'),
  ('Cybersecurity Guild', 'Capture the Flag Training', 'workshop', 6, '16:00', 'Lab 2', 30, 30, 'Beginner-friendly CTF practice covering web basics and cryptography puzzles.'),
  ('Debate Society', 'Inter-College Debate Cup', 'competition', 27, '09:00', 'Moot Court', 48, 20, 'Parliamentary format, 8 teams. Register as a team of three.'),
  ('Entrepreneurs'' Circle', 'Pitch Night: Startup Basics', 'seminar', -3, '18:00', 'Rm 210', 80, 30, 'Founders shared lessons on validating an idea before writing a line of code.'),
  ('Student Council', 'Study Skills Workshop', 'workshop', -9, '13:00', 'Library Annex', 50, 30, 'Time management, note-taking and exam strategies.'),
  ('Sports Club', 'Fun Run for Scholars', 'social', -14, '06:00', 'Oval', 300, 40, 'A 5K fun run to raise funds for the scholars fund.'),
  ('CS Society', 'Data Structures Peer Tutoring', 'curriculum', -20, '15:00', 'Rm 305', 40, 28, 'Small-group tutoring on trees, graphs and complexity.');

INSERT INTO activities (org_id, title, category, event_date, start_time, venue, capacity, description)
SELECT o.id, x.title, x.category, CURDATE() + INTERVAL x.days_off DAY, x.start_time, x.venue, x.capacity, x.descr
FROM seed_acts x JOIN organizations o ON o.name = x.org;

-- sample students fill the first N spots of each activity
INSERT INTO registrations (activity_id, student_id)
SELECT a.id, s.user_id
FROM seed_acts x
JOIN activities a ON a.title = x.title
JOIN students s ON s.student_no <> '2024-00123' AND CAST(SUBSTRING(s.student_no, 6) AS UNSIGNED) - 1000 <= x.taken;

-- Juan Dela Cruz: two past activities and two upcoming ones
INSERT INTO registrations (activity_id, student_id)
SELECT a.id, j.user_id FROM activities a JOIN students j ON j.student_no = '2024-00123'
WHERE a.title IN ('Pitch Night: Startup Basics', 'Study Skills Workshop', 'Leadership & Governance Seminar', 'Intro to UX Research Workshop');

CREATE TEMPORARY TABLE seed_fb (n INT, rating INT, comment VARCHAR(200));
INSERT INTO seed_fb VALUES
  (1, 5, 'Clear and practical. The templates were useful.'), (2, 4, 'Good speakers, a bit short on time.'),
  (3, 5, 'Loved it, please hold more of these.'), (4, 3, 'Venue was too warm, content was fine.'), (5, 4, 'Well organized.');

INSERT INTO feedback (activity_id, student_id, rating, comment)
SELECT a.id, s.user_id, f.rating, f.comment
FROM activities a
JOIN seed_fb f
JOIN students s ON CAST(SUBSTRING(s.student_no, 6) AS UNSIGNED) - 1000 = f.n AND s.student_no <> '2024-00123'
WHERE a.event_date < CURDATE();

INSERT INTO feedback (activity_id, student_id, rating, comment)
SELECT a.id, j.user_id, 4, 'Helpful tips for finals week.'
FROM activities a JOIN students j ON j.student_no = '2024-00123' WHERE a.title = 'Study Skills Workshop';

INSERT INTO org_follows (student_id, org_id)
SELECT j.user_id, o.id FROM students j JOIN organizations o
  ON o.name IN ('Student Council', 'CS Society', 'Sports Club', 'Cybersecurity Guild', 'Debate Society', 'Entrepreneurs'' Circle', 'Cultural Dance Troupe')
WHERE j.student_no = '2024-00123';

INSERT INTO org_members (student_id, org_id)
SELECT j.user_id, o.id FROM students j JOIN organizations o ON o.name = 'CS Society' WHERE j.student_no = '2024-00123';

DROP TEMPORARY TABLE nums;
DROP TEMPORARY TABLE seed_acts;
DROP TEMPORARY TABLE seed_fb;