const express=require('express'),session=require('express-session');
const app=express();
app.use(express.json());
app.use(session({secret:process.env.SESSION_SECRET||'change-this-secret',resave:false,saveUninitialized:false,
  cookie:{httpOnly:true,sameSite:'lax',maxAge:864e5}}));
app.use(express.static(require('path').join(__dirname,'public')));
app.use('/api',require('./src/routes'));
app.use((e,req,res,next)=>{if(!e.status)console.error(e);res.status(e.status||500).json({error:e.status?e.message:'Server error'})});
require('./src/helpers/db.helper').query('SELECT 1').then(()=>console.log('Database Connected!')).catch(e=>console.error(e.message));
const port=process.env.PORT||3000;
app.listen(port,()=>console.log('Server is listening on port '+port));
