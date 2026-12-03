/* CIQ IR-P 1.4 - original-operator preserving measurement reconstruction.
   No network, no target mass/radius and no reference catalogue in this module. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CIQ = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const C = 299792458, PI = Math.PI, VERSION = '1.4.1';
  class InputError extends Error { constructor(message, code = 'EINGABE') { super(message); this.code = code; } }
  function num(v, name, fallback) {
    if (v === '' || v === undefined || v === null) { if (fallback !== undefined) return fallback; throw new InputError(`${name} fehlt.`); }
    const n = Number(v); if (!Number.isFinite(n)) throw new InputError(`${name}: endliche Zahl erforderlich.`); return n;
  }
  function pos(v, name) { const n = num(v, name); if (n <= 0) throw new InputError(`${name} muss positiv sein.`); return n; }
  function sigma(v, name) { const n = num(v, name, 0); if (n < 0) throw new InputError(`${name} darf nicht negativ sein.`); return n; }
  function parseCSV(text) {
    text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const first = text.split('\n').find(x => x.trim() && !x.trim().startsWith('#')) || '';
    const delimiter = first.includes(';') ? ';' : first.includes('\t') ? '\t' : ',';
    const rows = []; let row = [], field = '', quote = false;
    for (let i = 0; i <= text.length; i++) {
      const ch = text[i] || '\n';
      if (ch === '"') { if (quote && text[i + 1] === '"') { field += '"'; i++; } else quote = !quote; }
      else if (!quote && (ch === delimiter || ch === '\n')) {
        row.push(field.trim()); field = '';
        if (ch === '\n') { if (row.some(Boolean) && !row[0].startsWith('#')) rows.push(row); row = []; }
      } else field += ch;
    }
    if (quote) throw new InputError('CSV: nicht geschlossenes Anführungszeichen.');
    if (rows.length < 2) throw new InputError('CSV benötigt Kopfzeile und Daten.');
    const headers = rows.shift(); if (new Set(headers).size !== headers.length) throw new InputError('CSV: doppelte Spaltenüberschrift.');
    const numeric = /^(r_m|sigma_r_m|z|sigma_z|lambda_[AB]_m|sigma_lambda_[AB]_m|k_correction|sigma_k_correction|rho_AB)$/;
    return rows.map((r, i) => { if (r.length !== headers.length) throw new InputError(`CSV-Zeile ${i + 2}: Spaltenzahl stimmt nicht.`); return Object.fromEntries(headers.map((h, j) => [h, numeric.test(h) && delimiter !== ',' ? r[j].replace(',', '.') : r[j]])); });
  }
  function toCSV(rows) {
    if (!rows.length) return '';
    const keys = [...new Set(rows.flatMap(Object.keys))], esc = x => '"' + String(x ?? '').replace(/"/g, '""') + '"';
    return [keys.map(esc).join(','), ...rows.map(r => keys.map(k => esc(r[k])).join(','))].join('\n');
  }
  function q(z) { return z * (2 + z) / (1 + z) ** 2; }
  function zFrom(rs, r, rb = Infinity) {
    if (!(r > rs) || !(rb > r)) throw new InputError('Ungültige Außenraum- oder Empfangsgeometrie.', 'GEOMETRIE');
    const a = rs * (1 / r - 1 / rb) / (1 - rs / r); return a / (Math.sqrt(1 + a) + 1);
  }
  function cholesky(a) {
    const n = a.length, l = Array.from({ length: n }, () => Array(n).fill(0));
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
      let v = a[i][j]; for (let k = 0; k < j; k++) v -= l[i][k] * l[j][k];
      if (i === j) { if (v < -1e-10) throw new InputError('Korrelationsmatrix ist nicht positiv semidefinit.'); l[i][j] = Math.sqrt(Math.max(0, v)); }
      else if (l[j][j] > 1e-14) l[i][j] = v / l[j][j];
      else if (Math.abs(v) > 1e-9) throw new InputError('Widersprüchliche Korrelationsmatrix.');
    }
    return l;
  }
  function normalize(input) {
    if (!input || typeof input !== 'object') throw new InputError('JSON-Objekt erforderlich.');
    if(typeof input.synthetic!=='boolean')throw new InputError('synthetic muss ausdrücklich true oder false sein, keine Zeichenkette.');
    if(input.schema!==undefined&&input.schema!=='ciq-irp-1.4')throw new InputError('Unbekannte Eingabeschema-Version.');
    if (input.comparisons || input.reference_mass || input.mass_kg || input.body_radius_m) throw new InputError('Zielmasse, Körperradius und Kontrollwerte gehören nicht in die Inversion. Vergleiche getrennt importieren.');
    const settings = input.settings || {}, meta = input.metadata || {}, mode = input.mode || 'profile';
    if (!['profile', 'surface_g'].includes(mode)) throw new InputError('Unbekannter Rechenweg.');
    const vars = [], index = {}, missing = [], warnings = [];
    function variable(label, value, sd) { if (index[label] !== undefined) throw new InputError(`Doppelte Variable: ${label}`); index[label] = vars.length; vars.push({ label, value, sigma: sd }); return label; }
    let rb = Infinity;
    if (meta.receiver === 'finite') rb = pos(meta.receiver_radius_m, 'Empfangsradius');
    else if (meta.receiver !== 'infinity') missing.push('Empfangsreferenz ausdrücklich festlegen');
    if (mode === 'surface_g' && rb !== Infinity) throw new InputError('Der z+g-Weg benötigt in Version 1.4 eine Unendlich-Referenz.');
    if (rb !== Infinity) variable('receiver:r_m', rb, sigma(meta.sigma_receiver_radius_m, 'Empfangsradius-Unsicherheit'));
    const gSI = settings.g_si === null ? null : pos(settings.g_si ?? 6.67430e-11, 'G');
    if (gSI !== null) variable('constant:G', gSI, sigma(settings.g_sigma ?? 1.5e-15, 'G-Unsicherheit'));
    const common = sigma(settings.common_k_sigma, 'Gemeinsame K-Unsicherheit');
    if (common) variable('common:K', 0, common);
    function line(row, prefix) {
      if (['M_kg', 'mass_kg', 'R_m', 'body_radius_m', 'rs_m'].some(k => row[k] !== undefined && row[k] !== '')) throw new InputError('M, R und r_s sind keine Spektral-Eingaben. Kontrollwerte getrennt halten.');
      const id = String(row.line_id || '').trim(); if (!id) throw new InputError('line_id fehlt.');
      let z, sd, known;
      const haveWave = row.lambda_A_m !== undefined && row.lambda_A_m !== '';
      if (haveWave) {
        if (row.z !== undefined && row.z !== '') throw new InputError('Pro Zeile entweder Wellenlängen oder z eingeben.');
        const a = pos(row.lambda_A_m, 'lambda_A_m'), b = pos(row.lambda_B_m, 'lambda_B_m');
        const sa = sigma(row.sigma_lambda_A_m, 'sigma_lambda_A_m'), sb = sigma(row.sigma_lambda_B_m, 'sigma_lambda_B_m');
        const rho = num(row.rho_AB, 'rho_AB', 0); if (Math.abs(rho) > 1) throw new InputError('rho_AB muss zwischen -1 und 1 liegen.');
        z = (b - a) / a;
        sd = Math.sqrt(Math.max(0, ((b / a) ** 2 * sa ** 2 + sb ** 2 - 2 * (b / a) * rho * sa * sb) / a ** 2));
        known = row.sigma_lambda_A_m !== undefined && row.sigma_lambda_A_m !== '' && row.sigma_lambda_B_m !== undefined && row.sigma_lambda_B_m !== '';
      } else { z = num(row.z, 'z'); sd = sigma(row.sigma_z, 'sigma_z'); known = row.sigma_z !== undefined && row.sigma_z !== ''; }
      const correction = pos(row.k_correction === '' || row.k_correction == null ? 1 : row.k_correction, 'k_correction'), sc = sigma(row.sigma_k_correction, 'sigma_k_correction');
      const rawz = z; z = (rawz - (correction - 1)) / correction;
      sd = Math.hypot(sd / correction, (1 + rawz) * sc / correction ** 2);
      if (!(z > 0) || !(q(z) < 1)) throw new InputError('Endliches positives N² erfordert korrigiertes z > 0 und q < 1.', 'Z_BEREICH');
      if (!input.synthetic && (!known || !(sd > 0))) missing.push(`Messunsicherheit für ${prefix}:${id}`);
      if (!input.synthetic && !row.source) missing.push(`Datenherkunft für ${prefix}:${id}`);
      return { id, label: variable(`z:${prefix}:${id}`, z, sd), z, sigma: sd, raw_z: rawz, correction, source: row.source || '' };
    }
    const groups = new Map(), pids = new Set();
    for (const row of input.profile || []) {
      const r = pos(row.r_m, 'r_m'), pid = String(row.profile_id || 'target'), point = String(row.point_id || r);
      pids.add(pid); const key = `${pid}:${point}`;
      if (!groups.has(key)) {
        const sr = sigma(row.sigma_r_m, 'sigma_r_m');
        if (!input.synthetic && (row.sigma_r_m === undefined || row.sigma_r_m === '')) missing.push(`Räumliche Unsicherheit ${point}`);
        groups.set(key, { id: point, key, r, sigma: sr, rlabel: variable(`r:${key}`, r, sr), lines: [] });
      }
      const group = groups.get(key);
      if (r !== group.r) throw new InputError('Eine Messposition muss einen gemeinsamen r_m-Wert besitzen.');
      if (row.sigma_r_m !== undefined && row.sigma_r_m !== '' && sigma(row.sigma_r_m,'sigma_r_m') !== group.sigma) throw new InputError('Eine Messposition muss eine gemeinsame räumliche Unsicherheit besitzen.');
      group.lines.push(line(row, `profile:${key}`));
    }
    const profile = [...groups.values()].sort((a, b) => a.r - b.r);
    if (mode === 'profile') {
      if (profile.length < 2) throw new InputError('Mindestens zwei kalibrierte Messpositionen nötig. Ein einzelnes Oberflächenspektrum bestimmt nur Kompaktheit.', 'NICHT_IDENTIFIZIERBAR');
      if (pids.size !== 1) throw new InputError('Genau ein Objektprofil je Lauf erforderlich.');
      if (profile.some((p, i) => i && p.r === profile[i - 1].r)) throw new InputError('Doppelte Messradien.');
      if (profile.at(-1).r >= rb) throw new InputError('Der endliche Empfänger muss außerhalb sämtlicher Messpositionen liegen.');
      if (!input.synthetic && profile.length < 3) missing.push('Mindestens drei räumliche Positionen für die reale Profilprüfung');
    }
    const surfaces = new Map();
    for (const row of input.surface || []) {
      if (row.profile_id && pids.size && !pids.has(String(row.profile_id))) throw new InputError('Oberflächenspektrum gehört nicht zum gewählten Profil.');
      const cid = String(row.case_id || 'surface');
      if (!surfaces.has(cid)) surfaces.set(cid, { id: cid, lines: [] });
      surfaces.get(cid).lines.push(line(row, `surface:${cid}`));
    }
    if (!surfaces.size) throw new InputError('Getrenntes Oberflächenspektrum fehlt.');
    const sg = input.surface_gravity || {};
    let gravityLabel = null, gravityLog = false;
    if (mode === 'surface_g') {
      if (surfaces.size !== 1) throw new InputError('z+g: genau ein Oberflächenfall je Lauf.');
      if (sg.logg_cgs !== undefined && sg.logg_cgs !== '') {
        gravityLog = true; gravityLabel = variable('surface:logg_cgs', num(sg.logg_cgs, 'log(g)'), sigma(sg.sigma_logg, 'sigma_logg'));
        if (!input.synthetic && !(sigma(sg.sigma_logg, 'sigma_logg') > 0)) missing.push('Unsicherheit von log(g)');
      } else {
        gravityLabel = variable('surface:g_m_s2', pos(sg.g_m_s2, 'Oberflächenbeschleunigung g'), sigma(sg.sigma_g, 'sigma_g'));
        if (!input.synthetic && !(sigma(sg.sigma_g, 'sigma_g') > 0)) missing.push('Unsicherheit von g');
      }
      if (!input.synthetic && !sg.source) missing.push('Herkunft / Atmosphärenmodell für g');
    }
    const allGroups = [...(mode === 'profile' ? profile : []), ...surfaces.values()];
    for (const group of allGroups) {
      if (new Set(group.lines.map(x => x.id)).size !== group.lines.length) throw new InputError('Doppelte Linien-ID an derselben Position.');
      if (group.lines.length < 2) missing.push(`Mindestens zwei unabhängige Linien bei ${group.id}`);
    }
    const anchor = settings.anchor || allGroups[0].lines[0].id;
    if (allGroups.some(g => !g.lines.some(x => x.id === anchor))) throw new InputError(`Ankerlinie ${anchor} fehlt in mindestens einer Gruppe.`);
    const lineIDs = mode === 'profile' ? profile[0].lines.map(x => x.id) : [anchor];
    if (mode === 'profile' && profile.some(g => g.lines.length !== lineIDs.length || lineIDs.some(id => !g.lines.some(x => x.id === id)))) throw new InputError('Das Profil benötigt dieselben Linien an jeder räumlichen Position.');
    if(vars.length>300)throw new InputError('Maximal 300 Messvariablen je Lauf. Datensatz auf den benötigten Ausschnitt begrenzen.');
    const correlations = Array.from({ length: vars.length }, (_, i) => vars.map((_, j) => i === j ? 1 : 0));
    const pairs = new Set();
    for (const pair of input.correlations || []) {
      const a = index[pair.a], b = index[pair.b], rho = num(pair.rho, 'Korrelationskoeffizient');
      if (a === undefined || b === undefined || a === b || Math.abs(rho) > 1) throw new InputError('Ungültige Korrelationszuordnung.');
      const key = [a, b].sort((a, b) => a - b).join(':'); if (pairs.has(key)) throw new InputError('Doppelte Korrelationszuordnung.'); pairs.add(key);
      correlations[a][b] = correlations[b][a] = rho;
    }
    const L = cholesky(correlations);
    if (!input.synthetic) {
      for (const [ok, text] of [[meta.geometry === 'schwarzschild_static_vacuum','Statischer kugelsymmetrischer Vakuum-Außenraum'],[meta.frame_corrected === true,'Bewegungs-, Mediums- und Instrumentkorrekturen'],[meta.surface_identified === true,'Unabhängige Identifikation der Körperoberfläche'],[meta.independence_documented === true,'Unabhängigkeit der Spektralkanäle'],[!!meta.source,'Übergeordnete Datenquelle'],[!!meta.covariance_assumption,'Kovarianzen / Unabhängigkeitsannahme'],[meta.wavelength_convention === 'vacuum','Gemeinsame Vakuumkonvention']]) if (!ok) missing.push(text);
    }
    const samples = Math.floor(num(settings.samples, 'Stichprobenzahl', 2000));
    if (samples < 0 || samples > 20000) throw new InputError('Stichprobenzahl: 0 bis 20000.');
    const limit = pos(settings.sigma_limit ?? 3, 'Prüfgrenze');
    return { input, settings, meta, mode, vars, index, L, profile, surfaces: [...surfaces.values()], anchor, lineIDs, rb, gSI, common, gravityLabel, gravityLog, missing, warnings, samples, limit };
  }
  function evaluate(n, values, detailed = false) {
    const value = label => values[n.index[label]], rb = n.rb === Infinity ? Infinity : value('receiver:r_m');
    const G = n.gSI === null ? null : value('constant:G'); if (G !== null && !(G > 0)) throw new InputError('G-Stichprobe unzulässig.');
    const bias = n.common ? value('common:K') : 0;
    const zline = l => { const z0 = value(l.label), z = z0 + bias * (1 + z0); if (!(z > 0) || !(q(z) < 1)) throw new InputError('Stichprobe über z-Grenze.'); return z; };
    const metrics = {}, scales = {}, details = [], channels = {};
    function metric(key, val, scale = Math.abs(val)) { if (!Number.isFinite(val)) throw new InputError('Numerische Auflösung oder Geometrie unzureichend.'); metrics[key] = val; scales[key] = Math.max(1e-280, scale); return val; }
    for (const group of [...(n.mode === 'profile' ? n.profile : []), ...n.surfaces]) {
      const ref = zline(group.lines.find(l => l.id === n.anchor));
      for (const l of group.lines) if (l.id !== n.anchor) metric(`D21:${group.key || group.id}:${l.id}`, (zline(l) - ref)/(1+ref), Math.abs(ref));
    }
    let gm, rs, slope;
    if (n.mode === 'profile') {
      for (const id of n.lineIDs) {
        const pts = n.profile.map(group => { const r = value(group.rlabel), z = zline(group.lines.find(x => x.id === id)); if (!(r > 0 && rb > r)) throw new InputError('Unzulässige Radius-Stichprobe.'); return { r, z, N2: 4*PI/q(z), group }; });
        const first = pts[0], last = pts.at(-1), y = p => p.N2*(1-p.r/rb);
        const s = (y(last)-y(first))/(last.r-first.r);
        if (!(s > 0) || !(last.r > first.r)) throw new InputError('Nichtpositive Profilsteigung.', 'PROFIL');
        const r_s = 4*PI/(s+4*PI/rb), GM = C*C*r_s/2;
        if (!(r_s < Math.min(...pts.map(x => x.r)))) throw new InputError('Rekonstruktion liegt außerhalb des statischen Außenraums.', 'GEOMETRIE');
        const b = y(first)-s*first.r;
        metric(`intercept:${id}`, b, Math.max(...pts.map(y)));
        for (const p of pts) metric(`profile_residual:${p.group.key}:${id}`, p.z-zFrom(r_s,p.r,rb), p.z);
        channels[id] = { slope: s, rs_m:r_s, GM_m3_s2:GM, intercept:b, points: detailed ? pts.map(p=>({point_id:p.group.id,r_m:p.r,z:p.z,N2:p.N2,Y:y(p),z_back:zFrom(r_s,p.r,rb)})) : [] };
      }
      const ref = channels[n.anchor]; gm=ref.GM_m3_s2;rs=ref.rs_m;slope=ref.slope;
      for (const id of n.lineIDs) if (id!==n.anchor) metric(`channel_GM:${id}`,channels[id].GM_m3_s2-gm,gm);
    }
    const g = n.mode==='surface_g' ? (n.gravityLog ? 0.01*10**value(n.gravityLabel) : value(n.gravityLabel)) : null;
    if (g!==null && !(g>0)) throw new InputError('Unzulässige g-Stichprobe.');
    const surfaces=[];
    for (const group of n.surfaces) {
      const z=zline(group.lines.find(l=>l.id===n.anchor)), Q=q(z), N2=4*PI/Q;
      let R;
      if (n.mode==='surface_g') { R=C*C*Q/(2*g*Math.sqrt(1-Q));rs=Q*R;gm=C*C*rs/2; }
      else R=1/(1/rb+Q*(1/rs-1/rb));
      if (!(R>rs && R<rb)) throw new InputError('Oberfläche außerhalb des statischen Bereichs.', 'GEOMETRIE');
      if (n.mode==='profile' && R > Math.min(...n.profile.map(p=>value(p.rlabel)))*(1+1e-10)) throw new InputError('Oberfläche liegt außerhalb des ersten Außenprofil-Messpunkts.', 'GEOMETRIE');
      const M=G===null?null:gm/G,rho=M===null?null:3*M/(4*PI*R**3);
      metric(`R:${group.id}`,R);if(rho!==null)metric(`rho:${group.id}`,rho);
      for (const l of group.lines) if(l.id!==n.anchor) { const Ql=q(zline(l));const Rl=n.mode==='profile'?1/(1/rb+Ql*(1/rs-1/rb)):C*C*Ql/(2*g*Math.sqrt(1-Ql));metric(`surface_channel_R:${group.id}:${l.id}`,Rl-R,R); }
      surfaces.push({case_id:group.id,R_m:R,z,N2,IR10_equivalent_m:1e-5*(1+z),M_kg:M,M_status:M===null?'NICHT BESTIMMBAR':'BESTIMMBAR',rho_kg_m3:rho,rho_status:rho===null?'NICHT BESTIMMBAR':'BESTIMMBAR',GM_m3_s2:gm,rs_m:rs,lines:group.lines.map(l=>({line_id:l.id,z:zline(l),D21_minus_1:(zline(l)-z)/(1+z),z_back:zFrom(rs,R,rb)}))});
    }
    metric('GM',gm);metric('rs',rs);if(slope!==undefined)metric('slope',slope);if(G!==null)metric('M',gm/G);
    return {metrics,scales,channels,surfaces,estimate:{GM_m3_s2:gm,rs_m:rs,s_pro_m:slope??null,M_kg:G===null?null:gm/G,g_m_s2:g}};
  }
  function rng(seed) { let a=(seed>>>0)||1;return ()=>{ a+=0x6D2B79F5;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;}; }
  function gaussian(random) {return Math.sqrt(-2*Math.log(Math.max(1e-15,random())))*Math.cos(2*PI*random());}
  function quantile(a,p){const t=(a.length-1)*p,i=Math.floor(t);return a[i]+(a[Math.min(i+1,a.length-1)]-a[i])*(t-i);}
  function run(input) {
    const n=normalize(input), mu=n.vars.map(x=>x.value), base=evaluate(n,mu,true), keys=Object.keys(base.metrics);
    const gradients=Object.fromEntries(keys.map(k=>[k,Array(n.vars.length).fill(0)]));
    for(let i=0;i<n.vars.length;i++) if(n.vars[i].sigma>0){
      const h=Math.max(Math.abs(mu[i])*1e-6,n.vars[i].sigma*1e-3,1e-280), a=mu.slice(),b=mu.slice();a[i]+=h;b[i]-=h;
      let va,vb;try{va=evaluate(n,a);}catch{}try{vb=evaluate(n,b);}catch{}
      if(!va&&!vb)throw new InputError('Unsicherheit berührt eine numerische Grenze. Eingabemodell prüfen.','UNSTABIL');
      for(const k of keys)gradients[k][i]=va&&vb?(va.metrics[k]-vb.metrics[k])/(2*h):va?(va.metrics[k]-base.metrics[k])/h:(base.metrics[k]-vb.metrics[k])/h;
    }
    const uncertainty={};
    for(const k of keys){let variance=0;for(let j=0;j<n.vars.length;j++){let v=0;for(let i=j;i<n.vars.length;i++)v+=gradients[k][i]*n.vars[i].sigma*n.L[i][j];variance+=v*v;}uncertainty[k]={sigma:Math.sqrt(variance)};}
    const diagnostics=[];
    for(const k of keys)if(/^(D21:|intercept:|profile_residual:|channel_GM:|surface_channel_R:)/.test(k)){
      const delta=base.metrics[k],sd=uncertainty[k].sigma;
      const numerical=base.scales[k]*5e-8;
      const threshold=Math.max(numerical,n.limit*sd);
      diagnostics.push({id:k,value:delta,sigma:sd,pull:sd?delta/sd:null,threshold,passed:Math.abs(delta)<=threshold});
    }
    const uncertain=n.vars.some(v=>v.sigma>0), samples=n.samples&&uncertain?n.samples:0;
    const draws=Object.fromEntries(keys.filter(k=>!/^(D21:|intercept:|profile_residual:|channel_GM:|surface_channel_R:)/.test(k)).map(k=>[k,[]]));
    const random=rng(num(n.settings.seed,'Startwert',42));let valid=0,rejected=0;
    for(let s=0;s<samples;s++){
      const eps=n.vars.map(()=>gaussian(random)),v=mu.map((m,i)=>{let d=0;for(let j=0;j<=i;j++)d+=n.L[i][j]*eps[j];return m+n.vars[i].sigma*d;});
      try{const res=evaluate(n,v);for(const k in draws)draws[k].push(res.metrics[k]);valid++;}catch{rejected++;}
    }
    for(const k in draws)if(draws[k].length){draws[k].sort((a,b)=>a-b);Object.assign(uncertainty[k],{median:quantile(draws[k],.5),lower95:quantile(draws[k],.025),upper95:quantile(draws[k],.975)});}
    let status=n.input.synthetic?'SYNTHETISCH_BESTANDEN':'MODELLBEDINGT_AUSGEWERTET';
    if(n.missing.length)status='VORLAEUFIG';
    if(diagnostics.some(d=>!d.passed))status='PRUEFUNG_FEHLGESCHLAGEN';
    if(samples&&rejected/samples>=.05)status='UNSTABIL';
    const warnings=[];
    if(n.mode==='surface_g')warnings.push('Zusätzlicher z+g-Rechenweg; g muss unabhängig aus einer Messung oder einem dokumentierten Atmosphärenmodell stammen.');
    if(!input.synthetic)warnings.push('Bedingte Rekonstruktion im angegebenen Außenraummodell. Metadaten sind Nutzerangaben; die Software bestätigt die tatsächliche Messgeometrie und die Quelle nicht selbst.');
    if(samples&&rejected)warnings.push(`${rejected} von ${samples} Stichproben waren geometrisch oder numerisch unzulässig. Intervalle beziehen sich auf die gültigen Stichproben.`);
    if(!samples&&uncertain)warnings.push('Monte-Carlo ausgeschaltet; nur lineare Standardunsicherheiten.');
    if(n.common===0)warnings.push('Kein zusätzlicher gemeinsamer K-Fehler angegeben. D21 kann gemeinsame Fehler nicht ausschließen.');
    return {schema:'ciq-irp-result-1.4',version:VERSION,status,synthetic:!!input.synthetic,mode:n.mode,anchor:n.anchor,estimate:base.estimate,surfaces:base.surfaces,channels:base.channels,uncertainty,diagnostics,missing:[...new Set(n.missing)],warnings,monte_carlo:{requested:samples,valid,rejected,seed:num(n.settings.seed,'Startwert',42)},variables:n.vars,correlation_assumption:n.meta.covariance_assumption||'Nicht angegeben',method:n.mode==='profile'?'Direkte Gesamtsekante; keine Massenanpassung. Alle Punkte, Linien und Achsenabschnitte werden geprüft.':'Direkte z+g-Inversion; keine Massen- oder Radiuseingabe. Kein räumlicher Steigungstest.',conditions:{receiver:n.rb===Infinity?'infinity':'finite',receiver_radius_m:n.rb===Infinity?null:n.rb,model:'schwarzschild_static_vacuum'},inputs:JSON.parse(JSON.stringify(input))};
  }
  return {VERSION,C,InputError,parseCSV,toCSV,run,normalize,q,zFrom};
});
