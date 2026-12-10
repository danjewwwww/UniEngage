const {query}=require('../helpers/db.helper');
exports.add=d=>query('INSERT INTO feedback SET ?',[d]);
exports.list=activity=>query('SELECT f.rating,f.comment,u.name FROM feedback f JOIN users u ON u.id=f.user_id WHERE f.activity_id=?',[activity]);
