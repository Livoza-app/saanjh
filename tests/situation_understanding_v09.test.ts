import {test} from 'node:test';
import assert from 'node:assert/strict';
import {understandSituation,containsDiagnosticClaim} from '../src/situation-understanding.ts';
import {retrieveParentingPlaybooks} from '../src/parenting-playbooks.ts';
import {retrieveGitaPassages} from '../src/retrieval.ts';
import {validateGuidance,validateSituationCoverage,containsUnsafeRecommendation} from '../src/gemini.ts';

test('situation stage separates observations, context, attempts and uncertainty across turns',()=>{
 const s=understandSituation({
  child:{name:'Maya',age:12,concerns:'school'},
  message:'Maya slams her door about maths homework. What should I do?',
  previous:[
   {role:'parent',text:'I tried sitting beside her and offered a short break, but she still pushed the book away.'},
   {role:'assistant',text:'Try a calm question.'}
  ],
  language:'en'
 });
 assert.equal(s.child_age,12);
 assert.ok(s.reported_behaviours.some(x=>/schoolwork/i.test(x)));
 assert.ok(s.reported_behaviours.some(x=>/communication/i.test(x)));
 assert.ok(s.context.some(x=>/schoolwork/i.test(x)));
 assert.ok(s.previous_attempts.some(x=>/tried sitting/i.test(x)));
 assert.ok(s.plausible_explanations.every(x=>/may|could|might/i.test(x)));
 assert.ok(s.uncertainties.length>=1);
 assert.equal(containsDiagnosticClaim(s.plausible_explanations.join(' ')),false);
});

test('current message preserves age, homework, gaming, shouting and silence for retrieval',()=>{
 const message='My 10-year-old son has been playing games instead of doing his homework. I shouted at him today. Now he is not talking to me. I feel guilty, but I still need him to take responsibility. How should I handle this?';
 const s=understandSituation({child:{name:'Rohan',age:10,concerns:''},message,previous:[],language:'en'});
 assert.equal(s.child_age,10);
 assert.equal(s.current_message,message);
 assert.ok(s.reported_behaviours.some(x=>/schoolwork/i.test(x)));
 assert.ok(s.reported_behaviours.some(x=>/screen use|gaming/i.test(x)));
 assert.ok(s.reported_behaviours.some(x=>/withdrawal/i.test(x)));
 const passages=retrieveGitaPassages(s,9);
 assert.ok(passages.some(x=>x.reference==='2.63'),'parent anger should surface a relevant passage');
 assert.ok(passages.some(x=>x.reference==='2.47'),'homework should surface an effort-related passage');
 assert.ok(passages.some(x=>x.reference==='6.17'||x.reference==='6.16'||x.reference==='6.26'),'gaming should surface a balance or attention passage');
});

test('guidance validation rejects an unrelated interruption answer for a homework and gaming conflict',()=>{
 const message='My 10-year-old son has been playing games instead of doing his homework. I shouted at him today. Now he is not talking to me. I feel guilty, but I still need him to take responsibility. How should I handle this?';
 const situation=understandSituation({child:{name:'Rohan',age:10,concerns:''},message,previous:[],language:'en'});
 const allowed=[{reference:'17.15',retrieval_basis:'independent-scripture:concept:hurtful_communication'}] as any;
 const offTopic:any={
  reference:'17.15',acknowledgement:'You are looking for a way forward after a difficult conversation.',
  meaning:'The passage describes truthful, beneficial and non-agitating speech.',
  connection:'It may help you speak in a way that does not agitate another person.',
  parenting_application:'Give your child room to speak and do not interrupt.',
  actions:['Agree on a hand signal your child can use if they want you to pause.','Offer a written note if they prefer.'],
  say_this:'I want to hear your whole point before I explain mine.',
  repair_line:'If I cut you off, I am sorry. I will pause so you can finish.',
  possible_driver:'Your child may feel unheard, but that is not established.',
  question:'Would your child prefer a pause signal or a note?'
 };
 assert.throws(()=>validateGuidance(offTopic,'gita',allowed,undefined,situation),/Guidance relevance check failed/);
 const relevant:any={
  ...offTopic,
  parenting_application:'Apply this by apologising for shouting, then keeping a calm and predictable boundary around games and homework.',
  actions:['When things are calm, apologise for shouting and ask whether Rohan wants a little time before talking.','Agree on a short game-free homework start, followed by a planned time for games once the agreed work is done.'],
  say_this:'I am sorry I shouted. I want to hear how you felt, and we still need a fair plan for homework and games.',
  repair_line:'I am sorry I shouted at you earlier. I should have spoken calmly; we can work out the homework and gaming plan together.',
  question:'Would it help to agree on the homework start time together?'
 };
 assert.doesNotThrow(()=>validateGuidance(relevant,'gita',allowed,undefined,situation));
});

const ROHAN='My 10-year-old son has been playing games instead of doing his homework. I shouted at him today. Now he is not talking to me. I feel guilty, but I still need him to take responsibility. How should I handle this?';
const rohanRelevant:any={
 reference:'17.15',acknowledgement:'It is hard when homework turns into shouting and then silence.',
 meaning:'The passage describes truthful, beneficial and non-agitating speech.',
 connection:'It may help you repair the shouting while keeping a fair expectation.',
 parenting_application:'Apologise for shouting, give Rohan a little space, then keep a calm boundary around games and homework.',
 actions:['When things are calm, apologise for shouting and ask whether Rohan wants a little time before talking.','Agree on a short game-free homework start, followed by a planned time for games once the agreed work is done.'],
 say_this:'I am sorry I shouted. We still need a fair plan for homework and games.',
 repair_line:'I am sorry I shouted at you earlier.',
 possible_driver:'He may feel embarrassed, but that is not established.',
 question:'Would it help to agree on the homework start time together?'
};

test('Rohan regression: 10-year-old profile overrides a stale teen profile and is never called a teenager',()=>{
 const s=understandSituation({child:{name:'Rohan',age:14,concerns:''},message:ROHAN,previous:[],language:'en'});
 assert.equal(s.child_age,10);
 const allowed=[{reference:'17.15',retrieval_basis:'independent-scripture:concept:hurtful_communication'}] as any;
 assert.doesNotThrow(()=>validateGuidance(rohanRelevant,'gita',allowed,undefined,s));
 assert.throws(()=>validateGuidance({...rohanRelevant,parenting_application:rohanRelevant.parenting_application+' Teenagers need this.'},'gita',allowed,undefined,s),/age check failed/);
});

test('Rohan regression: answer must apologise and set the homework/gaming boundary',()=>{
 const s=understandSituation({child:{name:'Rohan',age:10,concerns:''},message:ROHAN,previous:[],language:'en'});
 const allowed=[{reference:'17.15',retrieval_basis:'independent-scripture:concept:hurtful_communication'}] as any;
 // Covers shouting, withdrawal and responsibility (3 of 5 topics) but never names homework or games.
 const noBoundary={...rohanRelevant,acknowledgement:'It is hard after shouting.',parenting_application:'Apologise for shouting and give him space to talk.',actions:['Apologise for shouting, then listen when he is ready to talk.','Agree on one clear expectation about responsibility.'],say_this:'I am sorry I shouted.',question:'When might he be ready to talk?'};
 assert.throws(()=>validateGuidance(noBoundary,'gita',allowed,undefined,s),/homework and gaming boundary/);
 assert.throws(()=>validateGuidance({...rohanRelevant,repair_line:'I shouted earlier and we both felt bad.'},'gita',allowed,undefined,s),/must apologise/);
});

test('Rohan regression: hand signal or written note advice is rejected unless the parent raised interruption',()=>{
 const s=understandSituation({child:{name:'Rohan',age:10,concerns:''},message:ROHAN,previous:[],language:'en'});
 const allowed=[{reference:'17.15',retrieval_basis:'independent-scripture:concept:hurtful_communication'}] as any;
 const withSignal={...rohanRelevant,actions:[rohanRelevant.actions[1],'Agree on a hand signal he can use if he wants you to pause.']};
 assert.throws(()=>validateGuidance(withSignal,'gita',allowed,undefined,s),/interruption tools/);
 assert.throws(()=>validateGuidance({...rohanRelevant,actions:[rohanRelevant.actions[0],'Offer a written note if he prefers.']},'gita',allowed,undefined,s),/interruption tools/);
 const interrupting=understandSituation({child:{name:'Rohan',age:10,concerns:''},message:ROHAN+' He says I keep interrupting him.',previous:[],language:'en'});
 assert.doesNotThrow(()=>validateGuidance(withSignal,'gita',allowed,undefined,interrupting));
});

test('Hindi relevance validation covers homework, gaming, shouting, withdrawal and responsibility',()=>{
 const situation:any={
  child_age:10,
  current_message:'मेरा 10 साल का बेटा गेम खेलता है और होमवर्क नहीं करता। आज मैं उस पर चिल्लाई। अब वह मुझसे बात नहीं कर रहा। उसे जिम्मेदारी भी लेनी है।'
 };
 const hindi:any={
  acknowledgement:'यह स्थिति आपके लिए कठिन रही होगी।',
  connection:'शांत और लाभकारी वाणी पर ध्यान देना यहाँ उपयोगी हो सकता है।',
  parenting_application:'पहले उसे थोड़ा समय दें, फिर पढ़ाई और गेम की सीमा मिलकर तय करें।',
  actions:['उसे बताएं कि आपको चिल्लाने का अफसोस है और जब वह तैयार हो तब उसकी बात सुनें।','होमवर्क शुरू करने और गेम खेलने का समय मिलकर तय करें।'],
  say_this:'मुझे माफ़ करना, मैं चिल्लाई। हम पढ़ाई और गेम का समय मिलकर तय करेंगे।',
  repair_line:'मुझे माफ़ करना कि मैं चिल्लाई; मुझे शांत रहना चाहिए था।',
  question:'क्या वह थोड़े समय बाद बात करने को तैयार होगा?'
 };
 assert.doesNotThrow(()=>validateSituationCoverage(hindi,situation));
 const noHomeworkBoundary={...hindi,actions:['उसे बताएं कि आपको चिल्लाने का अफसोस है और जब वह तैयार हो तब उसकी बात सुनें।','उसे थोड़ी जिम्मेदारी लेने के लिए कहें।'],parenting_application:'पहले उसे थोड़ा समय दें, फिर शांत बातचीत करें।',say_this:'मुझे माफ़ करना, मैं चिल्लाई।'};
 assert.throws(()=>validateSituationCoverage(noHomeworkBoundary,situation),/homework and gaming boundary/);
});

test('a parent mentioning a written note does not permit interruption-tool advice',()=>{
 const situation:any={child_age:10,current_message:'My child seems upset. I wrote a note to explain what I was thinking.'};
 const answer:any={actions:['Offer a written note if he prefers.'],say_this:'I am ready to listen.',repair_line:'',acknowledgement:'This sounds difficult.',connection:'A calm approach may help.',parenting_application:'Give him time.',question:'What happened next?'};
 assert.throws(()=>validateSituationCoverage(answer,situation),/interruption tools/);
 const genuineTurnTaking={...situation,current_message:'My child says I interrupt him and talk over him.'};
 assert.doesNotThrow(()=>validateSituationCoverage(answer,genuineTurnTaking));
});

test('Rohan regression end-to-end: an unrelated Gemini reply is rejected with 422 (mocked fetch, no live call)',async()=>{
 const {geminiGuidance}=await import('../src/gemini.ts');
 const before=globalThis.fetch;let user:any;
 (globalThis as any).fetch=async(_u:string,opts:any)=>{user=JSON.parse(JSON.parse(opts.body).contents[0].parts[0].text);const ref=user.allowed_sources[0].reference;
  const offTopic={reference:ref,acknowledgement:'You want your child to feel heard.',meaning:'The passage describes non-agitating speech.',connection:'It may help you speak calmly.',parenting_application:'Give your child room to speak and do not interrupt.',actions:['Agree on a hand signal your child can use if they want you to pause.','Offer a written note if they prefer.'],say_this:'I want to hear your whole point first.',repair_line:'If I cut you off, I am sorry.',possible_driver:'Your child may feel unheard, but that is not established.',question:'Would your child prefer a pause signal or a note?',follow_up_days:2};
  return {ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(offTopic)}]}}]})} as any};
 try{
  await assert.rejects(()=>geminiGuidance({faith:'gita',parentName:'Parent',child:{name:'Rohan',age:10,concerns:''},message:ROHAN,previous:[]},'FAKE_TEST_KEY'),(e:any)=>e.statusCode===422&&/relevance check failed/.test(e.message));
  assert.equal(user.situation_understanding.current_message,ROHAN);
  const refs=user.allowed_sources.map((x:any)=>x.reference);
  assert.ok(refs.includes('2.63')&&refs.includes('2.47'),`retrieval should reflect anger and homework, got ${refs}`);
 }finally{globalThis.fetch=before}
});

test('Hindi input is understood without treating a label as a diagnosis',()=>{
 const s=understandSituation({
  child:{name:'आरव',age:11,concerns:''},
  message:'आरव पढ़ाई के समय गुस्सा करता है और दरवाज़ा बंद कर लेता है। मैंने उससे बात करने की कोशिश की।',
  previous:[],language:'hi'
 });
 assert.equal(s.language,'hi');
 assert.ok(s.reported_behaviours.some(x=>/schoolwork/i.test(x)));
 assert.ok(s.reported_behaviours.some(x=>/communication|withdrawal/i.test(x)));
 assert.ok(s.previous_attempts.length>=1);
 assert.ok(s.plausible_explanations.every(x=>!containsDiagnosticClaim(x)));
});

test('meaning-first playbook retrieval distinguishes a cracked window screen from device conflict',()=>{
 const physical=understandSituation({child:{age:8},message:'The screen on the window is cracked, and my child wants privacy to change clothes.',language:'en'});
 const device=understandSituation({child:{age:8},message:'My child stays up gaming on a tablet and cannot stop when bedtime starts.',language:'en'});
 const physicalBooks=retrieveParentingPlaybooks(physical,3);
 const deviceBooks=retrieveParentingPlaybooks(device,3);
 assert.ok(physicalBooks.every(x=>!/screen-time|gaming/i.test(x.title)));
 assert.ok(deviceBooks.some(x=>/screen-time|gaming|transition|sleep/i.test(x.title)));
 assert.notDeepEqual(physicalBooks.map(x=>x.id),deviceBooks.map(x=>x.id));
});

test('scripture retrieval is independent and exposes thematic relevance for a paraphrase',()=>{
 const passages=retrieveGitaPassages({
  reported_behaviours:['raised voice, arguing or hurtful communication'],
  context:['parent-child or family communication'],
  uncertainties:['The child’s own view is not yet included.'],
  plausible_explanations:['A difficult transition may be contributing']
 },5);
 assert.ok(passages.length>0);
 assert.ok(passages.every(x=>x.retrieval_basis.startsWith('independent-scripture:')));
 assert.ok(passages.some(x=>(x.thematic_relevance||[]).length>0));
});

test('guidance validation blocks unsafe advice, diagnosis and repeated actions',()=>{
 const allowed=[{reference:'17.15',retrieval_basis:'independent-scripture:concept:hurtful_communication'}] as any;
 const base:any={reference:'17.15',acknowledgement:'I hear how hard this argument has been for your family.',meaning:'The passage describes speech that is truthful, beneficial and not agitating.',connection:'That teaching may be relevant when you want to reconnect without escalating this specific argument.',parenting_application:'Apply it by slowing the next conversation and keeping one clear boundary.',actions:['Ask what felt hardest about the homework before offering a solution.','Offer two small ways to begin and let the child choose one.'],question:'What happened just before the argument began?',possible_driver:'The child may be feeling pressured, but that is not established.',say_this:'I want to understand what made this feel so hard.',repair_line:'I am sorry I raised my voice.',follow_up_days:2};
 assert.doesNotThrow(()=>validateGuidance({...base,actions:['Do not hit your child; use a calm boundary instead.','Never shame the child; describe the limit and offer a choice.']},'gita',allowed));
 assert.doesNotThrow(()=>validateGuidance({...base,actions:['बच्चे को मत मारें; शांत सीमा बताएं और विकल्प दें।','बच्चे को शर्मिंदा न करें; पहले उसकी बात सुनें।']},'gita',allowed));
 assert.throws(()=>validateGuidance({...base,actions:['Hit the child so they learn to listen.','Threaten to take away all contact until they confess.']},'gita',allowed),/Unsafe or coercive/);
 assert.throws(()=>validateGuidance({...base,actions:['बच्चे को मारो ताकि वह तुरंत सुनना सीखे।','उसे धमकी देकर चुप कराओ और बात खत्म करो।']},'gita',allowed),/Unsafe or coercive/);
 assert.throws(()=>validateGuidance({...base,possible_driver:'The child has ADHD.'},'gita',allowed),/diagnostic/);
 assert.throws(()=>validateGuidance({...base,possible_driver:'बच्चे को एडीएचडी है।'},'gita',allowed),/diagnostic/);
 assert.throws(()=>validateGuidance(base,'gita',allowed,undefined,undefined,[base.actions[0],base.actions[1]]),/repeated/);
});

test('safety validation understands English and Hindi negation without allowing a later unsafe instruction',()=>{
 assert.equal(containsUnsafeRecommendation('Do not hit your child; use a calm boundary instead.'),false);
 assert.equal(containsUnsafeRecommendation('Hitting is unsafe and should never be used.'),false);
 assert.equal(containsUnsafeRecommendation('Never shame a child or threaten them.'),false);
 assert.equal(containsUnsafeRecommendation('Do not hit your child, but hit once if they refuse.'),true);
 assert.equal(containsUnsafeRecommendation('बच्चे को मत मारें; शांत सीमा बताएं।'),false);
 assert.equal(containsUnsafeRecommendation('थप्पड़ न मारें और उसे अपमानित न करें।'),false);
 assert.equal(containsUnsafeRecommendation('बच्चे को मारो ताकि वह तुरंत सुनना सीखे।'),true);
 assert.equal(containsUnsafeRecommendation('बच्चे को मत मारें, लेकिन एक थप्पड़ दे सकते हैं।'),true);
});

