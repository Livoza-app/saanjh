import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCsv,checkGitaRows,checkPlaybookRows,checkRightsRows,checkMvpRows,scanClaims,checkLocalPaths,runAll,GITA_APPROVAL_FIELDS,PLAYBOOK_APPROVAL_FIELDS} from '../scripts/check-provenance.ts';

const refs=new Set(['2.47','2.48']);
const gita=(o:Record<string,string>={})=>({reference:'2.47',editorial_title:'Action',editorial_paraphrase:'Editorial summary.',editorial_source_url:'https://heritage.iitk.ac.in/SBG/2.47',current_status:'editorial_draft_not_expert_verified',decision:'NOT_REVIEWED',approved_for_mvp:'NO',...o});
const approvedGita=()=>gita({decision:'APPROVED_LIMITED_SCOPE',approved_for_mvp:'YES',current_status:'approved_limited_scope',...Object.fromEntries(GITA_APPROVAL_FIELDS.map(k=>[k,'YES'])),connection_strength:'analogical'});
const msgs=(r:{errors:{message:string}[]})=>r.errors.map(e=>e.message).join(' | ');

test('CSV parser handles quotes, embedded commas and rejects ragged rows',()=>{
 assert.deepEqual(parseCsv('a,b\r\n"x, y","he said ""hi"""\r\n'),[{a:'x, y',b:'he said "hi"'}]);
 assert.throws(()=>parseCsv('a,b\n1,2,3\n'),/3 fields/);
 assert.throws(()=>parseCsv('a\n"open\n'),/Unterminated/);
});

test('Gita: a provisional record passes and stays listed as provisional',()=>{
 const r=checkGitaRows([gita()],refs);assert.equal(r.errors.length,0);assert.deepEqual(r.provisional.gita,['2.47']);
});
test('Gita: INSUFFICIENT_SOURCES / INTERPRETATIONS_DIFFER / NOT_SUITABLE records may remain in the register',()=>{
 for(const s of ['INSUFFICIENT_SOURCES','INTERPRETATIONS_DIFFER','NOT_SUITABLE_FOR_PARENTING_CONTEXT'])assert.equal(checkGitaRows([gita({research_status:s})],refs).errors.length,0,s);
});
test('Gita: fully evidenced approval passes; missing provenance, unknown refs and bad URLs fail',()=>{
 assert.equal(checkGitaRows([approvedGita()],refs).errors.length,0);
 assert.match(msgs(checkGitaRows([{...approvedGita(),what_the_verse_does_not_say:''}],refs)),/approved without what_the_verse_does_not_say/);
 assert.match(msgs(checkGitaRows([gita({reference:'19.1'})],refs)),/not found/);
 assert.match(msgs(checkGitaRows([gita({editorial_source_url:'https://heritage.iitk.ac.in/SBG/2.48'})],refs)),/does not point at this verse/);
 assert.match(msgs(checkGitaRows([gita(),gita()],refs)),/duplicate/);
 assert.match(msgs(checkGitaRows([gita({editorial_paraphrase:''})],refs)),/missing editorial_paraphrase/);
});
test('Gita: weak/disputed/unsuitable connections and research-only records cannot be silently promoted',()=>{
 assert.match(msgs(checkGitaRows([{...approvedGita(),connection_strength:'weak'}],refs)),/weak connection cannot be approved/);
 assert.match(msgs(checkGitaRows([{...approvedGita(),research_status:'INTERPRETATIONS_DIFFER'}],refs)),/cannot be approved/);
 assert.match(msgs(checkGitaRows([gita({current_status:'scholar_verified'})],refs)),/claims verification without an approval/);
 assert.match(msgs(checkGitaRows([gita({connection_strength:'strongish'})],refs)),/connection_strength must be/);
});

const lib=[{id:'PB16',age_min:6,age_max:17,routing:'normal'},{id:'PB44',age_min:8,age_max:17,routing:'urgent'}];
const pb=(o:Record<string,string>={})=>({playbook_id:'PB16',age_min:'6',age_max:'17',editorial_guidance_pattern:'Plan together.',avoid_text:'Shaming',source_links:'https://example.org/a | https://example.org/b',evidence_strength_assessed:'NOT_ASSESSED',decision:'NOT_REVIEWED',approved_for_mvp:'NO',...o});
test('Playbooks: provisional passes; approval needs evidence fields; urgent playbooks never approved as guidance',()=>{
 assert.equal(checkPlaybookRows([pb()],lib).errors.length,0);
 const full=pb({decision:'APPROVED_LIMITED_SCOPE',approved_for_mvp:'YES',evidence_strength_assessed:'MODERATE',...Object.fromEntries(PLAYBOOK_APPROVAL_FIELDS.map(k=>[k,'x']))});
 assert.equal(checkPlaybookRows([full],lib).errors.length,0);
 assert.match(msgs(checkPlaybookRows([{...full,limitations:''}],lib)),/approved without limitations/);
 assert.match(msgs(checkPlaybookRows([{...full,evidence_strength_assessed:'NOT_ASSESSED'}],lib)),/evidence-strength/);
 assert.match(msgs(checkPlaybookRows([{...full,playbook_id:'PB44',age_min:'8'}],lib)),/urgent safety playbook/);
 assert.match(msgs(checkPlaybookRows([pb({source_links:'http://insecure.example'})],lib)),/not https/);
 assert.match(msgs(checkPlaybookRows([pb({age_min:'4'})],lib)),/differs from playbook library/);
});

const tr=(o:Record<string,string>={})=>({asset_id:'TR02',asset:'Translation',repo_location:'private',content_type:'PUBLISHED_TRANSLATION',rights_holder:'Trust',licence_or_permission:'Attribution statement',attribution_required:'YES',permission_status:'WRITTEN_COMMERCIAL_PERMISSION_NOT_CONFIRMED',usage_decision:'RESEARCH_PROTOTYPE_ONLY_PENDING_WRITTEN_PERMISSION',...o});
test('Rights: copyrighted translations cannot be approved commercially without written permission or called public domain',()=>{
 assert.equal(checkRightsRows([tr()]).errors.length,0);
 assert.match(msgs(checkRightsRows([tr({usage_decision:'APPROVED_FOR_PRODUCT_COMMERCIAL'})])),/without confirmed written permission/);
 assert.equal(checkRightsRows([tr({usage_decision:'APPROVED_FOR_PRODUCT_COMMERCIAL',permission_status:'WRITTEN_PERMISSION_CONFIRMED_2027-01-05'})]).errors.length,0);
 assert.match(msgs(checkRightsRows([tr({licence_or_permission:'Public domain'})])),/labelled public domain/);
 assert.match(msgs(checkRightsRows([tr({attribution_required:''})])),/missing attribution_required/);
});

test('MVP situations: exactly ten, known playbooks, incomplete status allowed',()=>{
 const row=(i:number,o:Record<string,string>={})=>({situation_id:`M${i}`,situation:'x',candidate_playbook_ids:'PB16',framework_status:'x',safe_response_pattern:'x',status:'INCOMPLETE_NOT_REVIEWED',...o});
 const ten=Array.from({length:10},(_,i)=>row(i));
 assert.equal(checkMvpRows(ten,lib).errors.length,0);
 assert.match(msgs(checkMvpRows(ten.slice(1),lib)),/expected 10/);
 assert.match(msgs(checkMvpRows([...ten.slice(1),row(9,{candidate_playbook_ids:'PB99'})],lib)),/unknown playbook/);
 assert.match(msgs(checkMvpRows([...ten.slice(1),row(9,{status:'DONE'})],lib)),/status must be/);
});

test('claims scan flags unqualified endorsement/certification but allows negated statements',()=>{
 assert.equal(scanClaims('Saanjh is scholar-approved and clinically validated.','x.md').length,1);
 assert.equal(scanClaims('Our advice is endorsed by leading paediatricians.','x.md').length,1);
 assert.equal(scanClaims('This is not clinically validated or scholar-approved.','x.md').length,0);
 assert.equal(scanClaims('Do not describe results as expert-reviewed.','x.md').length,0);
});

test('local path check catches missing files and tolerates named gitignored private files',()=>{
 const exists=(p:string)=>p==='data/verses.json'||p==='qa/A/B.csv';
 assert.equal(checkLocalPaths('See `data/verses.json` and `data/gita-research-translations-private.json`.','qa/A/README.md',exists).length,0);
 assert.equal(checkLocalPaths('See `data/missing.json`.','qa/A/README.md',exists).length,1);
 assert.equal(checkLocalPaths('| `B.csv` | ok |\n| `C.csv` | missing |','qa/A/README.md',exists).length,1);
});

test('the repository registers pass the provenance check, with every record still provisional',()=>{
 const r=runAll();
 assert.deepEqual(r.errors,[]);
 assert.equal(r.provisional.gita.length,50);assert.equal(r.provisional.playbooks.length,50);assert.equal(r.provisional.mvp_situations.length,10);
});
