const $=s=>document.querySelector(s);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function u32(dv,o){return dv.getUint32(o,true)}
function relicMeta(id){const v=BUILTIN_STRUCT.r[id],known=Array.isArray(v)&&Number.isInteger(v[0])&&v[0]>=0&&v[0]<=3&&(v[1]===0||v[1]===1);return {name:MASTER_DATA_SNAPSHOT.relicNames[id]||`遺物 #${id}`,known,color:known?v[0]:null,deep:known?Boolean(v[1]):null}}
function renderRelicMetadataNotice(){
 const el=$('#relicMetadataNotice');if(!el)return;
 const unknown=[...state.relics.values()].filter(r=>!relicMeta(r.relicId).known);
 el.hidden=!unknown.length;
 el.textContent=unknown.length?`色・通常／深層が判定不能の遺物が${unknown.length}個あります。これらはプリセット最適化・編成検索・追加スキル検索の対象外です。遺物ID：${[...new Set(unknown.map(r=>r.relicId))].join('、')}`:'';
}
function effectName(id){return MASTER_DATA_SNAPSHOT.effectNames[id]||`Effect ${id}`}
function effectInfo(id){const g=MASTER_DATA_SNAPSHOT.effectGroups?.[id]||null;return {id,name:effectName(id),jaName:MASTER_DATA_SNAPSHOT.effectNames?.[id]||effectName(id),group:g?.group??null,level:g?.level??null}}
function ignoreBaseLabel(name){return String(name||'').replace(/[＋+]\s*[0-9０-９]+\s*$/,'').trim()}
function normalizeEffectIdentity(s){return String(s||'').normalize('NFKC').replace(/\s+/g,'').toLowerCase()}
function effectIgnoreKey(e){return EFFECT_IDENTITIES.ignoreById[e.id]||`ignore:${e.id}`}
function migrateIgnoreKeys(keys){return new Set([...keys].map(k=>EFFECT_IDENTITIES.legacyIgnore[k]||(/^n:effect\d+$/i.test(k)?`ignore:${k.slice(8)}`:k)))}
function demeritKey(id){return EFFECT_IDENTITIES.demeritById[id]||`demerit:${id}`}
function demeritLabel(key){return key.startsWith('demerit:')?effectName(Number(key.slice(8))):key}
function migrateDemeritKeys(keys){return new Set([...keys].map(k=>EFFECT_IDENTITIES.legacyDemerit[k]||(/^Effect \d+$/.test(k)?`demerit:${k.slice(7)}`:k)))}
function activeIgnoredKeys(){return new Set([...state.globalIgnored,...(state.hero?heroIgnoredSet(state.hero):[])])}
function isEffectIgnored(id,keys=activeIgnoredKeys()){return keys.has(effectIgnoreKey(effectInfo(id)))}
