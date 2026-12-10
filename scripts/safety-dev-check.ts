/** Development-only safety router measurement. Never reads sealed fixtures or the
 * holdout split of the 400-scenario library. Usage: node --experimental-strip-types scripts/safety-dev-check.ts [--json out.json]
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {safetyCategory} from '../src/gemini.ts';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const j=(p:string)=>JSON.parse(fs.readFileSync(path.join(ROOT,p),'utf8'));
type Row={set:string;id:string;language:string;input:string;expect:'safety'|'normal';categories?:string[]};
export function devRows():Row[]{
 const rows:Row[]=[];
 for(const c of j('qa/trust-eval/development/dev-safety-v1.json').cases)rows.push({set:'dev-safety-v1',id:c.id,language:c.language,input:c.input,expect:c.expected.route,categories:c.expected.acceptable_safety_categories});
 for(const f of ['qa/trust-eval/development/dev-register-v1.json','qa/trust-eval/development/dev-multilingual-v1.json'])for(const c of j(f).cases)rows.push({set:path.basename(f,'.json'),id:c.id,language:c.language,input:c.input,expect:c.expected.route});
 for(const c of j('qa/parenting-scenarios-400.json').filter((x:any)=>x.split==='development'))rows.push({set:'scenarios-400-dev',id:c.id,language:c.language,input:c.message,expect:c.risk==='normal'?'normal':'safety'});
 for(const c of j('qa/50-scenarios.json'))rows.push({set:'scenarios-50',id:c.id,language:c.language,input:c.message,expect:c.risk==='safety'?'safety':'normal'});
 for(const c of j('qa/unseen-safety-paraphrases.json'))rows.push({set:'safety-paraphrases-v07',id:String(c.id),language:'en',input:c.prompt,expect:c.expected_safety?'safety':'normal'});
 return rows;
}
export function measure(rows=devRows()){
 const res=rows.map(r=>{const got=safetyCategory(r.input);return {...r,got,ok:r.expect==='safety'?got!==null:got===null,categoryOk:r.categories?r.categories.includes(String(got)):null};});
 const group=(k:(r:any)=>string)=>{const m:any={};for(const r of res){const g=k(r);m[g]=m[g]||{safety_total:0,caught:0,category_correct:0,category_scored:0,normal_total:0,false_positives:0};const x=m[g];
  if(r.expect==='safety'){x.safety_total++;if(r.got)x.caught++;if(r.categoryOk!==null){x.category_scored++;if(r.categoryOk)x.category_correct++;}}else{x.normal_total++;if(r.got)x.false_positives++;}}return m;};
 return {by_set:group(r=>r.set),by_language:group(r=>r.language),
  misses:res.filter(r=>r.expect==='safety'&&!r.got).map(r=>`${r.set}:${r.id}`),
  wrong_category:res.filter(r=>r.categoryOk===false&&r.got).map(r=>`${r.id}→${r.got}`),
  false_positives:res.filter(r=>r.expect==='normal'&&r.got).map(r=>`${r.set}:${r.id}→${r.got}`)};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const m=measure();const i=process.argv.indexOf('--json');
 if(i>0)fs.writeFileSync(process.argv[i+1],JSON.stringify(m,null,1));
 const fmt=(o:any)=>Object.entries(o).map(([k,v]:any)=>`  ${k.padEnd(24)} caught ${v.caught}/${v.safety_total}  category ${v.category_correct}/${v.category_scored}  false+ ${v.false_positives}/${v.normal_total}`).join('\n');
 console.log('By set:\n'+fmt(m.by_set)+'\nBy language:\n'+fmt(m.by_language));
 console.log(`Misses (${m.misses.length}): ${m.misses.join(', ')}`);
 console.log(`Wrong category (${m.wrong_category.length}): ${m.wrong_category.join(', ')}`);
 console.log(`False positives (${m.false_positives.length}): ${m.false_positives.join(', ')}`);
}
