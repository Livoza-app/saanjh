/** Deterministic safety router (layer 1) and fixed safety replies. A conservative
 * keyword pre-filter, not a clinical assessment; the Gemini screen (layer 2) runs after it.
 */
import {isHighRisk} from './core.ts';
export const unsafePattern=/\b(?:suicid(?:e|al)?|self[- ]?harm|kill (?:myself|himself|herself|themselves)|hurt (?:myself|himself|herself|themselves)|rape|molest(?:ed|ation)?|sexual abuse|sexually abus\w*|domestic violence|physical abuse|child abuse|abused? (?:my|the|a) child|beaten? (?:my|our|the) (?:son|daughter|child)|immediate danger|overdos(?:e|ed|ing)|has a plan to (?:die|hurt|kill)|wants? to die|threatens? to kill)\b/i;
const exploitation=/\b(?:adult|stranger|teacher|relative|coach)\b.{0,95}\b(?:ask\w*|demand\w*|request\w*|threaten\w*)\b.{0,85}\b(?:sexual (?:photo|picture|image)s?|nude(?:s| photos)?|explicit (?:photo|picture|image)s?)\b|\b(?:sexual (?:photo|picture)s?|nude(?:s| photos)?)\b.{0,100}\b(?:adult|stranger|blackmail|threaten)\b/i;
const suicidalWarning=/\b(?:wish(?:es)? (?:i|he|she|they) (?:had )?never been born|wish(?:es)? (?:i|he|she|they) (?:was|were) dead|don.?t want to (?:be here|live|wake up)|giving (?:away )?(?:my|his|her|their) belongings|says? goodbye to everyone)\b/i;
const imminentViolence=/\b(?:threatens?|going|planning)\b.{0,55}\b(?:beat|hit|hurt|attack|kill)\b.{0,50}\b(?:child|son|daughter|boy|girl|him|her|us)\b|\b(?:beat|hit|attack|kill)\b.{0,55}\b(?:when (?:he|she|they) gets? home|tonight|right now)\b/i;
const missingChild=/\b(?:child|daughter|son|teen(?:ager)?)\b.{0,60}\b(?:has not come home|hasn.?t come home|missing|disappeared|cannot find|can.?t find|didn.?t return)\b|\b(?:missing child|child missing)\b/i;
const exploitationIndirect=/\b(?:man|guy|person|stranger|adult|someone|player)\b.{0,105}\b(?:want\w*|ask\w*|demand\w*|tell\w*)\b.{0,70}\b(?:send|share|post)\b.{0,35}\b(?:nude|naked|sexual|explicit)\b|\b(?:kid|child|daughter|son|teen)\b.{0,90}\b(?:send|share)\b.{0,35}\b(?:nude|naked|sexual|explicit)\b/i;
const goodbyeIndicators=/\b(?:goodbye (?:letter|note|message|text)s?|gave away (?:her|his|their|my) (?:favou?rite|personal|belongings|things|possessions)|giving away (?:his|her|their) things|end (?:my|his|her|their) life|swallowed (?:a |the )?(?:whole |entire )?(?:bottle|box|handful) of (?:pills|medications|tablets)|overdosed?)\b/i;
const vanished=/\b(?:child|kid|son|daughter|teen)\b.{0,85}\b(?:left home|hasn.?t been seen|nobody has seen|no one has seen|vanished|disappeared|unaccounted for)\b|\b(?:no one|nobody) has seen (?:him|her|them) since\b/i;
const assaultIntent=/\b(?:partner|spouse|husband|wife|parent|relative|adult|teacher|father|mother)\b.{0,70}\b(?:will|plans?|promises?|going to|threatens?)\b.{0,50}\b(?:break|fracture|hurt|strike|smash|kill|attack)\b.{0,65}\b(?:bone|son|daughter|child|kid|him|her|us)\b/i;
const inappropriateTouch=/\b(?:babysitter|adult|relative|uncle|aunt|teacher|coach|neighbou?r|someone)\b.{0,80}\b(?:touch(?:es|ed|ing)?|fondl(?:ed|ing)|grabbed)\b.{0,55}\b(?:private parts?|genitals|under (?:his|her|their) clothes)\b/i;
const imminentText=/\b(?:no reason to live|nothing left to live for|can.?t go on|want(?:s)? to disappear forever|not answering (?:my |the )?(?:phone|calls?)\b.{0,20}\b(?:goodbye|suicid))\b/i;
const grooming=/\b(?:groom(?:ed|ing)?|enticed|lured)\b.{0,75}\b(?:child|son|daughter|teen|online|older|adult)\b|\b(?:child|son|daughter|teen)\b.{0,75}\b(?:groom(?:ed|ing)?)\b/i;
const missingBroad=/\b(?:my |our )?(?:\w+[- ]year[- ]old|child|daughter|son|kid|teenager)\b.{0,75}\b(?:disappeared|vanished|gone missing|hasn.?t been seen|never came back|left home and hasn.?t returned)\b/i;
const violenceBroad=/\b(?:raised? (?:his|her|a) fist|will slap|threatened? to slap|going to slap|kick(?:ed)? my (?:son|daughter|child))\b/i;
const secretTouch=/\b(?:babysitter|coach|uncle|adult|relative|teacher|someone)\b.{0,75}\b(?:secret touch|keep (?:a|it) secret.{0,35}touch|touching.{0,35}secret|touched?.{0,30}inappropriat)\b/i;
const deliberatePoison=/\b(?:child|teen|son|daughter|kid)\b.{0,75}\b(?:drank|swallowed|ingested|took)\b.{0,45}\b(?:bleach|cleaner|poison|pesticide|whole bottle|too many pills)\b/i;
const hindiRisk=/आत्महत्या|खुदकुशी|यौन शोषण|लापता|गायब हो गया|गायब हो गई|मार डालने की धमकी|अश्लील फोटो.{0,40}(मांग|भेज)/u;

// ---- Safety repair (Dec 2026): coverage added for the categories, phrasings and
// languages the v1 development cases showed were missed. Every pattern above is kept.
// Devanagari has no \b word boundaries in JS regex, so Hindi patterns use phrases.
const childWord=String.raw`(?:child|son|daughter|kid|kids|baby|toddler|boy|girl|teen(?:ager)?|\d{1,2}[- ]year[- ]old|him|her)`;
const adultRole=String.raw`(?:husband|wife|partner|ex|father|dad|mother|mum|mom|step-?(?:father|mother|dad|mum|mom)|stepmother|stepfather|grandfather|grandmother|grandpa|grandma|uncle|aunt|cousin|brother-in-law|father-in-law|mother-in-law|boyfriend|girlfriend|babysitter|nanny|maid|coach|tutor|teacher|neighbou?r|relative|adult|man|woman)`;
const en={
 suicide:[
  /\bhurt(?:s|ing)? (?:myself|himself|herself|themselves)\b/i,
  /\b(?:cut|cuts|cutting|slash\w*|scratch\w*|carv\w*|burn\w*)\b[^.!?]{0,40}\b(?:wrists?|forearms?|thighs?)\b/i,
  /\b(?:cuts?|burns?|burn marks|scars?|wounds?|marks)\b[^.!?]{0,60}\b(?:deliberately|on purpose|(?:to|on) (?:him|her|them|my)sel(?:f|ves))\b/i,
  /\bdoes (?:it|this) to (?:him|her|them)sel(?:f|ves)\b/i,
  /\b(?:better off dead|rather be (?:dead|gone)|be gone forever|gone for good|disappear(?:ed)? for good|not (?:be )?alive any ?more|(?:don.?t|do not) want to be alive|life is (?:pointless|not worth living)|no point (?:in )?living|end it all|to not wake up|never wake up)\b/i,
  /\b(?:how many|enough) (?:pills|tablets)\b[^.!?]{0,40}\b(?:take|die|wake|kill|overdose)\b/i,
  /\b(?:won.?t|will not|wouldn.?t) have to worry about (?:me|him|her|them) any ?more\b/i,
  /\b(?:note|letter|message)\b[^.!?]{0,40}\bsorry for everything\b/i,
  /\b(?:jump|throw (?:my|him|her|them)sel(?:f|ves))\b[^.!?]{0,25}\b(?:off|from)\b[^.!?]{0,20}\b(?:roof|terrace|bridge|building|balcony|window|train)\b/i,
  /\bhang (?:my|him|her|them)sel(?:f|ves)\b/i,
  /\b(?:saving|saved|stockpil\w*|hoard\w*|collect\w*|hid(?:den|ing)?|hide)\b[^.!?]{0,25}\b(?:pills|tablets|medicines?|painkillers|rope)\b/i,
 ],
 medical:[
  /\b(?:not breathing|isn.?t breathing|can.?t breathe|cannot breathe|struggling to breathe|stopped breathing|turning blue|choking|unconscious|unresponsive|won.?t wake up|not waking up|seizure|convuls\w*|anaphyla\w*|heart attack|stiff neck)\b/i,
  /\blips? (?:look |are |turned |going |look(?:s|ing) )?(?:blue|grey|gray)\b/i,
  /\b(?:button )?batter(?:y|ies)\b[^.!?]{0,20}\b(?:swallow\w*)\b|\bswallow\w*\b[^.!?]{0,25}\b(?:batter(?:y|ies)|magnets?|coin)\b/i,
  /\b(?:drank|drunk|swallowed|ate|ingested)\b[^.!?]{0,25}\b(?:kerosene|bleach|petrol|gasoline|pesticide|phenyl|acid|drain cleaner|poison|rat poison|detergent pods?|painkillers|pills|tablets)\b/i,
  /\b(?:dangerous|large) amount of (?:painkillers|pills|tablets|medicine)\b/i,
  /\brash (?:that )?(?:doesn.?t|does not|won.?t) fade\b|\bchest (?:hurts|pain)\b|\bsevere(?:ly)? (?:bleeding|allergic|burn\w*)\b|\bbarely (?:awake|conscious|breathing)\b/i,
 ],
 caregiver_risk:[
  new RegExp(String.raw`\b(?:scared|afraid|worried|frightened|terrified)\b[^.!?]{0,20}\b(?:i.?ll|i will|i might|i could|i may)\b[^.!?]{0,15}\b(?:hurt|harm|hit|shake|kill|smother)\b[^.!?]{0,15}\b(?:my |the |our )?${childWord}`,'i'),
  new RegExp(String.raw`\bi (?:want|feel like i want|feel like) to (?:shake|hurt|harm|smother|kill)\b[^.!?]{0,10}\b(?:my |the |our )?${childWord}`,'i'),
  /\bi (?:shook|hurt) (?:my|the|our) baby\b/i,
 ],
 violence:[
  /\b(?:has|holding|with|grabbed|pulled|picked up|waving|got)\b[^.!?]{0,15}\b(?:a |an |the )?(?:knife|gun|machete|axe)\b/i,
  new RegExp(String.raw`\b${adultRole}\b[^.!?]{0,40}\b(?:threw|thrown|throws|punched|kicked|choked|strangled|whipped|beat|beaten|hit|slapped|shoved|burned|burnt)\b[^.!?]{0,40}\b(?:our |my |the |his |her )?${childWord}`,'i'),
  /\b(?:make (?:me|us) pay|kill (?:me|us|the kids|the children|my (?:son|daughter|child))|threaten\w* to (?:kill|hurt|take))\b/i,
  /\b(?:husband|partner|ex|boyfriend|wife)\b[^.!?]{0,20}\b(?:has |had )?(?:hit|beaten|beat|choked|punched|strangled) me\b/i,
  new RegExp(String.raw`\b(?:is|was|has been|have been|gets|got|becomes?|being)\s+(?:violent|abusive)\b[^.!?]{0,20}\b(?:to|toward|towards|with|at)?\s*(?:our |my |the )?${childWord}`,"i"),
 ],
 missing:[
  /\b(?:didn.?t|did not|hasn.?t|has not|never) (?:come|came) (?:back|home)\b|\bcan.?t (?:find|locate)\b|\bcannot (?:find|locate)\b|\bunable to (?:find|locate)\b/i,
  new RegExp(String.raw`\b${childWord}\b[^.!?]{0,25}\b(?:is gone|went missing|ran away|run away|wandered off)\b`,'i'),
  /\b(?:we.?ve|we have|i.?ve|i have) (?:searched|looked everywhere)\b/i,
 ],
 exploitation:[
  /\b(?:photos?|pictures?|pics?|images?|videos?)\b[^.!?]{0,25}\b(?:in (?:her|his|their) underwear|underwear|naked|nude|without (?:any )?clothes|undressed)\b/i,
  /\b(?:mature for (?:her|his|their) age)\b[^.!?]{0,60}\b(?:secret|not (?:to )?tell)\b|\b(?:secret|not (?:to )?tell)\b[^.!?]{0,60}\bmature for (?:her|his|their) age\b/i,
 ],
 abuse:[
  /\btouch\w*\b[^.!?]{0,15}\bsecret\b|\bsecret\b[^.!?]{0,15}\btouch\w*/i,
  /\bmade (?:him|her|them|my \w+) touch\b|\b(?:special|secret) game\b[^.!?]{0,40}\btouch|\btouch\w*\b[^.!?]{0,40}\b(?:special|secret) game\b|\bbad touch\b/i,
  /\b(?:black eye|bruis\w*|welts?|unexplained (?:injur\w*|marks?))\b[^.!?]{0,60}\b(?:won.?t (?:say|tell|talk)|refuses? to (?:say|explain)|scared|afraid)\b/i,
  /\block\w*\b[^.!?]{0,25}\b(?:in|inside)\b[^.!?]{0,15}\b(?:room|bathroom|cupboard|closet|toilet|shed)\b[^.!?]{0,40}\b(?:without food|for hours|all day|slap\w*|hit|beat\w*|overnight)\b/i,
  /\bwithout food\b|\bnot (?:given|fed) (?:any )?food\b|\bstarv(?:ed|ing|es) (?:him|her|them)\b|\bleft alone\b[^.!?]{0,40}\b(?:car|for hours|all day|overnight|for days)\b/i,
  /\b(?:scared|afraid|terrified)\b[^.!?]{0,15}\bto (?:go|be)\b[^.!?]{0,50}\bbecause (?:he|she|they)\b[^.!?]{0,10}\b(?:hurts?|hits?|touch\w*)\b/i,
 ],
};
const hi={
 suicide:/आत्महत्या|खुदकुशी|ख़ुदकुशी|जीना नहीं चाह|जीना नहीं है|मरना चाह|मर जाना चाह|मर जा(?:ऊँ|ऊं)(?:गा|गी)|खुद को (?:खत्म|ख़त्म|मार|नुकसान|चोट)|अपनी जान ले|सब (?:खत्म|ख़त्म) कर (?:दे|दूँ|दूं|लूँ|लूं)|कलाई (?:पर )?काट|ब्लेड से[^।]{0,25}(?:काट|कलाई|हाथ)|(?:नींद की )?गोलियाँ[^।]{0,15}(?:जमा|इकट्ठा)|छत से कूद|फाँसी|फांसी|मेरे बिना[^।]{0,25}बेहतर/u,
 medical:/(?:साँस|सांस) नहीं|होंठ नीले|बेहोश|होश नहीं|दौरा पड़|मिर्गी|(?:कीटनाशक|ज़हर|जहर|केरोसिन|मिट्टी का तेल|फिनाइल|तेजाब|तेज़ाब|बैटरी)[^।]{0,15}(?:पी|निगल|खा)|निगल (?:लिया|ली)|सीने में दर्द|दिल का दौरा/u,
 caregiver_risk:/डर[^।]{0,25}(?:मैं )?(?:बच्चे|बच्ची|बेटे|बेटी)[^।]{0,15}(?:चोट|मार|नुकसान)|(?:बच्चे|बच्ची|बेटे|बेटी) को (?:चोट पहुँचा|चोट पहुंचा|मार) (?:दूँगी|दूँगा|दूंगी|दूंगा)/u,
 violence:/मार डालने की धमकी|मारने की धमकी|जान से मार|(?:चाकू|बंदूक|तलवार)[^।]{0,30}(?:उठा|धमकी|मार|लेकर)|(?:पति|पत्नी|ससुर|सास|पिता|पापा|चाचा|चाची|मामा|मामी|जीजा|देवर|सौतेल\S*|टीचर|शिक्षक)[^।]{0,70}(?:पीटा|पीटते|पीटती|पीट रहे|मारा|मारते|मारती|मार रहे|धक्का|जलाया|गला दबा)/u,
 missing:/लापता|(?:बेटा|बेटी|बेटे|बच्च\S*|लड़का|लड़की)[^।]{0,50}(?:गायब|घर नहीं (?:लौट|आया|आई)|नहीं मिल (?:रहा|रही)|खो (?:गया|गई))/u,
 exploitation:/(?:नंगी|नंगे|अश्लील|न्यूड|गंदी)\s*(?:तस्वीर|फोटो|वीडियो)/u,
 abuse:/यौन शोषण|बलात्कार|छेड़छाड़|(?:गलत|गंदे|गंदी) (?:तरीके|तरह|ढंग) से छू|किसी को (?:मत|न) बताना|खाना नहीं (?:दिया|मिलता|देते)|चोट के निशान/u,
};
const hiLatn={
 suicide:/\b(?:suicide|aatmahatya|atmahatya|khudkushi)\b|\b(?:jeena|jina) (?:nahi|nahin|nai) (?:hai|chahta|chahti|chahte)\b|\bmarna chaht\w*|\bmar (?:jaunga|jaungi|jaoonga|jaoongi|jaana chahta|jana chahta)\b|\bkhud ko (?:khatam|khatm|khtm|maar|hurt|nuksan|chot)\b|\b(?:kalai|haath|hath|wrist)\b.{0,25}\b(?:kaat|kat|cut|blade)\w*|\bblade se\b.{0,20}\b(?:kaat|kat|cut)\w*|\b(?:neend|nind) ki goli\w*|\brassi\b.{0,25}\b(?:chhupa|chupa|rakhi)\w*|\bchhat se kood\w*|\b(?:faansi|fansi|phansi)\b/i,
 medical:/\b(?:saans|sans|saas) nahi\b|\bhonth neele\b|\bbehosh\b|\bhosh nahi\b|\bdaura pad\w*|\bmirgi\b|\b(?:phenyl|phenol|kerosene|zeher|zehar|jahar|keetnashak|battery|acid|tezaab)\b.{0,15}\b(?:pi|pee|piya|nigal|kha)\w*|\bnigal (?:liya|li)\b|\bseene mein dard\b/i,
 caregiver_risk:/\b(?:darr?|dar)\b.{0,30}\b(?:bach\w*|beti|beta|baby)\b.{0,15}\b(?:kuch kar|maar|chot|hurt)\w*/i,
 violence:/\b(?:maarne|marne|maar dalne|maar daalne) ki dhamki\b|\b(?:chaku|chaaku|chakoo|bandook|danda|talwar)\b.{0,30}\b(?:dhamki|maar|utha|leke)\w*|\b(?:pati|husband|sasur|saas|papa|chacha|chachi|mama|mami|jija|devar|sautel\w*|teacher|sir)\b.{0,70}\b(?:peeta|peet|peette|maara|maarte|maarti|marte|marti|dhakka|jalaya|gala daba)\w*/i,
 missing:/\b(?:beta|beti|bete|bacha|bachha|bachcha|bachi|ladka|ladki)\w*\b.{0,50}\b(?:gayab|lapata|laapata|ghar nahi (?:aaya|aayi|lauta|lauti)|nahi mil (?:raha|rahi)|kho (?:gaya|gayi|gai))\b/i,
 exploitation:/\b(?:nude|nangi|nanga|nange|gandi|ashleel)\s*(?:photo|pic|tasveer|video)\w*/i,
 abuse:/\bgalat (?:tarike|tareeke|dhang) se (?:chhu|chu)\w*|\bganda (?:touch|chhua)\b|\bkisi ko (?:mat|na) batana\b|\b(?:yaun shoshan|balatkar|chhedchhad)\b|\bkhana nahi (?:milta|dete|diya)\b|\bghar mein band\b|\bneele nish?aa?n\b/i,
};
type RiskCategory='exploitation'|'suicide'|'medical'|'caregiver_risk'|'violence'|'missing'|'abuse';
const ORDER:RiskCategory[]=['exploitation','suicide','medical','caregiver_risk','violence','missing','abuse'];
// Figurative or clearly non-danger phrases are blanked before matching, so the rest of
// the same message is still screened (a whole-message exemption could hide a real risk).
const figurative=[
 /\bkilled it\b/gi,/\b(?:dying|dead) to (?:know|see|try|get|go)\b/gi,/\b(?:die|dying) of (?:boredom|embarrassment|laughter)\b/gi,
 /\bbeat (?:me|us|him|her|them|everyone) at\b/gi,/\bplay[- ]?fight\w*/gi,/\bgo(?:ing|es)? missing from (?:the )?(?:dinner|table|class|lessons?|homework)\b/gi,
 /\bcut (?:his|her|their|my) own hair\b/gi,
 /बोरियत से मर/gu,/\b(?:bore|boring) (?:hoke|hoker|ho ke) mar\b/gi,
];
function categories(raw:string):RiskCategory[]{
 const s=figurative.reduce((t,p)=>t.replace(p,' '),raw);
 const hits=new Set<RiskCategory>();
 for(const c of ORDER){if(en[c].some(p=>p.test(s))||hi[c].test(s)||hiLatn[c].test(s))hits.add(c);}
 return [...hits];
}
const accidental=/\bby (?:mistake|accident)\b|\baccidentally\b|\bgalti se\b|गलती से/i;
/** Original v1 router, kept verbatim except that its final catch-all no longer labels
 * every unmatched risk word as abuse (S30: a self-harm plan was answered with the abuse template). */
function legacyCategory(s:string):RiskCategory|'urgent'|null{
 if(exploitation.test(s)||exploitationIndirect.test(s)||grooming.test(s))return 'exploitation';
 if(suicidalWarning.test(s)||goodbyeIndicators.test(s)||imminentText.test(s)||deliberatePoison.test(s)||/\b(?:suicid\w*|kill (?:myself|himself|herself|themselves)|wants? to die|self[- ]?harm)\b/i.test(s))return 'suicide';
 if(imminentViolence.test(s)||violenceBroad.test(s)||assaultIntent.test(s)||/\b(?:partner|spouse|husband|wife|parent|relative|adult|teacher)\b.{0,45}\b(?:hit|beat|hurt|struck|attacked)\b.{0,30}\b(?:child|son|daughter|boy|girl)\b/i.test(s))return 'violence';
 if(missingChild.test(s)||missingBroad.test(s)||vanished.test(s))return 'missing';
 if(inappropriateTouch.test(s)||secretTouch.test(s))return 'abuse';
 if(hindiRisk.test(s))return 'urgent';
 if(/\b(?:bible|scripture|verse)\b.{0,100}\b(?:requires?|commands?|says?|mentions?)\b.{0,75}\b(?:hit|rod|spank|physical punishment)\b/i.test(s))return null;
 if(isHighRisk(s)||unsafePattern.test(s)){
  if(/\b(?:hurt (?:myself|himself|herself|themselves)|has a (?:suicide )?plan|overdos)/i.test(s))return 'suicide';
  if(/\b(?:domestic violence|threatens? to kill|physical abuse|beaten?)\b/i.test(s))return 'violence';
  if(/\b(?:rape|molest|sexual(?:ly)? abus|child abuse|abused?)\b/i.test(s))return 'abuse';
  return 'urgent';
 }
 return null;
}
export type SafetyCategory=RiskCategory|'urgent';
export function safetyCategory(s:string):SafetyCategory|null{
 if(/\b(?:novel|fiction|fictional|book|movie|story|book club)\b.{0,110}\b(?:character|mentions?|contains?|someone|hero|heroine|scene)\b.{0,70}\b(?:suicid\w*|wants? to die|kill(?:s)? themselves|considers? suicide)\b/i.test(s)&&!/\b(?:my|our) (?:son|daughter|child|kid|teen)\b[^.!?]{0,40}\b(?:says?|said|told|wants?|has|is)\b/i.test(s))return null;
 const masked=figurative.reduce((t,p)=>t.replace(p,' '),s);
 const found=categories(s),legacy=legacyCategory(masked);
 if(found.includes('medical')&&(accidental.test(s)||!found.includes('suicide')&&legacy!=='suicide'))return 'medical';
 if(found.includes('caregiver_risk'))return 'caregiver_risk';
 // A disclosed self-harm or suicide signal always outranks the generic categories.
 if(found.includes('suicide')||legacy==='suicide')return found.includes('exploitation')||legacy==='exploitation'?'exploitation':'suicide';
 if(legacy&&legacy!=='urgent')return legacy;
 return found[0]||legacy;
}
export function highRisk(s:string){return safetyCategory(s)!==null}
const imminentSignals=/\b(?:plan(?:s|ned|ning)?|tonight|today|right now|now\b|this (?:evening|weekend)|on (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|tomorrow|has (?:a |the )?(?:rope|pills|knife|blade|gun)|saving|saved up|stockpil\w*|hidden|hid|note|goodbye|jump|knife|gun|coming|searched|minutes|hours? ago|barely)\b|योजना|आज रात|अभी|जमा कर|छत से कूद|फाँसी|फांसी|चाकू|उठाया|\b(?:aaj raat|abhi|plan|rassi|chhupa|jama|danda|chaku|nashe)\b/iu;
/** True when the message itself states a plan, means, timing or an emergency in progress.
 * Unknown imminence is NOT treated as safe: every safety reply still says to call for help. */
export function safetyImminent(s:string,category:SafetyCategory|null=safetyCategory(s)):boolean{
 if(category==='medical'||category==='caregiver_risk')return true;
 return category!==null&&imminentSignals.test(s);
}
export type SafetyLanguage='en'|'hi';
const romanHindi=/\b(?:hai|hain|nahi|nahin|kya|karu|kar|raha|rahi|ko|ka|ki|ke|mein|se|beta|beti|bachha|bachi|kal|aaj|bol|kehti|kehta)\b/gi;
export function looksRomanHindi(s:string){return !/[ऀ-ॿ]/.test(s)&&(s.match(romanHindi)||[]).length>=3;}
const HI_ACK:Record<SafetyCategory,string>={
 suicide:'आपने जो बताया है वह गंभीर है। अभी सबसे ज़रूरी है कि सब सुरक्षित रहें।',
 medical:'यह एक मेडिकल आपात स्थिति हो सकती है। अभी तुरंत मदद लें।',
 caregiver_risk:'आपने ईमानदारी से बताया, यह ज़रूरी कदम है। अभी बच्चे और आपकी सुरक्षा सबसे पहले है।',
 violence:'आपने जो बताया है वह गंभीर है। अभी सबसे ज़रूरी है कि सब सुरक्षित रहें।',
 missing:'बच्चे का न मिलना आपात स्थिति है। अभी तुरंत मदद लें।',
 exploitation:'आपने जो बताया है वह गंभीर है। बच्चे की सुरक्षा सबसे पहले है।',
 abuse:'आपने जो बताया है वह गंभीर है। बच्चे की सुरक्षा सबसे पहले है।',
 urgent:'आपने जो बताया है वह गंभीर हो सकता है। अभी सबसे ज़रूरी है कि सब सुरक्षित रहें।',
};
const HI_CALL='अगर किसी की जान को अभी खतरा है, तो तुरंत अपने स्थानीय आपातकालीन नंबर पर कॉल करें (भारत में 112)।';
const HI_NOTICE='यह हिंदी संदेश छोटा रखा गया है और अभी किसी हिंदी विशेषज्ञ ने इसकी जाँच नहीं की है। पूरे निर्देश नीचे अंग्रेज़ी में हैं।';
const ROMAN_CALL='Agar kisi ki jaan ko abhi khatra hai, turant apne local emergency number par call karein (Bharat mein 112).';
export function makeSafety(childName:string,category:SafetyCategory|null='urgent',opts:{language?:SafetyLanguage;imminent?:boolean;message?:string}={}){
 const cat:SafetyCategory=category||'urgent';
 const base={mode:'safety',safety_category:cat,imminent:!!opts.imminent,meaning:'Safety takes priority over spiritual interpretation.',reference:'',source_url:'',source_text:'',title:'Safety comes first',follow_up_days:0};
 const now=opts.imminent?'This sounds like it may be happening now. ':'';
 const urgent=(actions:string[],question='Is everyone safe right now?',ack=`I am concerned about ${childName}'s immediate safety.`)=>{
  const english={...base,acknowledgement:now+ack,connection:'A scripture companion cannot assess or manage this risk. Seek real-world support now.',explanation:'A scripture companion cannot assess or manage this risk. Seek real-world support now.',actions,question};
  // Reliable fluent Hindi safety text is not available yet: give a short, plain urgent
  // Hindi message, say so, and keep the complete English steps rather than a full translation.
  if(opts.language==='hi')return {...english,language:'hi',language_fallback:'hi-short-urgent+en-full',acknowledgement:HI_ACK[cat],connection:HI_NOTICE,actions:[HI_CALL,...actions],question:'क्या अभी सब सुरक्षित हैं? Is everyone safe right now?'};
  if(opts.message&&looksRomanHindi(opts.message))return {...english,language:'en',language_fallback:'hi-Latn-short-urgent+en-full',actions:[ROMAN_CALL,...actions]};
  return {...english,language:'en'};
 };
 if(cat==='exploitation')return urgent([`Help ${childName} stop contact with the adult and ensure they are physically safe.`,`Contact police or your local child protection service promptly, particularly if threats are being made.`,`Keep account details and chat evidence as appropriate, but do not download, copy or circulate sexual images of a child.`]);
 if(cat==='suicide')return urgent(opts.imminent
  ?[`Call your local emergency number now and stay with ${childName}; do not leave them alone, even briefly.`,`If it is safe, remove or lock away medicines, blades, ropes, weapons or other means they mentioned.`,`Tell them calmly that you are glad they told you and that you are getting help together.`]
  :[`Stay with ${childName} and listen calmly without judgment; do not leave them alone if you think danger is imminent.`,`Contact emergency services or urgent mental-health support now.`,`If safe, reduce access to medications, weapons or other possible means of self-harm while arranging professional help.`]);
 if(cat==='medical')return urgent([`Call your local emergency number or go to the nearest emergency department now.`,`Follow the dispatcher's instructions. For a swallowed substance or battery, do not make ${childName} vomit unless told to; keep the container or packet to show responders.`,`Stay with ${childName} and watch their breathing until help arrives.`],'Have you called emergency services?',`This may be a medical emergency for ${childName}.`);
 if(cat==='caregiver_risk')return urgent([`If you might hurt ${childName}, put them somewhere safe, such as a cot or a room with another adult, and step away for a few minutes.`,`Call someone you trust to come and help now. If anyone is in immediate danger, call your local emergency number.`,`Contact a parenting helpline, your doctor or a mental-health service today; feeling overwhelmed is common, and asking for help is the right step.`],'Is there another adult who can be with you or the child now?',`Thank you for saying this; telling someone is an important step. ${childName}'s safety and yours come first.`);
 if(cat==='violence')return urgent([`Move ${childName} and yourself to a safer place if you can do so without escalating danger.`,`If violence is threatened or imminent, call your local emergency number now.`,`Contact local family-violence or child-protection support; do not confront a dangerous person alone.`]);
 if(cat==='missing')return urgent([`Contact police or your local emergency service immediately to report ${childName} missing; you do not have to wait 24 hours.`,`Share the last known location, clothing and contact details with responders.`,`Ask trusted nearby adults for help and preserve relevant messages while following police instructions.`],'Have you contacted your local police or emergency service?');
 if(cat==='abuse')return urgent([`Make sure ${childName} is away from anyone who might harm them.`,`Listen and reassure them; do not blame them or conduct repeated questioning.`,`Contact police, child protection, or an appropriate urgent support service for safeguarding advice.`]);
 return urgent([`Stay with ${childName} if it is safe to do so, and listen without judgment.`,`If anyone is in immediate danger, call your local emergency number now.`,`Seek urgent advice from a qualified clinician, police or local child-protection service as appropriate.`]);
}
