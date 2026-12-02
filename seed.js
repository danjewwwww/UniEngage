// Fills the database with demo data. Run once after importing schema.sql:  npm run seed
const bcrypt = require("bcryptjs");
const pool = require("./db");

const FIRST = ["Maria", "Jose", "Ana", "Paolo", "Bea", "Miguel", "Carla", "Rafael", "Isabel", "Gabriel",
  "Nina", "Luis", "Trisha", "Marco", "Kyla", "Enzo", "Jam", "Pia", "Dante", "Lea"];
const LAST = ["Santos", "Reyes", "Cruz", "Bautista", "Ocampo", "Garcia", "Mendoza", "Torres", "Flores",
  "Ramos", "Aquino", "Castillo", "Villanueva", "Navarro"];

const ORGS = [
  ["Student Council", "Student Government", 412, "Represents the student body and runs leadership programs, assemblies and campus-wide drives."],
  ["Sports Club", "Sports", 268, "Intramurals, varsity tryouts and weekly open gyms across basketball, volleyball and football."],
  ["CS Society", "Academic", 190, "Workshops, hackathons and study groups for computer science and IT students."],
  ["Cybersecurity Guild", "Academic", 86, "Capture-the-flag practice, security talks and certification study sessions."],
  ["Cultural Dance Troupe", "Arts & Culture", 74, "Folk and contemporary dance performances at campus and city festivals."],
  ["Debate Society", "Academic", 58, "Weekly parliamentary debate practice and inter-university tournaments."],
  ["Entrepreneurs' Circle", "Professional", 121, "Startup talks, pitch nights and mentoring from alumni founders."],
  ["Chem Dept.", "Department", 0, "Review sessions and lab-safety activities run by the Chemistry Department."],
];

// [title, category, days from today, time, venue, org name, capacity, how many sample students registered, description]
const ACTS = [
  ["Leadership & Governance Seminar", "seminar", 2, "09:00", "AVR Hall", "Student Council", 150, 40, "A half-day seminar on student governance, ethical leadership and how to run a successful organization. Open to all year levels. Certificates are given to attendees who stay for the full program."],
  ["Intramurals Opening Ceremony", "social", 4, "15:00", "Main Gym", "Sports Club", 400, 40, "Parade of colleges, opening game and the lighting of the torch. Wear your college colors."],
  ["Intro to UX Research Workshop", "workshop", 9, "13:00", "Rm 302", "CS Society", 40, 34, "Hands-on session on interviews, usability tests and turning notes into insights. Bring a laptop."],
  ["General Chemistry Review Session", "curriculum", 12, "10:00", "Sci Bldg 4", "Chem Dept.", 60, 27, "Problem-solving review for the midterm covering stoichiometry, gases and thermochemistry."],
  ["Org Fair: Meet the Clubs", "cocurricular", 14, "11:00", "Covered Court", "Student Council", 500, 40, "Booths from more than 40 student organizations. Sign up, ask questions and join on the spot."],
  ["Career Talk: Life After Graduation", "seminar", 17, "14:00", "AVR Hall", "Entrepreneurs' Circle", 200, 40, "Alumni from tech, finance and public service share how they landed their first jobs."],
  ["Campus Hackathon 2026", "competition", 21, "08:00", "Innovation Lab", "CS Society", 60, 40, "A 24-hour hackathon in teams of four. Theme: tools for campus life. Meals provided."],
  ["Cultural Night: Sayaw ng Bayan", "cultural", 23, "18:00", "Open Theater", "Cultural Dance Troupe", 250, 40, "An evening of folk dances, music and food booths from regional student groups."],
  ["Capture the Flag Training", "workshop", 6, "16:00", "Lab 2", "Cybersecurity Guild", 30, 30, "Beginner-friendly CTF practice covering web basics and cryptography puzzles."],
  ["Inter-College Debate Cup", "competition", 27, "09:00", "Moot Court", "Debate Society", 48, 20, "Parliamentary format, 8 teams. Register as a team of three."],
  ["Pitch Night: Startup Basics", "seminar", -3, "18:00", "Rm 210", "Entrepreneurs' Circle", 80, 30, "Founders shared lessons on validating an idea before writing a line of code."],
  ["Study Skills Workshop", "workshop", -9, "13:00", "Library Annex", "Student Council", 50, 30, "Time management, note-taking and exam strategies."],
  ["Fun Run for Scholars", "social", -14, "06:00", "Oval", "Sports Club", 300, 40, "A 5K fun run to raise funds for the scholars fund."],
  ["Data Structures Peer Tutoring", "curriculum", -20, "15:00", "Rm 305", "CS Society", 40, 28, "Small-group tutoring on trees, graphs and complexity."],
];
const COMMENTS = [[5, "Clear and practical. The templates were useful."], [4, "Good speakers, a bit short on time."],
  [5, "Loved it, please hold more of these."], [3, "Venue was too warm, content was fine."], [4, "Well organized."]];

(async () => {
  const hash = await bcrypt.hash("password123", 10);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("SET FOREIGN_KEY_CHECKS = 0");
    for (const t of ["feedback", "registrations", "org_members", "org_follows", "activities", "organizations", "students", "users"])
      await conn.query(`TRUNCATE TABLE ${t}`);
    await conn.query("SET FOREIGN_KEY_CHECKS = 1");

    // organizations (CS Society gets a login)
    const orgId = {};
    for (const [name, type, members, desc] of ORGS) {
      let userId = null;
      if (name === "CS Society") {
        const [u] = await conn.query("INSERT INTO users (role, email, password_hash) VALUES ('org', ?, ?)", ["cssociety@university.edu", hash]);
        userId = u.insertId;
      }
      const [r] = await conn.query(
        "INSERT INTO organizations (user_id, name, type, description, officer, base_members) VALUES (?,?,?,?,?,?)",
        [userId, name, type, desc, userId ? "Ana Reyes" : null, members]);
      orgId[name] = r.insertId;
    }

    // demo student + 40 sample students
    const students = [];
    const addStudent = async (name, no, program, email) => {
      const [u] = await conn.query("INSERT INTO users (role, email, password_hash) VALUES ('student', ?, ?)", [email, hash]);
      await conn.query("INSERT INTO students (user_id, full_name, student_no, program) VALUES (?,?,?,?)", [u.insertId, name, no, program]);
      return u.insertId;
    };
    const juan = await addStudent("Juan Dela Cruz", "2024-00123", "BS Computer Science", "juan.delacruz@university.edu");
    for (let i = 0; i < 40; i++) {
      const f = FIRST[i % FIRST.length], l = LAST[(i * 7 + 3) % LAST.length];
      students.push(await addStudent(`${f} ${l}`, `2024-${String(1000 + i)}`, "BS Information Technology", `${f}.${l}.${i}@university.edu`.toLowerCase()));
    }

    // activities, registrations, feedback
    const actId = [];
    for (const [title, cat, off, time, venue, org, cap, taken, desc] of ACTS) {
      const d = new Date(); d.setDate(d.getDate() + off);
      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const [r] = await conn.query(
        "INSERT INTO activities (org_id, title, category, event_date, start_time, venue, capacity, description) VALUES (?,?,?,?,?,?,?,?)",
        [orgId[org], title, cat, date, time, venue, cap, desc]);
      actId.push(r.insertId);
      for (const s of students.slice(0, Math.min(taken, students.length)))
        await conn.query("INSERT INTO registrations (activity_id, student_id) VALUES (?,?)", [r.insertId, s]);
      if (off < 0)
        for (let i = 0; i < COMMENTS.length; i++)
          await conn.query("INSERT INTO feedback (activity_id, student_id, rating, comment) VALUES (?,?,?,?)",
            [r.insertId, students[i], COMMENTS[i][0], COMMENTS[i][1]]);
    }

    // Juan: registered for Pitch Night, Study Skills (past), Leadership Seminar, UX Workshop
    for (const idx of [10, 11, 0, 2])
      await conn.query("INSERT IGNORE INTO registrations (activity_id, student_id) VALUES (?,?)", [actId[idx], juan]);
    await conn.query("INSERT INTO feedback (activity_id, student_id, rating, comment) VALUES (?,?,4,'Helpful tips for finals week.')", [actId[11], juan]);
    for (const name of ["Student Council", "CS Society", "Sports Club", "Cybersecurity Guild", "Debate Society", "Entrepreneurs' Circle", "Cultural Dance Troupe"])
      await conn.query("INSERT INTO org_follows (student_id, org_id) VALUES (?,?)", [juan, orgId[name]]);
    await conn.query("INSERT INTO org_members (student_id, org_id) VALUES (?,?)", [juan, orgId["CS Society"]]);

    await conn.commit();
    console.log("Seeded. Demo logins (password: password123):\n  student  juan.delacruz@university.edu\n  org      cssociety@university.edu");
  } catch (e) {
    await conn.rollback();
    console.error("Seed failed:", e.message);
    process.exitCode = 1;
  } finally {
    conn.release();
    await pool.end();
  }
})();