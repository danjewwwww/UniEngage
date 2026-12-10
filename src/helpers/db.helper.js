const mysql=require('mysql');
const pool=mysql.createPool(require('../../config/db.config'));
exports.query=(sql,args=[])=>new Promise((ok,no)=>pool.query(sql,args,(e,r)=>e?no(e):ok(r)));
