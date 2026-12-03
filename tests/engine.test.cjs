'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const E=require('../dist/engine.js');const clone=x=>JSON.parse(JSON.stringify(x));
const root=path.join(__dirname,'..');let passed=0;const checks=[];
function test(name,fn){try{fn();checks.push({name,passed:true});passed++;}catch(e){checks.push({name,passed:false,message:e.message});console.error(name,e);}}
function near(a,b,t=2e-10){assert.ok(Math.abs(a/b-1)<t,`${a} != ${b}`);}
const fixtures=['A','B','C'].map(id=>JSON.parse(fs.readFileSync(path.join(root,'examples',`profil_${id}.json`))));
for(let i=0;i<fixtures.length;i++){
 const d=clone(fixtures[i]);d.settings.samples=0;const r=E.run(d);const rs=[1000,2000,4000][i];
 test(`Profil ${i} Status`,()=>assert.equal(r.status,'SYNTHETISCH_BESTANDEN'));
 test(`Profil ${i} rs`,()=>near(r.estimate.rs_m,rs));
 test(`Profil ${i} GM`,()=>near(r.estimate.GM_m3_s2,E.C**2*rs/2));
 test(`Profil ${i} M`,()=>near(r.estimate.M_kg,E.C**2*rs/(2*d.settings.g_si)));
 for(let j=0;j<5;j++){
  const s=r.surfaces[j],R=[5000,10000,20000,50000,100000][j];
  test(`Profil ${i} Radius ${j}`,()=>near(s.R_m,R));
  test(`Profil ${i} Dichte ${j}`,()=>near(s.rho_kg_m3,3*r.estimate.M_kg/(4*Math.PI*R**3)));
  test(`Profil ${i} Rückspektrum ${j}`,()=>near(E.zFrom(rs,s.R_m),s.z));
 }
}
const base=clone(fixtures[1]);base.settings.samples=0;
test('Kein G: GM und R bleiben bestimmt',()=>{const d=clone(base);d.settings.g_si=null;const r=E.run(d);assert.equal(r.estimate.M_kg,null);assert.equal(r.surfaces[1].rho_kg_m3,null);near(r.surfaces[1].R_m,10000);});
test('G verdoppelt nur die nachgelagerte Masse',()=>{const a=E.run(base),d=clone(base);d.settings.g_si*=2;const b=E.run(d);near(b.estimate.M_kg/a.estimate.M_kg,.5);assert.equal(a.surfaces[1].R_m,b.surfaces[1].R_m);});
test('Zielmasse wird zurückgewiesen',()=>assert.throws(()=>E.run({...base,mass_kg:1}),/Zielmasse/));
test('Datentyp-Zeichenkette kann keine synthetische Freigabe erzeugen',()=>assert.throws(()=>E.run({...base,synthetic:'false'}),/ausdrücklich/));
test('Körperradius wird zurückgewiesen',()=>{const d=clone(base);d.surface[0].R_m=10000;assert.throws(()=>E.run(d),/keine Spektral/);});
test('Kontrollwerte nicht im Inversionsschema',()=>assert.throws(()=>E.run({...base,comparisons:[]}),/Kontrollwerte/));
test('Eine falsche Linie wird erkannt',()=>{const d=clone(base);d.surface[1].lambda_B_m=Number(d.surface[1].lambda_B_m)*1.0001;assert.equal(E.run(d).status,'PRUEFUNG_FEHLGESCHLAGEN');});
test('Gemeinsamer Fehler bleibt bei D21 unsichtbar',()=>{const d=clone(base);d.surface=d.surface.filter(x=>x.case_id==='B5');d.surface.forEach(x=>x.lambda_B_m=Number(x.lambda_B_m)*1.0001);const r=E.run(d);assert.ok(r.diagnostics.filter(x=>x.id.startsWith('D21')).every(x=>x.passed));near(r.surfaces[0].R_m,99029.6549358);});
test('Fehler an einem räumlichen Punkt',()=>{const d=clone(base);d.profile.filter(x=>x.r_m==='180000').forEach(x=>x.lambda_B_m=Number(x.lambda_B_m)*1.0001);assert.equal(E.run(d).status,'PRUEFUNG_FEHLGESCHLAGEN');});
test('Gleiche Steigung mit falschem Achsenabschnitt',()=>{const d=clone(base);d.profile.forEach(x=>{const z=Number(x.lambda_B_m)/Number(x.lambda_A_m)-1;const N2=4*Math.PI/E.q(z)+10;const q=4*Math.PI/N2; x.lambda_B_m=Number(x.lambda_A_m)/Math.sqrt(1-q);});assert.equal(E.run(d).status,'PRUEFUNG_FEHLGESCHLAGEN');});
test('Ein Oberflächenpunkt bestimmt M und R nicht',()=>{const d=clone(base);d.profile=[];assert.throws(()=>E.run(d),e=>e.code==='NICHT_IDENTIFIZIERBAR');});
test('Negative Rotverschiebung',()=>{const d=clone(base);d.surface[0].lambda_B_m='0.000000001';assert.throws(()=>E.run(d));});
test('Doppelte Linie',()=>{const d=clone(base);d.surface.push(d.surface[0]);assert.throws(()=>E.run(d),/Doppelte/);});
test('Falscher Empfängerbereich',()=>{const d=clone(base);d.metadata.receiver='finite';d.metadata.receiver_radius_m=200000;assert.throws(()=>E.run(d));});
test('Endlicher Empfänger korrekt invertiert',()=>{const d=clone(base);d.metadata.receiver='finite';d.metadata.receiver_radius_m=1000000;d.profile.forEach(x=>x.lambda_B_m=Number(x.lambda_A_m)*(1+E.zFrom(2000,Number(x.r_m),1000000)));d.surface.forEach(x=>{const R=[5000,10000,20000,50000,100000][Number(x.case_id.at(-1))-1];x.lambda_B_m=Number(x.lambda_A_m)*(1+E.zFrom(2000,R,1000000));});const r=E.run(d);assert.equal(r.status,'SYNTHETISCH_BESTANDEN');near(r.estimate.rs_m,2000);near(r.surfaces[3].R_m,50000);});
test('CSV Anführungszeichen und Dezimalkomma',()=>{const a=E.parseCSV('line_id;z;sigma_z;source\n"H;a";0,001;0,00001;"Test; Quelle"');assert.equal(a[0].line_id,'H;a');assert.equal(a[0].z,'0.001');});
test('CSV Escape Roundtrip',()=>{const a=[{line_id:'a,"b',z:.1,source:'Text\nmehr'}];assert.deepEqual(E.parseCSV(E.toCSV(a)),[{line_id:'a,"b',z:'0.1',source:'Text\nmehr'}]);});
test('40 Eri B: keine M/R-Eingabe',()=>{const d=JSON.parse(fs.readFileSync(path.join(root,'examples/40_Eri_B_z_g.json')));d.settings.samples=0;const r=E.run(d);assert.equal(r.status,'VORLAEUFIG');near(r.estimate.M_kg/(1.3271244e20/d.settings.g_si),.4976161163099247,1e-9);near(r.surfaces[0].R_m,8539289.2089452);near(r.uncertainty['R:40_Eri_B'].sigma,607733.5075737,3e-6);});
test('Monte-Carlo wiederholbar',()=>{const d=clone(base);d.settings.samples=300;const a=E.run(d),b=E.run(d);assert.deepEqual(a.uncertainty,b.uncertainty);assert.equal(a.monte_carlo.valid,300);});
test('Unsichere reale Daten ohne Protokoll bleiben vorläufig',()=>{const d=clone(base);d.synthetic=false;const r=E.run(d);assert.equal(r.status,'VORLAEUFIG');assert.ok(r.missing.length);});
test('Ungültige Korrelation wird zurückgewiesen',()=>{const d=clone(base);d.correlations=[{a:'constant:G',b:'unbekannt',rho:.9}];assert.throws(()=>E.run(d));});
test('Nicht-PSD Korrelation wird zurückgewiesen',()=>{const d=clone(base);const v=E.run(d).variables.slice(1,4).map(x=>x.label);d.correlations=[{a:v[0],b:v[1],rho:.9},{a:v[0],b:v[2],rho:.9},{a:v[1],b:v[2],rho:-.9}];assert.throws(()=>E.run(d),/semidefinit/);});
test('Sehr kleine z direkt ohne Quotientensubtraktion',()=>{const d=clone(base);d.profile.forEach(x=>{x.z=1e-12/Number(x.r_m);x.sigma_z=0;delete x.lambda_A_m;delete x.lambda_B_m;});d.surface=d.surface.filter(x=>x.case_id==='B5');d.surface.forEach(x=>{x.z=1e-12/100000;x.sigma_z=0;delete x.lambda_A_m;delete x.lambda_B_m;});near(E.run(d).surfaces[0].R_m,100000,1e-9);});
test('Skalierung: doppelte r und gleiche Spektren',()=>{const d=clone(base);d.profile.forEach(x=>x.r_m=String(Number(x.r_m)*2));const a=E.run(base),b=E.run(d);near(b.estimate.M_kg/a.estimate.M_kg,2);near(b.surfaces[1].R_m/a.surfaces[1].R_m,2);near(b.surfaces[1].rho_kg_m3/a.surfaces[1].rho_kg_m3,.25);});
test('Messunsicherheiten werden propagiert',()=>{const d=clone(base);d.settings.samples=400;d.profile.forEach(x=>{x.sigma_r_m=10;x.sigma_lambda_A_m=Number(x.lambda_A_m)*1e-9;x.sigma_lambda_B_m=Number(x.lambda_B_m)*1e-9;});d.surface.forEach(x=>{x.sigma_lambda_A_m=Number(x.lambda_A_m)*1e-9;x.sigma_lambda_B_m=Number(x.lambda_B_m)*1e-9;});const r=E.run(d);assert.ok(r.uncertainty.GM.sigma>0);assert.ok(r.uncertainty['R:B2'].sigma>0);assert.equal(r.monte_carlo.valid,400);assert.equal(r.status,'SYNTHETISCH_BESTANDEN');});
test('Reale vollständige Metadaten ändern Datentyp nicht künstlich',()=>{const d=clone(base);d.synthetic=false;d.settings.samples=0;d.profile.forEach(x=>{x.sigma_r_m=10;x.sigma_lambda_A_m=Number(x.lambda_A_m)*1e-9;x.sigma_lambda_B_m=Number(x.lambda_B_m)*1e-9;});d.surface.forEach(x=>{x.sigma_lambda_A_m=Number(x.lambda_A_m)*1e-9;x.sigma_lambda_B_m=Number(x.lambda_B_m)*1e-9;});const r=E.run(d);assert.equal(r.status,'MODELLBEDINGT_AUSGEWERTET');assert.equal(r.synthetic,false);assert.equal(r.missing.length,0);});
test('Widersprüchliche räumliche Fehler derselben Position',()=>{const d=clone(base);d.profile[1].sigma_r_m=10;assert.throws(()=>E.run(d),/gemeinsame räumliche/);});
test('Bekannter Korrekturfaktor entfernt Kalibrierung',()=>{const d=clone(base);for(const row of [...d.profile,...d.surface]){row.lambda_B_m=Number(row.lambda_B_m)*1.0001;row.k_correction=1.0001;}const r=E.run(d);near(r.estimate.rs_m,2000);near(r.surfaces[4].R_m,100000);assert.equal(r.status,'SYNTHETISCH_BESTANDEN');});
test('Gemeinsamer K-Fehler verbreitert das Ergebnis',()=>{const d=clone(base);d.settings.common_k_sigma=1e-7;d.settings.samples=200;const r=E.run(d);assert.ok(r.uncertainty.GM.sigma>0);assert.ok(r.uncertainty['R:B5'].sigma>0);assert.equal(r.monte_carlo.valid,200);});
test('Direkte g-Eingabe und log(g)-Eingabe gleichwertig',()=>{const d=JSON.parse(fs.readFileSync(path.join(root,'examples/40_Eri_B_z_g.json')));d.settings.samples=0;const a=E.run(d);d.surface_gravity={g_m_s2:0.01*10**7.957,sigma_g:0,source:'Test'};const b=E.run(d);near(a.surfaces[0].R_m,b.surfaces[0].R_m,1e-12);});
test('Unsicherheit über z=0 wird sichtbar',()=>{const d=clone(base);d.settings.samples=400;d.profile.forEach(x=>{x.sigma_lambda_A_m=Number(x.lambda_A_m)*.1;x.sigma_lambda_B_m=Number(x.lambda_B_m)*.1;});const r=E.run(d);assert.equal(r.status,'UNSTABIL');assert.ok(r.monte_carlo.rejected>0);});
const summary={version:E.VERSION,tests:checks.length,passed,failed:checks.length-passed,checks};
fs.writeFileSync(path.join(root,'tests/results.json'),JSON.stringify(summary,null,2));console.log(JSON.stringify({tests:checks.length,passed,failed:checks.length-passed}));process.exitCode=summary.failed?1:0;
