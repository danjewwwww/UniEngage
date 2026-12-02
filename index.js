'use strict';
const path = require('path');
const express = require('express');
const session = require('express-session');
require('./config/db.config'); // connects to MySQL and prints "Database Connected!"

const app = express();
const port = process.env.PORT || 3000;

// parse JSON request bodies
app.use(express.json({ limit: '50kb' }));

// keep users logged in with a session cookie
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'change-this-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 8 },
  })
);

// Require routes
const authRoutes = require('./src/routes/auth.routes');
const stateRoutes = require('./src/routes/state.routes');
const activityRoutes = require('./src/routes/activity.routes');
const organizationRoutes = require('./src/routes/organization.routes');

// using as middleware
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/state', stateRoutes);
app.use('/api/v1/activities', activityRoutes);
app.use('/api/v1/organizations', organizationRoutes);

// the front end (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, 'public')));

// unknown API routes
app.use('/api', function (req, res) {
  res.status(404).json({ error: 'Not found.' });
});

// listen for requests
app.listen(port, () => {
  console.log(`Server is listening on port ${port}`);
});