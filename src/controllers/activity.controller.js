const acts=require('../models/activity.model');
const {fail,need}=require('../helpers/util.helper');
const keys=['title','category','event_date','start_time','end_time','venue','description','seats'];
exports.owned=async req=>{
  const a=await acts.one(req.params.id);
  if(!a)throw fail(404,'Activity not found');
  if(a.organization_id!==req.session.user.org)throw fail(403,'Not your organization');
  return a;
};
const read=async b=>{
  need(b,keys);
  const d=Object.fromEntries(keys.map(k=>[k,b[k]]));d.seats=Number(d.seats);d.crew=b.crew||null;
  if(!Number.isInteger(d.seats)||d.seats<1)throw fail(400,'seats must be a whole number of at least 1');
  if(d.end_time<=d.start_time)throw fail(400,'End time must be after start time');
  const today=new Date().toLocaleDateString('en-CA');
  if(d.event_date<today)throw fail(400,'Choose a date today or later');
  return d;
};
exports.list=async(req,res)=>res.json(await acts.all());
exports.show=async(req,res)=>{const a=await acts.one(req.params.id);if(!a)throw fail(404,'Activity not found');res.json(a)};
exports.create=async(req,res)=>{const r=await acts.create({...await read(req.body),organization_id:req.session.user.org});res.status(201).json(await acts.one(r.insertId))};
exports.update=async(req,res)=>{
  const a=await exports.owned(req);
  if(a.past)throw fail(400,'Only upcoming events can be edited');
  const d=await read(req.body);
  if(d.seats<a.taken)throw fail(400,`Limit cannot be below ${a.taken} sign-ups`);
  await acts.update(a.id,d);res.json(await acts.one(a.id));
};
exports.remove=async(req,res)=>{await acts.remove((await exports.owned(req)).id);res.json({ok:true})};
