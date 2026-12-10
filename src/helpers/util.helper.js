exports.fail=(status,message)=>Object.assign(new Error(message),{status});
exports.wrap=fn=>(req,res,next)=>fn(req,res,next).catch(next);
exports.need=(body,keys)=>{for(const k of keys)if(!String((body||{})[k]??'').trim())throw exports.fail(400,`${k} is required`)};
