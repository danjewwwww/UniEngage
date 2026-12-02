'use strict';

exports.requireAuth = function (req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'Please log in.' });
  next();
};

//role is 'student' or 'org'
exports.requireRole = function (role) {
  return function (req, res, next) {
    if (!req.session.user || req.session.user.role !== role) {
      return res.status(403).json({ error: 'You do not have access to this.' });
    }
    next();
  };
};