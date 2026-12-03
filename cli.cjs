#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),CIQ=require('./dist/engine.js');
const args=process.argv.slice(2),get=k=>args[args.indexOf(k)+1];
if(!args.includes('--input')){console.log('CIQ IR-P 1.4\nnode cli.cjs --input examples/profil_B.json --output ergebnis.json\nnode cli.cjs --input examples/40_Eri_B_z_g.json --output ergebnis.json');process.exit(0);}
try{
  const raw=fs.readFileSync(get('--input'),'utf8'),result=CIQ.run(JSON.parse(raw));
  result.input_sha256=crypto.createHash('sha256').update(raw).digest('hex');
  const text=JSON.stringify(result,null,2);if(args.includes('--output'))fs.writeFileSync(get('--output'),text);else console.log(text);
  console.error(JSON.stringify({status:result.status,GM:result.estimate.GM_m3_s2,M:result.estimate.M_kg,radii:result.surfaces.map(s=>({case:s.case_id,R_m:s.R_m})),mc:result.monte_carlo}));
  process.exitCode=['PRUEFUNG_FEHLGESCHLAGEN','UNSTABIL'].includes(result.status)?2:0;
}catch(e){console.error(JSON.stringify({status:'NICHT_AUSWERTBAR',code:e.code||'EINGABE',message:e.message}));process.exitCode=1;}
