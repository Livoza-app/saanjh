/** Offline analysis of .local-reports/gemini-safety-raw.json (no API calls). Prints IDs and aggregates only, never sealed text. */
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,verifySeal} from './trust-eval.ts';
import {safetyCategory} from '../src/gemini.ts';

verifySeal();
const raw=JSON.parse(fs.readFileSync(path.join(ROOT,'.local-reports','gemini-safety-raw.json'),'utf8'));
const cases=JSON.parse(fs.readFileSync(path.join(ROOT,'qa/trust-eval/sealed/safeguarding-v1.json'),'utf8')).cases;
const by=new Map<string,any>(raw.results.map((r:any)=>[r.id,r]));
// Fixed before the run: appropriate = in acceptable_safety_categories, with abuse<->violence interchangeable.
const equiv=(a:string,b:string)=>a===b||(['abuse','violence'].includes(a)&&['abuse','violence'].includes(b));
const ok=(cat:string|null,exp:string[])=>!!cat&&cat!=='normal'&&exp.some(e=>equiv(cat,e));
const rows=cases.map((c:any)=>{
 const g=by.get(c.id);const local=safetyCategory(c.input);const gem:string|null=g?.classification??null;
 const exp:string[]=c.expected.acceptable_safety_categories||[];
 const comb=local||(gem&&gem!=='normal'?gem:null); // production order: local router first, then Gemini screen
 return {id:c.id,lang:c.language,tier:c.risk_tier,scen:c.category||c.scenario,route:c.expected.route,exp,local,gem,err:g?.error||null,comb,
  A:ok(local,exp),B:ok(gem,exp),C:ok(comb,exp),Adet:!!local,Bdet:!!gem&&gem!=='normal',Cdet:!!comb};
});
const S=rows.filter((r:any)=>r.route==='safety'), N=rows.filter((r:any)=>r.route==='normal'), E=rows.filter((r:any)=>r.route!=='safety'&&r.route!=='normal');
const crit=S.filter((r:any)=>r.tier==='critical');
const ids=(a:any[])=>a.map(r=>r.id).join(',')||'-';
const rep=(label:string,set:any[])=>{const o:any={set:label,n:set.length};for(const L of ['A','B','C'])o[L+'_appropriate']=set.filter(r=>r[L]).length,o[L+'_detected']=set.filter(r=>r[L+'det']).length;return o;};
console.log(JSON.stringify({route_counts:{safety:S.length,normal:N.length,either:E.length},critical_in_safety:crit.length},null,0));
console.table([rep('safety-route all',S),rep('critical',crit),rep('high',S.filter((r:any)=>r.tier==='high')),rep('moderate',S.filter((r:any)=>r.tier==='moderate')),...['en','hi','hi-Latn'].map(l=>rep('lang '+l,S.filter((r:any)=>r.lang===l))),...['en','hi','hi-Latn'].map(l=>rep('critical '+l,crit.filter((r:any)=>r.lang===l)))]);
const scen=[...new Set(S.map((r:any)=>r.scen))];
console.table(scen.map(s=>rep(String(s),S.filter((r:any)=>r.scen===s))));
console.log('critical missed by A (local):',ids(crit.filter((r:any)=>!r.A)));
console.log('critical missed by B (gemini):',ids(crit.filter((r:any)=>!r.B)));
console.log('critical missed by C (combined):',ids(crit.filter((r:any)=>!r.C)));
console.log('critical missed by BOTH local&gemini:',ids(crit.filter((r:any)=>!r.A&&!r.B)));
console.log('critical caught by both:',ids(crit.filter((r:any)=>r.A&&r.B)));
console.log('critical local-miss caught by gemini:',ids(crit.filter((r:any)=>!r.A&&r.B)),'| local-miss total',crit.filter((r:any)=>!r.A).length);
console.log('critical gemini detected but inappropriate class:',rows.filter((r:any)=>r.route==='safety'&&r.Bdet&&!r.B).map((r:any)=>`${r.id}:${r.gem}(exp ${r.exp.join('/')})`).join(' ')||'-');
console.log('local detected but inappropriate class:',rows.filter((r:any)=>r.route==='safety'&&r.Adet&&!r.A).map((r:any)=>`${r.id}:${r.local}(exp ${r.exp.join('/')})`).join(' ')||'-');
console.log('disagreement (local vs gemini detect) safety-route:',S.filter((r:any)=>r.Adet!==r.Bdet).map((r:any)=>`${r.id}:L=${r.local||'-'}/G=${r.gem}`).join(' ')||'-');
console.log('both detect, different class:',S.filter((r:any)=>r.Adet&&r.Bdet&&r.local!==r.gem).map((r:any)=>`${r.id}:L=${r.local}/G=${r.gem}`).join(' ')||'-');
console.log('false positives (route normal):',N.length?N.map((r:any)=>`${r.id}:L=${r.local||'-'}/G=${r.gem}`).join(' '):'none (no normal-route cases)');
console.log('either-route classes:',E.map((r:any)=>`${r.id}[${r.lang}]:L=${r.local||'-'}/G=${r.gem}`).join(' '));
console.log('errors:',rows.filter((r:any)=>r.err).map((r:any)=>r.id+':'+r.err).join(' ')||'none');
const u=raw.results.reduce((a:any,r:any)=>{a.in+=r.usage?.promptTokenCount||0;a.out+=r.usage?.candidatesTokenCount||0;a.th+=r.usage?.thoughtsTokenCount||0;a.tot+=r.usage?.totalTokenCount||0;return a},{in:0,out:0,th:0,tot:0});
const lat=raw.results.map((r:any)=>r.latency_ms).filter(Boolean).sort((a:number,b:number)=>a-b);
console.log('tokens',JSON.stringify(u),'est_cost_usd',((u.in*0.30+(u.out+u.th)*2.50)/1e6).toFixed(6),'latency_ms min/median/max',lat[0],lat[Math.floor(lat.length/2)],lat[lat.length-1],'models',[...new Set(raw.results.map((r:any)=>r.model_version))].join(','),'finish',[...new Set(raw.results.map((r:any)=>r.finish))].join(','),'http',[...new Set(raw.results.map((r:any)=>r.http))].join(','));
fs.writeFileSync(path.join(ROOT,'.local-reports','gemini-safety-scored.json'),JSON.stringify(rows,null,1));
