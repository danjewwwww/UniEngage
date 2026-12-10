const {query}=require('../helpers/db.helper');
const base=`SELECT a.*,o.name organization,(SELECT COUNT(*) FROM registrations r WHERE r.activity_id=a.id) taken,
 a.event_date<CURDATE() past FROM activities a JOIN organizations o ON o.id=a.organization_id`;
exports.all=()=>query(base+' ORDER BY event_date,start_time');
exports.one=async id=>(await query(base+' WHERE a.id=?',[id]))[0];
exports.create=d=>query('INSERT INTO activities SET ?',[d]);
exports.update=(id,d)=>query('UPDATE activities SET ? WHERE id=?',[d,id]);
exports.remove=id=>query('DELETE FROM activities WHERE id=?',[id]);
