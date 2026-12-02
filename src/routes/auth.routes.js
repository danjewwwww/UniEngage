const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');

// Register a student or organization
router.post('/register', authController.register);
// Log in
router.post('/login', authController.login);
// Log out
router.post('/logout', authController.logout);
// Who is logged in
router.get('/me', authController.me);

module.exports = router;