'use strict';
const Registration = require('../models/registration.model');
const { sendError, localToday } = require('../helpers/util.helper');

exports.create = function (req, res) {
  Registration.create(req.params.id, req.session.user.id, localToday(), function (err) {
    if (err) return sendError(res, err);
    res.status(201).json({ ok: true });
  });
};

exports.delete = function (req, res) {
  Registration.delete(req.params.id, req.session.user.id, function (err) {
    if (err) return sendError(res, err);
    res.json({ ok: true });
  });
};