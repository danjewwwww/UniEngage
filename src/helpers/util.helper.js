'use strict';

//plain object used to pass an HTTP error from a model to a controller
exports.httpError = function (status, message, field) {
  return { status: status, message: message, field: field };
};

exports.sendError = function (res, err) {
  if (err && err.status) {
    return res.status(err.status).json({ error: err.message, field: err.field });
  }
  console.log('error: ', err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
};

exports.str = function (v) {
  return typeof v === 'string' ? v.trim() : '';
};

exports.emailOk = function (e) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
};

//today as YYYY-MM-DD in the server's local time
exports.localToday = function () {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
};