'use strict';
const dbConn = require('../../config/db.config');

var Organization = {};

//query all organizations, with member count and whether this student follows / joined
Organization.findAll = function (studentId, result) {
  const sql = `SELECT o.id, o.name, o.type, o.description,
                      o.base_members + (SELECT COUNT(*) FROM org_members m WHERE m.org_id = o.id) AS members,
                      EXISTS(SELECT 1 FROM org_follows f WHERE f.org_id = o.id AND f.student_id = ?) AS following,
                      EXISTS(SELECT 1 FROM org_members m WHERE m.org_id = o.id AND m.student_id = ?) AS joined
               FROM organizations o ORDER BY o.name`;
  dbConn.query(sql, [studentId, studentId], function (err, res) {
    if (err) {
      console.log('error: ', err);
      result(err, null);
    } else {
      result(null, res.map(function (o) {
        return Object.assign({}, o, { members: Number(o.members), following: !!o.following, joined: !!o.joined });
      }));
    }
  });
};

Organization.exists = function (id, result) {
  dbConn.query('SELECT id FROM organizations WHERE id = ?', [id], function (err, res) {
    if (err) return result(err, null);
    result(null, res.length > 0);
  });
};

Organization.follow = function (studentId, orgId, result) {
  dbConn.query('INSERT IGNORE INTO org_follows (student_id, org_id) VALUES (?,?)', [studentId, orgId], result);
};

Organization.unfollow = function (studentId, orgId, result) {
  dbConn.query('DELETE FROM org_follows WHERE student_id = ? AND org_id = ?', [studentId, orgId], result);
};

//joining an organization also follows it
Organization.join = function (studentId, orgId, result) {
  dbConn.query('INSERT IGNORE INTO org_members (student_id, org_id) VALUES (?,?)', [studentId, orgId], function (err) {
    if (err) return result(err);
    Organization.follow(studentId, orgId, result);
  });
};

Organization.leave = function (studentId, orgId, result) {
  dbConn.query('DELETE FROM org_members WHERE student_id = ? AND org_id = ?', [studentId, orgId], result);
};

module.exports = Organization;