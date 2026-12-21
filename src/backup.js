function backupSettings(){
 return {format:'nrba-1',sets:mySets,global:[...state.globalIgnored],heroes:[...state.heroIgnored].map(([h,v])=>[h,[...v]]),conditions:[...state.simConditionsByHero].map(([h,v])=>[h,[...v]]),mode:state.simSearchMode}
}
function decodeBackup(data){
 function check(ok){if(!ok)throw Error('invalid backup')}
 const num=Number.isSafeInteger,str=x=>typeof x==='string',arr=Array.isArray;
 const hero=h=>num(h)&&h>=0&&h<=10;
 check(data?.format==='nrba-1'&&arr(data.sets)&&['50','100','all'].includes(data.mode));
 const ids=new Set();
 for(const s of data.sets){
  check(str(s.id)&&s.id&&!ids.has(s.id)&&str(s.name)&&hero(s.hero)&&s.hero&&str(s.profile.player)&&num(s.profile.slot));ids.add(s.id);
  const {vessel,relics}=s.result;
  check(str(vessel.name)&&arr(vessel.slots)&&vessel.slots.length===6&&vessel.slots.every(str));
  check(arr(relics)&&relics.length===6&&relics.every(r=>num(r.ga)&&num(r.relicId)&&arr(r.effects)&&r.effects.every(num)&&arr(r.curses)&&r.curses.every(num)));
  s.key=mySetKey(s.result,s.hero,s.profile)
 }
 function ignores(a){check(arr(a)&&a.every(str));return new Set(a)}
 function byHero(a,fn){check(arr(a));return new Map(a.map(([h,v])=>{check(hero(h)&&arr(v));return [h,fn(v)]}))}
 const conditions=byHero(data.conditions,a=>new Map(a.map(([k,c])=>{
  check(str(k)&&c.key===k&&str(c.label)&&['rank_sum','count','boolean','unique_level'].includes(c.rule));
  check(['count','rank_sum'].includes(c.rule)?num(c.value)&&c.value>=0&&c.value<=999:c.value==null);
  return [k,c]
 })));
 return {globalIgnored:ignores(data.global),heroIgnored:byHero(data.heroes,ignores),simConditionsByHero:conditions,simSearchMode:data.mode}
}
$('#openSettings').onclick=()=>$('#settingsDialog').showModal();
$('#exportSettings').onclick=()=>{
 const link=document.createElement('a');
 link.download='Nightreign-settings.json';link.href=URL.createObjectURL(new Blob([JSON.stringify(backupSettings())],{type:'application/json'}));
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
};
$('#restoreSettings').onclick=()=>$('#backupInput').click();
$('#backupInput').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{
  if(file.size>16000000)throw Error();
  const data=JSON.parse(await file.text()),next=decodeBackup(data);
  if(!showConfirm(window.NR_I18N.t('マイセット')+' × '+data.sets.length+'\n'+window.NR_I18N.t('設定とマイセットを上書きし、結果の除外を解除しますか？')))return;
  const previous={...state},old=localStorage.getItem(MYSETS_STORAGE_KEY);
  localStorage.setItem(MYSETS_STORAGE_KEY,JSON.stringify({v:1,sets:data.sets}));
  Object.assign(state,next,{simBenefitExclusionsByHero:new Map(),simDemeritExclusionsByHero:new Map()});
  state.simConditions=simConditionsForHero();removeIgnoredSimConditions();
  if(!persistAppState()){
   Object.assign(state,previous);
   if(old===null)localStorage.removeItem(MYSETS_STORAGE_KEY);else localStorage.setItem(MYSETS_STORAGE_KEY,old);
   throw Error()
  }
  location.reload()
 }catch{showAlert('復元できません。ファイルと保存容量を確認してください。')}
};
