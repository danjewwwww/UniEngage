'use strict';
const dbConn = require('../../config/db.config');
const { transaction } = require('../helpers/db.helper');

var User = {};

//find a login by email and role
User.findByEmail = function (email, role, result) {
  const sql = `SELECT u.id, u.role, u.email, u.password_hash, s.full_name, s.student_no,
                      o.id AS org_id, o.name AS org_name
               FROM users u
               LEFT JOIN students s ON s.user_id = u.id
               LEFT JOIN organizations o ON o.user_id = u.id
               WHERE u.email = ? AND u.role = ?`;
  dbConn.query(sql, [email, role], function (err, res) {
    if (err) {
      console.log('error: ', err);
      result(err, null);
    } else {
      result(null, res[0] || null);
    }
  });
};

//create a student account (users row + students row)
User.createStudent = function (s, result) {
  transaction(function (conn, done) {
    conn.query('INSERT INTO users (role, email, password_hash) VALUES (?,?,?)', ['student', s.email, s.passwordHash], function (err, res) {
      if (err) return done(err);
      const id = res.insertId;
      conn.query('INSERT INTO students (user_id, full_name, student_no, program) VALUES (?,?,?,?)', [id, s.name, s.studentNo, s.program], function (err) {
        if (err) return done(err);
        done(null, { id: id, role: 'student', name: s.name, email: s.email, studentNo: s.studentNo });
      });
    });
  }, result);
};

//create an organization account (users row + organizations row)
User.createOrganization = function (o, result) {
  transaction(function (conn, done) {
    conn.query('INSERT INTO users (role, email, password_hash) VALUES (?,?,?)', ['org', o.email, o.passwordHash], function (err, res) {
      if (err) return done(err);
      const id = res.insertId;
      conn.query('INSERT INTO organizations (user_id, name, type, officer, base_members) VALUES (?,?,?,?,0)', [id, o.name, o.type, o.officer], function (err, res2) {
        if (err) return done(err);
        done(null, { id: id, role: 'org', name: o.name, email: o.email, orgId: res2.insertId });
      });
    });
  }, result);
};

module.exports = User;