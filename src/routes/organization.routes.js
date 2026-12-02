const express = require('express');
const router = express.Router();
const organizationController = require('../controllers/organization.controller');
const { requireRole } = require('../middleware/auth.middleware');

const student = requireRole('student');

// Follow / unfollow an organization
router.post('/:id/follow', student, organizationController.follow);
router.delete('/:id/follow', student, organizationController.unfollow);
// Join / leave an organization
router.post('/:id/join', student, organizationController.join);
router.delete('/:id/join', student, organizationController.leave);

module.exports = router;