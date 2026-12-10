const fb=require('../models/feedback.model'),regs=require('../models/registration.model'),acts=require('../models/activity.model');
const {owned}=require('./activity.controller'),{fail}=require('../helpers/util.helper');
exports.add=async(req,res)=>{
  const u=req.session.user.id,a=await acts.one(req.params.id),rating=Number(req.body.rating);
  if(!a||!a.past||!await regs.has(u,a.id))throw fail(403,'You can only rate events you attended');
  if(![1,2,3,4,5].includes(rating))throw fail(400,'rating must be 1 to 5');
  await fb.add({user_id:u,activity_id:a.id,rating,comment:String(req.body.comment||'').slice(0,500)})
    .catch(e=>{throw e.code==='ER_DUP_ENTRY'?fail(409,'Feedback already sent'):e});
  res.status(201).json({ok:true});
};
exports.list=async(req,res)=>res.json(await fb.list((await owned(req)).id));
