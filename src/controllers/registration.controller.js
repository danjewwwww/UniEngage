const regs=require('../models/registration.model'),{owned}=require('./activity.controller');
const {fail}=require('../helpers/util.helper');
exports.join=async(req,res)=>{
  const u=req.session.user.id,id=req.params.id;
  if(await regs.has(u,id))throw fail(409,'Already registered');
  if(!(await regs.add(u,id)).affectedRows)throw fail(409,'Event is full, ended, or missing');
  res.status(201).json({ok:true});
};
exports.cancel=async(req,res)=>{await regs.remove(req.session.user.id,req.params.id);res.json({ok:true})};
exports.participants=async(req,res)=>res.json(await regs.participants((await owned(req)).id));
exports.kick=async(req,res)=>{await regs.remove(req.params.user,(await owned(req)).id);res.json({ok:true})};
