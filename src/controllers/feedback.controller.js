'use strict';
const Feedback = require('../models/feedback.model');
const { httpError, sendError, str, localToday } = require('../helpers/util.helper');

exports.create = function (req, res) {
  const rating = parseInt(req.body.rating, 10);
  const comment = str(req.body.comment).slice(0, 1000);
  if (!(rating >= 1 && rating <= 5)) return sendError(res, httpError(400, 'Pick a star rating first.'));
  Feedback.create(req.params.id, req.session.user.id, rating, comment, localToday(), function (err) {
    if (err) return sendError(res, err);
    res.status(201).json({ ok: true });
  });
};  