'use strict';
const path = require('path');
const express = require('express');
const session = require('express-session');
require('./config/db.config');

const app = express();
const port = process.env.PORT || 3000;

app.set('trust proxy', 1);

app.use(express.json({ limit: '50kb' }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'change-this-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 8 },
  })
);

const authRoutes = require('./src/routes/auth.routes');
const stateRoutes = require('./src/routes/state.routes');
const activityRoutes = require('./src/routes/activity.routes');
const organizationRoutes = require('./src/routes/organization.routes');

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/state', stateRoutes);
app.use('/api/v1/activities', activityRoutes);
app.use('/api/v1/organizations', organizationRoutes);

app.use(express.static(path.join(__dirname, 'public')));

app.use('/api', function (req, res) {
  res.status(404).json({ error: 'Not found.' });
});

app.listen(port, () => {
  console.log(`Server is listening on port ${port}`);
});