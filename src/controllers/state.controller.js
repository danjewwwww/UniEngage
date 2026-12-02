'use strict';
const Activity = require('../models/activity.model');
const Organization = require('../models/organization.model');
const Feedback = require('../models/feedback.model');
const { sendError } = require('../helpers/util.helper');

//everything the front end needs after login or a page refresh
exports.get = function (req, res) {
  const user = req.session.user;
  const studentId = user.role === 'student' ? user.id : 0;

  Activity.findAll(studentId, function (err, activities) {
    if (err) return sendError(res, err);
    Organization.findAll(studentId, function (err, orgs) {
      if (err) return sendError(res, err);
      if (!studentId) return res.json({ user: user, activities: activities, orgs: orgs, myFeedback: {} });
      Feedback.findByStudent(studentId, function (err, myFeedback) {
        if (err) return sendError(res, err);
        res.json({ user: user, activities: activities, orgs: orgs, myFeedback: myFeedback });
      });
    });
  });
};