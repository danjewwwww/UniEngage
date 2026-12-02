const express = require('express');
const router = express.Router();
const stateController = require('../controllers/state.controller');
const { requireAuth } = require('../middleware/auth.middleware');

// Retrieve activities, organizations and my feedback in one request
router.get('/', requireAuth, stateController.get);

module.exports = router;