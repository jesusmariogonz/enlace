const LINES=["¡Buenas tardes! Soy doña Rosa. Soy un personaje ficticio, pero mi historia le pasa a mucha gente.", "Vivo en San Cristóbal Texcalucan. Tengo diabetes tipo 2, y me amputaron un pie por complicaciones en la circulación y la cicatrización.", "No cuento con ninguna ayuda. Necesito surtir mi tratamiento, pero ir hasta el centro de Huixquilucan solo para gestionar mi receta es muy difícil.", "Mi necesidad existe, pero no tiene folio ni registro. Nadie la ha visto todavía.", "Hasta que una brigada comunitaria me visitó y registró mi caso, aun sin internet.", "COMUNIA lo ordenó y lo comparó con otros reportes parecidos. No me prometió nada que no pudiera cumplir.", "Una persona del DIF puede revisarlo y decidir. La inteligencia artificial prepara; las personas deciden.", "Esta es la historia que le voy a mostrar. Véala usted mismo."];
const MODEL=process.env.TTS_MODEL||'google/gemini-3.8-flash-tts';
const VOICE=process.env.TTS_VOICE||'Gacrux';
const STYLE='Voz de una mujer mexicana de unos 75 años: madura, cálida, pausada, un poco cansada y muy cercana, con acento mexicano natural.';
module.exports=async(req,res)=>{
  res.setHeader('access-control-allow-origin','*');
  const q=req.query||{};const i=parseInt(q.i,10);
  if(!(i>=0&&i<LINES.length))return res.status(400).json({error:'i debe ser 0-7'});
  const model=String(q.model||MODEL),voice=String(q.voice||VOICE);
  try{
    const {generateSpeech}=await import('ai');
    const st=q.style?String(q.style).slice(0,300):undefined; // sin estilo por defecto: Gemini lo leia en voz alta
    const o={model,text:LINES[i],voice};if(st)o.instructions=st;if(q.speed)o.speed=parseFloat(q.speed);
    const r=await generateSpeech(o);
    const buf=Buffer.from(r.audio.uint8Array);
    res.setHeader('content-type',r.audio.mediaType||'audio/mpeg');
    res.setHeader('cache-control','public, max-age=86400, s-maxage=31536000, immutable');
    res.status(200).send(buf);
  }catch(e){res.setHeader('cache-control','no-store');res.status(502).json({error:String(e&&e.message||e).slice(0,400),model,voice})}
};
