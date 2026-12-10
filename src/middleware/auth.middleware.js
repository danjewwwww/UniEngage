exports.login=(req,res,next)=>req.session.user?next():res.status(401).json({error:'Log in first'});
exports.role=r=>[exports.login,(req,res,next)=>req.session.user.role===r?next():res.status(403).json({error:`For ${r} accounts only`})];
