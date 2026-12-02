'use strict';
const bcrypt = require('bcryptjs');
const User = require('../models/user.model');
const { httpError, sendError, str, emailOk } = require('../helpers/util.helper');

//register a student or an organization
exports.register = function (req, res) {
  const b = req.body;
  const role = b.role === 'org' ? 'org' : 'student';
  const email = str(b.email).toLowerCase();
  const name = str(b.name);
  const password = String(b.password || '');

  if (!name) return sendError(res, httpError(400, role === 'org' ? 'Enter the organization name.' : 'Enter your full name.', 'name'));
  if (!emailOk(email)) return sendError(res, httpError(400, 'Enter a valid email address.', 'email'));
  if (password.length < 8) return sendError(res, httpError(400, 'Use at least 8 characters.', 'pw'));
  if (role === 'org' && !str(b.officer)) return sendError(res, httpError(400, 'Enter the officer in charge.', 'officer'));
  if (role === 'student' && !str(b.studentNo)) return sendError(res, httpError(400, 'Enter your student ID.', 'sid'));

  bcrypt.hash(password, 10, function (err, passwordHash) {
    if (err) return sendError(res, err);

    const done = function (err, user) {
      if (err && err.code === 'ER_DUP_ENTRY') {
        const isStudentNo = /student_no/.test(err.message);
        return sendError(res, httpError(409, isStudentNo ? 'That student ID is already registered.' : 'An account with this email already exists.', isStudentNo ? 'sid' : 'email'));
      }
      if (err) return sendError(res, err);
      req.session.regenerate(function (err) {
        if (err) return sendError(res, err);
        req.session.user = user;
        res.status(201).json({ user: user });
      });
    };

    if (role === 'student') {
      User.createStudent({ name: name, email: email, passwordHash: passwordHash, studentNo: str(b.studentNo), program: str(b.program) || null }, done);
    } else {
      User.createOrganization({ name: name, email: email, passwordHash: passwordHash, type: str(b.type) || 'Community', officer: str(b.officer) }, done);
    }
  });
};

exports.login = function (req, res) {
  const email = str(req.body.email).toLowerCase();
  const password = String(req.body.password || '');
  const role = req.body.role === 'org' ? 'org' : 'student';
  const wrong = httpError(401, 'Email or password is incorrect for this account type.');

  User.findByEmail(email, role, function (err, row) {
    if (err) return sendError(res, err);
    if (!row) return sendError(res, wrong); //same message for unknown email and wrong password
    bcrypt.compare(password, row.password_hash, function (err, same) {
      if (err) return sendError(res, err);
      if (!same) return sendError(res, wrong);
      const user = role === 'student'
        ? { id: row.id, role: role, name: row.full_name, email: row.email, studentNo: row.student_no }
        : { id: row.id, role: role, name: row.org_name, email: row.email, orgId: row.org_id };
      req.session.regenerate(function (err) {
        if (err) return sendError(res, err);
        req.session.user = user;
        res.json({ user: user });
      });
    });
  });
};

exports.logout = function (req, res) {
  req.session.destroy(function () {
    res.json({ ok: true });
  });
};

exports.me = function (req, res) {
  res.json({ user: req.session.user || null });
};