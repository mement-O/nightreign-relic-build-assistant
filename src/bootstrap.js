const fetchJson=async path=>{const res=await fetch(path,{cache:'no-store'});if(!res.ok)throw new Error(`データ読込失敗: ${path} (${res.status})`);return res.json()};
const [BUILTIN_STRUCT,MASTER_DATA_SNAPSHOT,EFFECT_RULE_MASTER,EFFECT_IDENTITIES,EN_NAMES]=await Promise.all([fetchJson('./data/relic-struct.json'),fetchJson('./data/effect-base-master.json'),fetchJson('./data/effect-rule-master.json'),fetchJson('./data/effect-identities.json'),fetchJson('./data/names.en.json')]);
window.NR_I18N?.configure(MASTER_DATA_SNAPSHOT,EN_NAMES);
if(!BUILTIN_STRUCT.r||!Object.keys(BUILTIN_STRUCT.r).length||Object.values(BUILTIN_STRUCT.r).some(v=>!Array.isArray(v)||v.length!==2||!Number.isInteger(v[0])||v[0]<0||v[0]>3||(v[1]!==0&&v[1]!==1)))throw new Error('遺物の色・通常／深層マスタが不正です。');
const EFFECT_RULES=EFFECT_RULE_MASTER.effects||[];
const EFFECT_RULES_BY_ID=new Map();for(const rule of EFFECT_RULES)for(const id of rule.effectIds||[]){if(!EFFECT_RULES_BY_ID.has(id))EFFECT_RULES_BY_ID.set(id,[]);EFFECT_RULES_BY_ID.get(id).push(rule)}

const HERO_NAMES={1:'追跡者',2:'守護者',3:'鉄の目',4:'レディ',5:'無頼漢',6:'復讐者',7:'隠者',8:'執行者',9:'学者',10:'葬儀屋'};
const COLOR_HEX=['#ff4053','#3292ff','#ffbd1d','#14c875'];
const EMPTY=0xffffffff, RELIC_TYPE=0xC0000000, WEAPON_TYPE=0x80000000, ARMOR_TYPE=0x90000000;
const AES_KEY=new Uint8Array([0x18,0xf6,0x32,0x66,0x05,0xbd,0x17,0x8a,0x55,0x24,0x52,0x3a,0xc0,0xa0,0xc6,0x09]);


const state={player:'',slot:-1,saveName:'',relics:new Map(),presets:[],hero:0,globalIgnored:new Set(),heroIgnored:new Map(),ignoreMode:'global',ignoreCategory:'all',ignoreSelectedOnly:false,selectedGa:0,selectedSlot:-1,currentPresetPos:0,workingPresets:new Map(),simConditionsByHero:new Map(),simConditions:new Map(),simDemeritExclusionsByHero:new Map(),simBenefitExclusionsByHero:new Map(),simSearchMode:"50",simResultPage:0,simAdditionalCandidates:[],simAdditionalStats:null,simAdditionalCancelRequested:false,simResults:[],simSelectedResult:-1};
