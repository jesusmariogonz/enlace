const FREE='nvidia/nemotron-3.5-lightning-free';
const MODELS=[process.env.AI_MODEL||'anthropic/claude-haiku-5.5',FREE]; // si Haiku falla (403/401) se recuerda 10 min y se usa el gratuito
const bad={};
async function call(model,prompt,token,signal){
  const r=await fetch('https://ai-gateway.vercel.sh/v1/chat/completions',{method:'POST',signal,
    headers:{'content-type':'application/json',authorization:'Bearer '+token,'x-vercel-oidc-token':token},
    body:JSON.stringify({model,messages:[{role:'user',content:prompt}],temperature:0.4,max_tokens:model===FREE?2500:1200,reasoning_effort:'low',reasoning:{effort:'low',exclude:true}})});
  if(!r.ok){let d='';try{d=(await r.text()).slice(0,200)}catch(e){}throw new Error(model+' '+r.status+' '+d)}
  const j=await r.json();const t=j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content;
  if(!t)throw new Error('vacio');return t;
}
module.exports=async(req,res)=>{
  res.setHeader('cache-control','no-store');res.setHeader('access-control-allow-origin','*');res.setHeader('access-control-allow-methods','GET,POST,OPTIONS');res.setHeader('access-control-allow-headers','content-type');if(req.method==='OPTIONS')return res.status(204).end();
  if(req.method!=='GET'&&req.method!=='POST')return res.status(405).json({error:'metodo'});
  let prompt='Responde solo la palabra OK';if(req.method==='GET'&&req.query&&req.query.q)prompt=String(req.query.q).slice(0,3000);
  if(req.method==='POST'){try{const b=typeof req.body==='string'?JSON.parse(req.body):req.body;prompt=String(b&&b.prompt||'').slice(0,12000)}catch(e){return res.status(400).json({error:'json'})}
    if(!prompt)return res.status(400).json({error:'prompt'})}
  const token=process.env.AI_GATEWAY_API_KEY||req.headers['x-vercel-oidc-token']||process.env.VERCEL_OIDC_TOKEN;
  if(!token)return res.status(503).json({error:'sin credencial'});
  const t0=Date.now();let err;const fails=[];
  for(const m of MODELS){
    if(bad[m]&&Date.now()-bad[m]<600000)continue; // modelo bloqueado: no gastar tiempo reintentando
    const ac=new AbortController(),to=setTimeout(()=>ac.abort(),m===FREE?40000:15000);
    try{const text=await call(m,prompt,token,ac.signal);clearTimeout(to);return res.status(200).json({text,model:m,ms:Date.now()-t0,fails})}
    catch(e){clearTimeout(to);err=e;fails.push(String(e.message).slice(0,260));if(/ 40[0-3]/.test(String(e.message)))bad[m]=Date.now()}
  }
  res.status(502).json({error:String(err&&err.message||'fallo')});
};
