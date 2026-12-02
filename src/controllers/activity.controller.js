'use strict';
const Activity = require('../models/activity.model');
const Registration = require('../models/registration.model');
const { httpError, sendError, str, localToday } = require('../helpers/util.helper');

const CATEGORIES = ['curriculum', 'cocurricular', 'social', 'seminar', 'workshop', 'cultural', 'competition'];

//returns { error } or { value } so the controller can stop on the first problem
function validate(b, isNew) {
  const a = {
    title: str(b.title),
    category: b.category,
    date: str(b.date),
    time: str(b.time) || '09:00',
    venue: str(b.venue),
    description: str(b.description),
    capacity: parseInt(b.capacity, 10),
  };
  if (!a.title) return { error: httpError(400, 'Give the activity a title.', 't') };
  if (a.title.length > 200) return { error: httpError(400, 'Title is too long.', 't') };
  if (CATEGORIES.indexOf(a.category) === -1) return { error: httpError(400, 'Pick a category.', 'cat') };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date)) return { error: httpError(400, 'Pick a date.', 'date') };
  if (isNew && a.date < localToday()) return { error: httpError(400, 'Choose today or a later date.', 'date') };
  if (!/^\d{2}:\d{2}$/.test(a.time)) return { error: httpError(400, 'Enter a valid start time.', 'time') };
  if (!a.venue) return { error: httpError(400, 'Enter the venue.', 'venue') };
  if (!a.description) return { error: httpError(400, 'Add a short description.', 'desc') };
  if (!(a.capacity >= 1)) return { error: httpError(400, 'Enter a limit of 1 or more.', 'cap') };
  return { value: a };
}

const notFound = httpError(404, 'Activity not found.');

exports.create = function (req, res) {
  const v = validate(req.body, true);
  if (v.error) return sendError(res, v.error);
  Activity.create(req.session.user.orgId, v.value, function (err, id) {
    if (err) return sendError(res, err);
    res.status(201).json({ id: id });
  });
};

exports.update = function (req, res) {
  const id = req.params.id;
  Activity.findOwned(id, req.session.user.id, function (err, found) {
    if (err) return sendError(res, err);
    if (!found) return sendError(res, notFound);
    const v = validate(req.body, false);
    if (v.error) return sendError(res, v.error);
    Activity.countRegistrations(id, function (err, n) {
      if (err) return sendError(res, err);
      if (v.value.capacity < n) return sendError(res, httpError(400, n + ' students are already registered.', 'cap'));
      Activity.update(id, v.value, function (err) {
        if (err) return sendError(res, err);
        res.json({ ok: true });
      });
    });
  });
};

//participants and feedback for the organization that owns the activity
exports.manage = function (req, res) {
  const id = req.params.id;
  Activity.findOwned(id, req.session.user.id, function (err, found) {
    if (err) return sendError(res, err);
    if (!found) return sendError(res, notFound);
    Activity.participants(id, function (err, participants) {
      if (err) return sendError(res, err);
      Activity.feedback(id, function (err, feedback) {
        if (err) return sendError(res, err);
        res.json({ participants: participants, feedback: feedback });
      });
    });
  });
};

exports.removeParticipant = function (req, res) {
  const id = req.params.id;
  Activity.findOwned(id, req.session.user.id, function (err, found) {
    if (err) return sendError(res, err);
    if (!found) return sendError(res, notFound);
    Registration.delete(id, req.params.studentId, function (err) {
      if (err) return sendError(res, err);
      res.json({ ok: true });
    });
  });
};