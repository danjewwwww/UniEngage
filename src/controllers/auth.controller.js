const bcrypt=require('bcryptjs');
const users=require('../models/user.model'),orgs=require('../models/organization.model');
const {query}=require('../helpers/db.helper');
const {fail,need}=require('../helpers/util.helper');
const sign=(req,u)=>new Promise(ok=>req.session.regenerate(()=>{
  req.session.user={id:u.id,name:u.name,email:u.email,role:u.role,org:u.organization_id};ok(req.session.user)}));
exports.register=async(req,res)=>{
  const b=req.body,org=b.role==='organizer';
  need(b,['name','email','password',...(org?['position']:['student_id'])]);
  if(b.password.length<6)throw fail(400,'Password needs 6 or more characters');
  if(await users.byEmail(b.email))throw fail(409,'Email already registered');
  let orgId=null,isNew=false;
  if(org){
    if(b.organization_id){if(!await orgs.one(b.organization_id))throw fail(404,'Organization not found');orgId=b.organization_id}
    else{need(b,['organization_name','type']);
      if((await orgs.all()).some(o=>o.name.toLowerCase()===b.organization_name.trim().toLowerCase()))throw fail(409,'That organization is already listed');
      orgId=(await orgs.create({name:b.organization_name.trim(),type:b.type,listed:0})).insertId;isNew=true}
  }
  const u={name:b.name,email:b.email,password:await bcrypt.hash(b.password,10),role:org?'organizer':'student',
    student_id:org?null:b.student_id,position:org?b.position:null,organization_id:orgId};
  u.id=(await users.create(u)).insertId;
  if(isNew)await orgs.addMember({organization_id:orgId,name:b.name,role:b.position});
  res.status(201).json(await sign(req,u));
};
exports.login=async(req,res)=>{
  need(req.body,['email','password']);
  const u=await users.byEmail(req.body.email);
  if(!u||!await bcrypt.compare(String(req.body.password),u.password))throw fail(401,'Wrong email or password');
  res.json(await sign(req,u));
};
exports.me=async(req,res)=>{
  const b=req.body,s=req.session.user;
  if(s.role==='student')await query('UPDATE users SET student_id=?,program=?,year_level=? WHERE id=?',[b.id,b.program,b.year,s.id]);
  else{need(b,['name','position']);
    await query('UPDATE users SET name=?,position=? WHERE id=?',[b.name,b.position,s.id]);
    await query('UPDATE organizations SET type=? WHERE id=? AND listed=0',[b.type,s.org])}
  res.json({ok:true});
};
exports.logout=async(req,res)=>req.session.destroy(()=>res.json({ok:true}));
