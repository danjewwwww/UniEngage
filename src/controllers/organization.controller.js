'use strict';
const Organization = require('../models/organization.model');
const { httpError, sendError } = require('../helpers/util.helper');

//builds a controller for follow / unfollow / join / leave
function change(action) {
  return function (req, res) {
    Organization.exists(req.params.id, function (err, found) {
      if (err) return sendError(res, err);
      if (!found) return sendError(res, httpError(404, 'Organization not found.'));
      Organization[action](req.session.user.id, req.params.id, function (err) {
        if (err) return sendError(res, err);
        res.json({ ok: true });
      });
    });
  };
}

exports.follow = change('follow');
exports.unfollow = change('unfollow');
exports.join = change('join');
exports.leave = change('leave');