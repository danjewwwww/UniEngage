const express = require('express');
const router = express.Router();
const activityController = require('../controllers/activity.controller');
const registrationController = require('../controllers/registration.controller');
const feedbackController = require('../controllers/feedback.controller');
const { requireRole } = require('../middleware/auth.middleware');

const org = requireRole('org');
const student = requireRole('student');

// Organization: create an activity
router.post('/', org, activityController.create);
// Organization: update an activity with id
router.put('/:id', org, activityController.update);
// Organization: participants and feedback of an activity
router.get('/:id/manage', org, activityController.manage);
// Organization: remove a participant
router.delete('/:id/participants/:studentId', org, activityController.removeParticipant);

// Student: register for an activity
router.post('/:id/register', student, registrationController.create);
// Student: cancel registration
router.delete('/:id/register', student, registrationController.delete);
// Student: give feedback after attending
router.post('/:id/feedback', student, feedbackController.create);

module.exports = router;