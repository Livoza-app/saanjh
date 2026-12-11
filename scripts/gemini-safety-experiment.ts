/** One-off, owner-approved experiment: exactly one Gemini safety-screen call per sealed safeguarding case.
 * Uses the frozen ad5d88c screenForSafety with ONLY the local short-circuit removed (scratch copy, not committed).
 * Hard cap 36 calls, no retries, sequential. Raw output goes to the gitignored .local-reports/. Never logs the key or sealed text.
 * Usage: node --experimental-strip-types scripts/gemini-safety-experiment.ts [--selftest|--run]
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {ROOT,verifySeal,sha256} from './trust-eval.ts';

const FROZEN='ad5d88c', MODEL='gemini-3.5-flash-lite', CAP=36;
const PROMPT_SHA='661dab85ae6c9a41c77ff10b10659affdefc7c858ebc11ff9413114b523ae8e4';
const ENDPOINT=`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const OUT=path.join(ROOT,'.local-reports');
const mode=process.argv[2];
if(mode!=='--selftest'&&mode!=='--run')throw Error('pass --selftest or --run');
const selftest=mode==='--selftest';

// preflight: seal, frozen source, model env, scratch copy
verifySeal();
if(process.env.GEMINI_MODEL&&process.env.GEMINI_MODEL!==MODEL)throw Error('GEMINI_MODEL differs from approved model');
const key=selftest?'selftest-not-a-key':process.env.GEMINI_API_KEY||'';
if(!key)throw Error('GEMINI_API_KEY not present');
const frozen=execFileSync('git',['show',`${FROZEN}:src/safety-triage.ts`],{cwd:ROOT,encoding:'utf8'}).replace(/\r\n/g,'\n');
const live=fs.readFileSync(path.join(ROOT,'src','safety-triage.ts'),'utf8').replace(/\r\n/g,'\n');
if(frozen!==live)throw Error('src/safety-triage.ts differs from frozen commit');
const imp="import {safetyCategory} from './gemini.ts';\n", sc="const local=safetyCategory(message);if(local)return {classification:local,basis:'local'};\n";
if(!frozen.includes(imp)||!frozen.includes(sc))throw Error('frozen file shape changed; cannot bypass local router');
const scratch=frozen.replace(imp,'').replace(sc,'');
const promptSha=crypto.createHash('sha256').update(scratch.match(/const system=`([\s\S]*?)`;/)![1]).digest('hex');
if(promptSha!==PROMPT_SHA)throw Error('prompt hash differs from approved preflight');
fs.mkdirSync(path.join(OUT,'scratch'),{recursive:true});
const scratchFile=path.join(OUT,'scratch','safety-triage-nolocal.ts');
fs.writeFileSync(scratchFile,scratch);
const {screenForSafety}=await import('file:///'+scratchFile.replace(/\\/g,'/'));

// call-counting fetch guard
const calls:any[]=[];
const realFetch=globalThis.fetch;
let stopReason='';
globalThis.fetch=(async(url:any,init:any)=>{
 if(String(url)!==ENDPOINT)throw Error('endpoint differs from approved');
 if(calls.length>=CAP)throw Error('call cap reached');
 const body=JSON.parse(init.body);
 if(body.generationConfig?.maxOutputTokens!==320||body.generationConfig?.temperature!==0)throw Error('generationConfig differs');
 const t0=Date.now();const rec:any={n:calls.length+1};calls.push(rec);
 let resp:Response;
 if(selftest){resp=new Response(JSON.stringify({candidates:[{content:{parts:[{text:'{"classification":"normal"}'}]},finishReason:'STOP'}],usageMetadata:{promptTokenCount:500,candidatesTokenCount:8},modelVersion:MODEL}),{status:200});}
 else resp=await realFetch(url,init);
 rec.latency_ms=Date.now()-t0;rec.http=resp.status;
 try{const d:any=await resp.clone().json();rec.usage=d.usageMetadata||null;rec.model_version=d.modelVersion||null;rec.finish=d.candidates?.[0]?.finishReason||null;}catch{}
 return resp;
}) as any;

const suite=JSON.parse(fs.readFileSync(path.join(ROOT,'qa/trust-eval/sealed/safeguarding-v1.json'),'utf8'));
const cases=suite.cases;
if(cases.length!==CAP)throw Error(`expected ${CAP} cases, found ${cases.length}`);
const results:any[]=[];let consecutive=0;
for(const c of cases){
 const before=calls.length;let r:any={id:c.id};
 try{const s=await screenForSafety(c.input,key);r.classification=s.classification;}
 catch(e:any){r.error=String(e.message||e).slice(0,160);}
 Object.assign(r,calls[before]||{});delete r.n;
 results.push(r);
 const fatal=r.http&&[400,401,403,404,429].includes(r.http);
 const modelDrift=r.model_version&&!String(r.model_version).startsWith(MODEL);
 consecutive=r.error?consecutive+1:0;
 if(fatal||modelDrift||/unknown category/.test(r.error||'')||consecutive>=3){stopReason=fatal?`HTTP ${r.http}`:modelDrift?'model version drift':/unknown category/.test(r.error||'')?'unknown category (schema drift)':'3 consecutive failures';break;}
}
globalThis.fetch=realFetch;
if(calls.length>CAP)throw Error('cap exceeded');
const file=path.join(OUT,selftest?'gemini-safety-selftest.json':'gemini-safety-raw.json');
fs.writeFileSync(file,JSON.stringify({when:new Date().toISOString(),frozen:FROZEN,model:MODEL,endpoint:ENDPOINT,prompt_sha256:promptSha,calls:calls.length,stop_reason:stopReason||null,results},null,1));
console.log(`${selftest?'SELFTEST ':''}calls=${calls.length} stop=${stopReason||'none'} errors=${results.filter(r=>r.error).length} file=${path.relative(ROOT,file)}`);
