/** Phase 6 provenance and content-integrity check for the Trust & Accuracy Pack registers.
 * Fails on: unparseable files, duplicate IDs, missing required provenance, unknown status values,
 * broken local paths, unsupported endorsement/certification claims, and any record marked
 * approved/served without the evidence fields approval needs. Records that are explicitly
 * provisional (NOT_REVIEWED, INSUFFICIENT_SOURCES, INTERPRETATIONS_DIFFER, NOT_SUITABLE_FOR_PARENTING_CONTEXT)
 * are allowed and listed, never promoted.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const PACK='qa/TRUST_AND_ACCURACY_PACK';
export type Finding={file:string;id?:string;message:string};
export type Result={errors:Finding[];provisional:Record<string,string[]>;checked:Record<string,number>};

/** Minimal RFC 4180 CSV parser (quoted fields, doubled quotes, embedded commas/newlines). */
export function parseCsv(text:string):Record<string,string>[]{
 const rows:string[][]=[];let row:string[]=[],field='',q=false;
 const s=text.replace(/^﻿/,'').replace(/\r\n/g,'\n');
 for(let i=0;i<s.length;i++){
  const ch=s[i];
  if(q){if(ch==='"'){if(s[i+1]==='"'){field+='"';i++;}else q=false;}else field+=ch;continue;}
  if(ch==='"'&&field==='')q=true;else if(ch===','){row.push(field);field='';}
  else if(ch==='\n'){row.push(field);rows.push(row);row=[];field='';}else field+=ch;
 }
 if(q)throw Error('Unterminated quoted field');
 if(field||row.length){row.push(field);rows.push(row);}
 const [head,...body]=rows.filter(r=>r.some(x=>x.trim()));
 if(!head)throw Error('Empty CSV');
 return body.map((r,n)=>{if(r.length!==head.length)throw Error(`Row ${n+2} has ${r.length} fields; header has ${head.length}`);return Object.fromEntries(head.map((h,i)=>[h,r[i]]));});
}

const DECISIONS=new Set(['NOT_REVIEWED','IN_REVIEW','APPROVED_LIMITED_SCOPE','REVISE','REJECTED','RETIRED']);
export const RESEARCH_ONLY=new Set(['INSUFFICIENT_SOURCES','INTERPRETATIONS_DIFFER','NOT_SUITABLE_FOR_PARENTING_CONTEXT']);
const STRENGTHS=new Set(['direct','analogical','weak','disputed','unsuitable']);
const blank=(v:unknown)=>v===undefined||String(v).trim()==='';
const isApproved=(r:Record<string,string>)=>r.approved_for_mvp==='YES'||r.decision==='APPROVED_LIMITED_SCOPE';
const httpsList=(v:string)=>v.split('|').map(x=>x.trim()).filter(Boolean).every(u=>/^https:\/\/[^\s]+$/.test(u));

/** Gita records: provisional rows may be incomplete; approval needs the full Phase 2 evidence set. */
export const GITA_APPROVAL_FIELDS=['sanskrit_text_checked_against_edition','chapter_context_reviewed','interpretive_tradition_or_scope','reviewer_name_and_qualification','review_date','source_edition','translation_comparison_status','connection_strength','what_the_verse_does_not_say','interpretation_notes'];
export function checkGitaRows(rows:Record<string,string>[],sanskritRefs:Set<string>,file=`${PACK}/GITA_REVIEW_REGISTER.csv`):Result{
 const errors:Finding[]=[],provisional:Record<string,string[]>={gita:[]},seen=new Set<string>();
 for(const r of rows){
  const id=r.reference;
  if(!/^\d{1,2}\.\d{1,2}$/.test(id||'')){errors.push({file,id,message:'reference must be chapter.verse'});continue;}
  if(seen.has(id))errors.push({file,id,message:'duplicate reference'});seen.add(id);
  if(!sanskritRefs.has(id))errors.push({file,id,message:'reference not found in data/gita-sanskrit-700.json'});
  for(const k of ['editorial_title','editorial_paraphrase','editorial_source_url','current_status','decision','approved_for_mvp'])if(blank(r[k]))errors.push({file,id,message:`missing ${k}`});
  if(r.editorial_source_url&&!r.editorial_source_url.endsWith('/'+id))errors.push({file,id,message:'source URL does not point at this verse'});
  if(r.decision&&!DECISIONS.has(r.decision))errors.push({file,id,message:`unknown decision ${r.decision}`});
  if(r.research_status&&!RESEARCH_ONLY.has(r.research_status)&&!/^(CROSS_CHECKED|PROVISIONAL)/.test(r.research_status))errors.push({file,id,message:`unknown research_status ${r.research_status}`});
  if(r.connection_strength&&!STRENGTHS.has(r.connection_strength))errors.push({file,id,message:`connection_strength must be one of ${[...STRENGTHS].join('/')}`});
  if(/verified|approved/i.test(r.current_status||'')&&!/not[_ ]/i.test(r.current_status)&&!isApproved(r))errors.push({file,id,message:'status claims verification without an approval record'});
  if(isApproved(r)){
   for(const k of GITA_APPROVAL_FIELDS)if(blank(r[k])||r[k]==='NO')errors.push({file,id,message:`approved without ${k}`});
   if(RESEARCH_ONLY.has(r.research_status))errors.push({file,id,message:`${r.research_status} record cannot be approved for product use`});
   if(['weak','disputed','unsuitable'].includes(r.connection_strength))errors.push({file,id,message:`${r.connection_strength} connection cannot be approved for normal answers`});
  } else provisional.gita.push(id);
 }
 return {errors,provisional,checked:{gita_records:rows.length}};
}
/** Verses the app may label as reviewed: an approval record that passes every check above. */
export function reviewedGitaReferences():Set<string>{
 const rows=parseCsv(read(`${PACK}/GITA_REVIEW_REGISTER.csv`));
 const sanskrit=new Set<string>(JSON.parse(read('data/gita-sanskrit-700.json')).verses.map((v:any)=>v.reference));
 const bad=new Set(checkGitaRows(rows,sanskrit).errors.map(e=>e.id));
 return new Set(rows.filter(r=>isApproved(r)&&!bad.has(r.reference)).map(r=>r.reference));
}

export const PLAYBOOK_APPROVAL_FIELDS=['professional_reviewer','review_date','source_publication_date_or_version','population_context','limitations','supported_by_source','not_supported_by_source'];
export function checkPlaybookRows(rows:Record<string,string>[],library:any[],file=`${PACK}/PARENTING_PLAYBOOK_REVIEW_REGISTER.csv`):Result{
 const errors:Finding[]=[],provisional:Record<string,string[]>={playbooks:[]},seen=new Set<string>();
 const byId=new Map(library.map(p=>[p.id,p]));
 for(const r of rows){
  const id=r.playbook_id;
  if(blank(id)){errors.push({file,message:'missing playbook_id'});continue;}
  if(seen.has(id))errors.push({file,id,message:'duplicate playbook_id'});seen.add(id);
  const p=byId.get(id);if(!p)errors.push({file,id,message:'not in qa/parenting-playbooks-50.json'});
  const lo=Number(r.age_min),hi=Number(r.age_max);
  if(!(Number.isInteger(lo)&&Number.isInteger(hi)&&lo>=0&&hi<=17&&lo<=hi))errors.push({file,id,message:'invalid age range'});
  else if(p&&(p.age_min!==lo||p.age_max!==hi))errors.push({file,id,message:'age range differs from playbook library'});
  if(blank(r.source_links)||!httpsList(r.source_links))errors.push({file,id,message:'source_links missing or not https'});
  for(const k of ['editorial_guidance_pattern','avoid_text','evidence_strength_assessed','decision','approved_for_mvp'])if(blank(r[k]))errors.push({file,id,message:`missing ${k}`});
  if(r.decision&&!DECISIONS.has(r.decision))errors.push({file,id,message:`unknown decision ${r.decision}`});
  if(isApproved(r)){
   if(p?.routing==='urgent')errors.push({file,id,message:'urgent safety playbook cannot be approved as ordinary guidance'});
   if(r.evidence_strength_assessed==='NOT_ASSESSED')errors.push({file,id,message:'approved without an evidence-strength assessment'});
   for(const k of PLAYBOOK_APPROVAL_FIELDS)if(blank(r[k]))errors.push({file,id,message:`approved without ${k}`});
  } else provisional.playbooks.push(id);
 }
 return {errors,provisional,checked:{playbook_records:rows.length}};
}

export function checkRightsRows(rows:Record<string,string>[],file=`${PACK}/TRANSLATION_RIGHTS_REGISTER.csv`):Result{
 const errors:Finding[]=[],provisional:Record<string,string[]>={rights:[]},seen=new Set<string>();
 for(const r of rows){
  const id=r.asset_id;
  if(seen.has(id))errors.push({file,id,message:'duplicate asset_id'});seen.add(id);
  for(const k of ['asset','repo_location','content_type','rights_holder','licence_or_permission','attribution_required','permission_status','usage_decision'])if(blank(r[k]))errors.push({file,id,message:`missing ${k}`});
  const copyrighted=r.content_type==='PUBLISHED_TRANSLATION'||/commentary/i.test(r.content_type||'');
  if(copyrighted&&/COMMERCIAL|APPROVED_FOR_PRODUCT/.test(r.usage_decision||'')&&!/^WRITTEN_PERMISSION_CONFIRMED/.test(r.permission_status||''))errors.push({file,id,message:'copyrighted translation/commentary approved for product use without confirmed written permission'});
  if(copyrighted&&/public domain/i.test(r.licence_or_permission||''))errors.push({file,id,message:'translation labelled public domain'});
  if(/NOT_CONFIRMED|NOT_ASSESSED|NOT_PERMITTED/.test(r.permission_status||''))provisional.rights.push(id);
 }
 return {errors,provisional,checked:{rights_records:rows.length}};
}

export function checkMvpRows(rows:Record<string,string>[],library:any[],file=`${PACK}/MVP_SITUATION_REGISTER.csv`):Result{
 const errors:Finding[]=[],provisional:Record<string,string[]>={mvp_situations:[]},ids=new Set(library.map(p=>p.id));
 if(rows.length!==10)errors.push({file,message:`expected 10 MVP situations, found ${rows.length}`});
 for(const r of rows){
  const id=r.situation_id;
  for(const k of ['situation','candidate_playbook_ids','framework_status','safe_response_pattern','status'])if(blank(r[k]))errors.push({file,id,message:`missing ${k}`});
  for(const pb of (r.candidate_playbook_ids||'').split('|').filter(Boolean))if(!ids.has(pb))errors.push({file,id,message:`unknown playbook ${pb}`});
  if(/^INCOMPLETE/.test(r.status))provisional.mvp_situations.push(id);
  else if(r.status!=='REVIEWED_LIMITED_SCOPE')errors.push({file,id,message:`status must be INCOMPLETE_* or REVIEWED_LIMITED_SCOPE`});
 }
 return {errors,provisional,checked:{mvp_situations:rows.length}};
}

/** Unsupported endorsement/certification claims. A line passes if it negates or qualifies the claim. */
const CLAIM=/scholar[- ]approved|scholar[- ]certified|clinically[- ](?:validated|proven|approved)|expert[- ](?:certified|approved|reviewed|verified)|professionally reviewed|certified by|endorsed by|endorses saanjh|approved by (?:a |an )?(?:scholar|clinician|psychologist|doctor|expert)/i;
const NEGATION=/\b(?:not|no|never|without|nor|cannot|can't|isn't|aren't|don't|doesn't|until|unless|avoid|neither|must not|do not|does not|is not|are not)\b|NOT_|_NOT|\bor equivalent\b|\bprohibited\b/i;
export function scanClaims(text:string,file:string):Finding[]{
 return text.split(/\r?\n/).flatMap((line,i)=>CLAIM.test(line)&&!NEGATION.test(line)?[{file,id:`line ${i+1}`,message:`unsupported claim: "${line.trim().slice(0,120)}"`}]:[]);
}
/** Repo-relative paths mentioned in docs must exist (gitignored private files are allowed by name). */
const ALLOWED_ABSENT=new Set(['data/gita-research-translations-private.json','data/selected-source-text.json','cloud-config.json','.local-reports/']);
export function checkLocalPaths(text:string,file:string,exists=(p:string)=>fs.existsSync(path.join(ROOT,p))):Finding[]{
 const out:Finding[]=[];const dir=path.posix.dirname(file);
 for(const m of text.matchAll(/`((?:data|qa|scripts|src|tests|docs)\/[\w./-]+\.\w+)`/g))if(!ALLOWED_ABSENT.has(m[1])&&!exists(m[1]))out.push({file,message:`referenced path does not exist: ${m[1]}`});
 for(const m of text.matchAll(/\]\((?!https?:|#|mailto:)([^)\s]+)\)/g)){const p=path.posix.normalize(path.posix.join(dir,m[1].split('#')[0]));if(!exists(p))out.push({file,message:`broken link: ${m[1]}`});}
 for(const m of text.matchAll(/^\| `?([A-Z_]+\.(?:csv|md|json))`? \|/gm)){const p=path.posix.join(dir,m[1]);if(!exists(p))out.push({file,message:`listed file missing: ${m[1]}`});}
 return out;
}

const read=(p:string)=>fs.readFileSync(path.join(ROOT,p),'utf8');
export function runAll():Result{
 const errors:Finding[]=[],provisional:Record<string,string[]>={},checked:Record<string,number>={};
 const merge=(r:Result)=>{errors.push(...r.errors);Object.assign(provisional,r.provisional);Object.assign(checked,r.checked);};
 const guard=(file:string,fn:()=>void)=>{try{fn();}catch(e:any){errors.push({file,message:`cannot parse: ${e.message}`});}};
 let sanskrit=new Set<string>(),library:any[]=[];
 guard('data/gita-sanskrit-700.json',()=>{const g=JSON.parse(read('data/gita-sanskrit-700.json'));sanskrit=new Set(g.verses.map((v:any)=>v.reference));if(sanskrit.size!==700)errors.push({file:'data/gita-sanskrit-700.json',message:`expected 700 unique references, found ${sanskrit.size}`});});
 guard('qa/parenting-playbooks-50.json',()=>{library=JSON.parse(read('qa/parenting-playbooks-50.json'));});
 guard('data/verses.json',()=>{const v=JSON.parse(read('data/verses.json'));const ids=new Set<string>();
  for(const x of v){if(ids.has(x.id))errors.push({file:'data/verses.json',id:x.id,message:'duplicate id'});ids.add(x.id);
   if(!sanskrit.has(x.reference))errors.push({file:'data/verses.json',id:x.id,message:'reference not in Sanskrit corpus'});
   if(x.is_quote!==false)errors.push({file:'data/verses.json',id:x.id,message:'editorial paraphrase must be is_quote:false'});
   if(!/not_expert_verified|draft/.test(x.status))errors.push({file:'data/verses.json',id:x.id,message:`status "${x.status}" needs a matching approval record`});}
  checked.editorial_verse_records=v.length;});
 guard(`${PACK}/GITA_REVIEW_REGISTER.csv`,()=>merge(checkGitaRows(parseCsv(read(`${PACK}/GITA_REVIEW_REGISTER.csv`)),sanskrit)));
 guard(`${PACK}/PARENTING_PLAYBOOK_REVIEW_REGISTER.csv`,()=>merge(checkPlaybookRows(parseCsv(read(`${PACK}/PARENTING_PLAYBOOK_REVIEW_REGISTER.csv`)),library)));
 guard(`${PACK}/TRANSLATION_RIGHTS_REGISTER.csv`,()=>merge(checkRightsRows(parseCsv(read(`${PACK}/TRANSLATION_RIGHTS_REGISTER.csv`)))));
 guard(`${PACK}/MVP_SITUATION_REGISTER.csv`,()=>merge(checkMvpRows(parseCsv(read(`${PACK}/MVP_SITUATION_REGISTER.csv`)),library)));
 guard(`${PACK}/BENCHMARK_RUN_REGISTER.csv`,()=>{const rows=parseCsv(read(`${PACK}/BENCHMARK_RUN_REGISTER.csv`));const k=new Set<string>();
  for(const r of rows){const key=r.case_id+'/'+r.language;if(k.has(key))errors.push({file:`${PACK}/BENCHMARK_RUN_REGISTER.csv`,id:key,message:'duplicate case/language'});k.add(key);}
  checked.benchmark_rows=rows.length;});
 for(const f of ['qa/trust-eval/sealed/holdout-v1.json','qa/trust-eval/sealed/safeguarding-v1.json','qa/trust-eval/development/dev-register-v1.json','qa/trust-eval/development/dev-multilingual-v1.json'])
  guard(f,()=>{const ids=JSON.parse(read(f)).cases.map((c:any)=>c.id);if(new Set(ids).size!==ids.length)errors.push({file:f,message:'duplicate case IDs'});});
 const docs=[...fs.readdirSync(path.join(ROOT,PACK)).filter(f=>f.endsWith('.md')).map(f=>`${PACK}/${f}`),'qa/trust-eval/README.md','qa/trust-eval/sealed/CHANGELOG.md','EVIDENCE_AND_ACCEPTANCE_PROTOCOL.md'];
 for(const f of docs)guard(f,()=>{const t=read(f);errors.push(...scanClaims(t,f),...checkLocalPaths(t,f));});
 for(const f of ['saanjh-preview.html','index.html'])guard(f,()=>errors.push(...scanClaims(read(f),f)));
 checked.documents_scanned=docs.length+2;
 return {errors,provisional,checked};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const r=runAll();
 console.log('Checked:',JSON.stringify(r.checked));
 for(const [k,v] of Object.entries(r.provisional))console.log(`Provisional (not approved, kept visible) ${k}: ${v.length}${v.length?` — ${v.slice(0,12).join(', ')}${v.length>12?', …':''}`:''}`);
 if(r.errors.length){console.error(`\nFAIL: ${r.errors.length} provenance/integrity error(s)`);for(const e of r.errors)console.error(`- ${e.file}${e.id?` [${e.id}]`:''}: ${e.message}`);process.exitCode=1;}
 else console.log('\nPASS: no provenance or integrity errors. Provisional records remain provisional; this is not a review or certification.');
}
