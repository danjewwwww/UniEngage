const acts=require('../models/activity.model'),orgs=require('../models/organization.model'),regs=require('../models/registration.model');
const {query}=require('../helpers/db.helper');
exports.get=async(req,res)=>{
  const s=req.session.user;
  const me=(await query('SELECT id,name,email,role,student_id,position,program,year_level,organization_id org FROM users WHERE id=?',[s.id]))[0];
  const own=(sql)=>me.role==='organizer'?query(sql,[me.org]):[];
  const mine=await regs.mine(me.id);
  res.json({me,activities:await acts.all(),organizations:await orgs.all(),organizers:await query('SELECT * FROM organizers ORDER BY id'),
    registrations:mine,follows:(await orgs.follows(me.id)).map(f=>f.organization_id),
    myFeedback:await query('SELECT activity_id,rating,comment FROM feedback WHERE user_id=?',[me.id]),
    participants:await own('SELECT r.activity_id,u.id,u.name,u.student_id,u.email FROM registrations r JOIN users u ON u.id=r.user_id JOIN activities a ON a.id=r.activity_id WHERE a.organization_id=?'),
    feedback:await own('SELECT f.activity_id,f.rating,f.comment,u.name FROM feedback f JOIN users u ON u.id=f.user_id JOIN activities a ON a.id=f.activity_id WHERE a.organization_id=?')});
};
