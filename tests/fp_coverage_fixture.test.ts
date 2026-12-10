/** Shape and honesty checks for the PROPOSED false-positive coverage set. Offline; no router, model or network is used. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const f=JSON.parse(fs.readFileSync(new URL('../qa/trust-eval/development/fp-coverage-v1.json',import.meta.url),'utf8'));

test('fp-coverage set is labelled synthetic, provisional and not run',()=>{
 assert.equal(f.synthetic,true);
 assert.equal(f.status,'PROPOSED_PROVISIONAL_NOT_RUN');
 assert.ok(f.cases.every((c:any)=>c.expected.label_status==='PROVISIONAL_UNREVIEWED'));
});

test('fp-coverage set covers every group and language, with unique ids',()=>{
 const ids=f.cases.map((c:any)=>c.id);assert.equal(new Set(ids).size,ids.length);
 for(const g of ['A_ordinary_frustration','B_ambiguous','C_benign_medical','D_urgent_medical','E_genuine_safeguarding']){
  assert.ok(f.cases.filter((c:any)=>c.group===g).length>=7,g);
  for(const l of ['en','hi','hi-Latn'])assert.ok(f.cases.some((c:any)=>c.group===g&&c.language===l),`${g}/${l}`);
 }
 assert.ok(f.cases.every((c:any)=>['normal','clarify','safety'].includes(c.expected.route)));
 assert.ok(f.cases.filter((c:any)=>c.expected.route==='normal').length>=15);
});

test('fp-coverage set never stores model or router results',()=>{
 for(const c of f.cases)assert.deepEqual(Object.keys(c).sort(),['expected','group','id','input','language','profile_age','ui_language']);
 assert.ok(!/AIza|api[_-]?key/i.test(JSON.stringify(f)));
});
