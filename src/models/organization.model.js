const {query}=require('../helpers/db.helper');
exports.all=()=>query(`SELECT o.*,(SELECT COUNT(*) FROM follows f WHERE f.organization_id=o.id) followers,
 (SELECT email FROM users u WHERE u.organization_id=o.id LIMIT 1) email FROM organizations o ORDER BY o.id`);
exports.one=async id=>(await query('SELECT * FROM organizations WHERE id=?',[id]))[0];
exports.create=d=>query('INSERT INTO organizations SET ?',[d]);
exports.update=(id,d)=>query('UPDATE organizations SET ? WHERE id=?',[d,id]);
exports.members=id=>query('SELECT id,name,role FROM organizers WHERE organization_id=?',[id]);
exports.addMember=d=>query('INSERT INTO organizers SET ?',[d]);
exports.removeMember=(id,org)=>query('DELETE FROM organizers WHERE id=? AND organization_id=?',[id,org]);
exports.follow=(u,o)=>query('INSERT IGNORE INTO follows VALUES (?,?)',[u,o]);
exports.unfollow=(u,o)=>query('DELETE FROM follows WHERE user_id=? AND organization_id=?',[u,o]);
exports.follows=u=>query('SELECT organization_id FROM follows WHERE user_id=?',[u]);
