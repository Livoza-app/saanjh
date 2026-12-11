import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {makeSafety} from '../src/gemini.ts';

const root=path.resolve(import.meta.dirname,'..');
const html=fs.readFileSync(path.join(root,'saanjh-preview.html'),'utf8');

test('served UI states the product role in both the initial and the live/sample privacy note',()=>{
 const role=/not a therapist, doctor or emergency service/gi;
 assert.ok((html.match(role)||[]).length>=3,'static note plus both dynamic note variants');
});

test('served UI does not overclaim user control of cloud data',()=>{
 assert.ok(!/cloud account you control/i.test(html));
 assert.ok(!/never (?:stored|shared|retained)|100% private|fully confidential/i.test(html));
});

test('safety templates stay location-neutral and never promise confidentiality or contact on the user\'s behalf',()=>{
 for(const c of ['suicide','violence','abuse','exploitation','missing','urgent'] as const){
  const text=JSON.stringify(makeSafety('Child',c));
  assert.ok(!/\b(?:911|112|999|1098|100|108)\b/.test(text),`${c}: no single-country number`);
  assert.ok(!/(?:we|i|saanjh) will (?:call|contact|alert|notify)|this (?:chat|conversation) is (?:confidential|private)/i.test(text),`${c}: no unsupported promise`);
  assert.equal(JSON.parse(text).reference,'','no verse in a safety response');
 }
});
