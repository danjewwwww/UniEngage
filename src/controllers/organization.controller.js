const orgs=require('../models/organization.model');
const {query}=require('../helpers/db.helper');
const {fail,need}=require('../helpers/util.helper');
const own=async req=>{
  const o=await orgs.one(req.session.user.org);
  if(o.listed)throw fail(403,'Listed organizations have preset organizers');
  return o;
};
exports.list=async(req,res)=>res.json(await orgs.all());
exports.members=async(req,res)=>res.json(await orgs.members(req.params.id));
exports.update=async(req,res)=>{
  const d={};for(const k of ['tagline','about','vision','mission','office','link','contact'])if(k in req.body)d[k]=req.body[k];
  if(!Object.keys(d).length)throw fail(400,'Nothing to update');
  await orgs.update(req.session.user.org,d);res.json(await orgs.one(req.session.user.org));
};
exports.addMember=async(req,res)=>{need(req.body,['name','role']);const o=await own(req);
  await orgs.addMember({organization_id:o.id,name:req.body.name,role:req.body.role});res.status(201).json(await orgs.members(o.id))};
exports.removeMember=async(req,res)=>{const o=await own(req);await orgs.removeMember(req.params.member,o.id);res.json(await orgs.members(o.id))};
exports.editMember=async(req,res)=>{need(req.body,['name','role']);const o=await own(req);
  const old=(await orgs.members(o.id)).find(m=>m.id===Number(req.params.member));
  if(!old)throw fail(404,'Organizer not found');
  await query('UPDATE organizers SET name=?,role=? WHERE id=?',[req.body.name,req.body.role,old.id]);
  await query('UPDATE activities SET crew=REPLACE(crew,?,?) WHERE organization_id=?',[JSON.stringify(old.name),JSON.stringify(req.body.name),o.id]);
  res.json(await orgs.members(o.id))};
exports.follow=async(req,res)=>{await orgs.follow(req.session.user.id,req.params.id);res.json({ok:true})};
exports.unfollow=async(req,res)=>{await orgs.unfollow(req.session.user.id,req.params.id);res.json({ok:true})};
