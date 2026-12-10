const {query}=require('../helpers/db.helper');
exports.byEmail=async e=>(await query('SELECT * FROM users WHERE email=?',[e]))[0];
exports.create=u=>query('INSERT INTO users SET ?',[u]);
