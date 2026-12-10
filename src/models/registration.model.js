const {query}=require('../helpers/db.helper');
// single statement, so the limit is checked as the row is inserted
exports.add=(user,activity)=>query(`INSERT INTO registrations (user_id,activity_id)
 SELECT ?,a.id FROM activities a WHERE a.id=? AND a.event_date>=CURDATE()
 AND (SELECT COUNT(*) FROM registrations r WHERE r.activity_id=a.id)<a.seats`,[user,activity]);
exports.remove=(user,activity)=>query('DELETE FROM registrations WHERE user_id=? AND activity_id=?',[user,activity]);
exports.has=async(user,activity)=>!!(await query('SELECT 1 FROM registrations WHERE user_id=? AND activity_id=?',[user,activity]))[0];
exports.mine=user=>query(`SELECT a.id,a.title,a.event_date,a.start_time,a.venue,a.event_date<CURDATE() past,
 DATEDIFF(a.event_date,CURDATE()) days FROM registrations r JOIN activities a ON a.id=r.activity_id WHERE r.user_id=? ORDER BY a.event_date`,[user]);
exports.participants=activity=>query('SELECT u.id,u.name,u.student_id,u.email FROM registrations r JOIN users u ON u.id=r.user_id WHERE r.activity_id=?',[activity]);
