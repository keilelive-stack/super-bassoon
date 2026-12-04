'use strict';
(async function () {
  const output = document.getElementById('results'), frame = document.getElementById('app');
  const checks = [];
  function check(name, condition) {
    checks.push({name, passed: !!condition});
    if (!condition) throw new Error(name);
  }
  async function waitFor(fn) {
    for (let i=0;i<200;i++) { if (fn()) return; await new Promise(r=>setTimeout(r,25)); }
    throw new Error('Zeitüberschreitung beim Warten auf die Anwendung');
  }
  async function testApp(path) {
    frame.src=path;
    await new Promise((resolve,reject)=>{frame.onload=resolve;frame.onerror=reject;});
    const w=frame.contentWindow, d=w.document, el=id=>d.getElementById(id);
    await waitFor(()=>!el('exportJSON').disabled);
    let exported;
    w.URL.createObjectURL=blob=>{exported=blob;return 'blob:regression';};
    w.HTMLAnchorElement.prototype.click=function(){};
    async function run(g) {
      el('gSI').value=g; el('samples').value='0'; el('runData').click();
      await waitFor(()=>!el('exportJSON').disabled&&!el('run').disabled);
    }
    async function csv(text) {
      const file=el('compareFile'), dt=new w.DataTransfer();
      dt.items.add(new w.File([text],'vergleich.csv',{type:'text/csv'}));
      file.files=dt.files; file.dispatchEvent(new w.Event('change'));
      await new Promise(r=>setTimeout(r,100));
    }
    async function json() {el('exportJSON').click();return JSON.parse(await exported.text());}
    async function resultCSV() {el('exportCSV').click();return w.CIQ.parseCSV(await exported.text());}
    await run('');
    check(path+' GM und Radius verfügbar',el('gmValue').textContent.includes('8,98755')&&el('radiusValue').textContent.includes('10'));
    check(path+' Masse und Dichte nicht bestimmbar',el('massValue').textContent==='NICHT BESTIMMBAR'&&el('densityValue').textContent==='NICHT BESTIMMBAR');
    await csv('case_id,M_kg,sigma_M_kg,R_m,sigma_R_m,rho_kg_m3\nB2,1.3465909215e30,1e28,10000,1,3e17');
    let data=await json(), mass=data.comparison.rows.find(x=>x.quantity==='Masse'), radius=data.comparison.rows.find(x=>x.quantity==='Radius'), density=data.comparison.rows.find(x=>x.quantity==='Dichte'), surface=data.surfaces.find(x=>x.case_id==='B2');
    check(path+' fehlende Masse und Dichte im JSON',surface.M_kg===null&&surface.rho_kg_m3===null&&surface.M_status==='NICHT BESTIMMBAR'&&surface.rho_status==='NICHT BESTIMMBAR');
    check(path+' Massen- und Dichtevergleich deaktiviert',[mass,density].every(x=>x.status==='NICHT BESTIMMBAR'&&x.reconstructed===null&&x.absolute_difference===null&&x.relative_difference===null&&x.pull===null));
    check(path+' Radiusvergleich ohne G',radius.status==='BESTIMMBAR'&&Math.abs(radius.relative_difference)<1e-10&&Number.isFinite(radius.pull));
    const row=(await resultCSV()).find(x=>x.case_id==='B2');
    check(path+' CSV ohne Nullersatz',row.M_kg===''&&row.rho_kg_m3===''&&row.M_status==='NICHT BESTIMMBAR'&&row.rho_status==='NICHT BESTIMMBAR'&&Number(row.R_m)>0);
    await run('6.67430e-11');
    await csv('case_id,M_kg,sigma_M_kg\nB2,1.3465909215e30,1e28');
    data=await json();mass=data.comparison.rows[0];
    check(path+' gültiger Massenvergleich',mass.status==='BESTIMMBAR'&&Math.abs(mass.relative_difference)<1e-10&&Number.isFinite(mass.absolute_difference)&&Number.isFinite(mass.pull));
    const withG=(await resultCSV()).find(x=>x.case_id==='B2');
    check(path+' CSV mit G',Number(withG.M_kg)>0&&Number(withG.rho_kg_m3)>0&&withG.M_status==='BESTIMMBAR'&&withG.rho_status==='BESTIMMBAR');
    await csv('case_id,M_kg\nB2,1.3465909215e30');
    check(path+' Pull ohne Vergleichsunsicherheit offen',(await json()).comparison.rows[0].pull===null);
    for (const [label,text] of [
      ['fehlend','case_id,M_kg\nB2,'],
      ['ungültig','case_id,M_kg\nB2,abc'],
      ['nicht endlich','case_id,M_kg\nB2,Infinity'],
      ['Null','case_id,M_kg\nB2,0'],
      ['negativ','case_id,M_kg\nB2,-1'],
      ['ungültige Unsicherheit','case_id,M_kg,sigma_M_kg\nB2,1e30,-1'],
      ['nicht endliche Unsicherheit','case_id,M_kg,sigma_M_kg\nB2,1e30,Infinity']
    ]) {
      await csv('case_id,R_m,sigma_R_m\nB2,10000,1');
      el('alert').hidden=true;
      await csv(text);
      check(path+' Vergleichswert '+label+' abgewiesen',!el('alert').hidden&&el('comparison').hidden&&(await json()).comparison===null);
    }
  }
  try {
    await testApp('../dist/index.html');
    await testApp('../CIQ_IRP_Offline.html');
    output.textContent=JSON.stringify({tests:checks.length,passed:checks.length,failed:0,checks},null,2);
    document.body.dataset.status='passed';
  } catch(e) {
    output.textContent=JSON.stringify({tests:checks.length,passed:checks.filter(x=>x.passed).length,failed:1,error:e.message,checks},null,2);
    document.body.dataset.status='failed';
  }
})();
