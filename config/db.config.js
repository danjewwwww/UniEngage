const host=(process.env.DB_HOST||'127.0.0.1').trim();
const ssl=process.env.DB_SSL==='true'||/tidbcloud\.com$/i.test(host);
module.exports={host,port:process.env.DB_PORT||3306,user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||'',
  database:process.env.DB_NAME||'uniengage',dateStrings:true,ssl:ssl?{minVersion:'TLSv1.2',rejectUnauthorized:true}:undefined};
