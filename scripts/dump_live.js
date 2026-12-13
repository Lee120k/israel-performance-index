// Prints live data.js series and metadata as JSON (used by build_observations.py).
const fs=require('fs');const src=fs.readFileSync(require('path').join(__dirname,'..','data.js'),'utf8');
const f=new Function(src+';return {data,metricMeta};');const {data,metricMeta}=f();
const seen=new Map();for(const m of data){if(!m[2].length)continue;const prev=seen.get(m[0]);if(!prev||m[2].length>prev[2].length)seen.set(m[0],m);}
process.stdout.write(JSON.stringify({series:[...seen.values()].map(m=>({name:m[0],start:m[1],values:m[2],unit:m[3],meta:metricMeta[m[0]]||null}))}));
