function showAlert(message){alert(window.NR_I18N?.t(message)||message)}
function showConfirm(message){return confirm(window.NR_I18N?.t(message)||message)}
const STORAGE_KEY='nightreign_relic_build_assistant_phase2_v2';
function persistAppState(){
  try{
    const data={
      v:5,simSearchMode:state.simSearchMode,simBenefitExclusionsByHero:[...state.simBenefitExclusionsByHero].map(([h,s])=>[h,{signature:s.signature,items:[...s.items]}]),
      saveName:state.saveName||'',player:state.player||'',slot:state.slot,hero:state.hero||0,currentPresetPos:state.currentPresetPos||0,
      relics:[...state.relics.entries()],
      presets:state.presets.map(p=>({...p,timestamp:p.timestamp!=null?String(p.timestamp):'0'})),
      globalIgnored:[...state.globalIgnored],
      heroIgnored:[...state.heroIgnored.entries()].map(([h,set])=>[h,[...set]]),
      simConditionsByHero:[...state.simConditionsByHero.entries()].map(([h,m])=>[h,[...m.entries()]]),
      simDemeritExclusionsByHero:[...state.simDemeritExclusionsByHero.entries()].map(([h,s])=>[h,{signature:s.signature||'',keys:[...s.keys]}])
    };
    localStorage.setItem(STORAGE_KEY,JSON.stringify(data));if($('#storageWarning'))$('#storageWarning').hidden=true;return true;
  }catch(e){console.warn('状態保存に失敗しました',e);if($('#storageWarning'))$('#storageWarning').hidden=false;return false}
}
function restoreAppState(){
  try{
    const raw=localStorage.getItem(STORAGE_KEY);if(!raw)return false;
    const d=JSON.parse(raw);if(!d||![2,3,4,5].includes(d.v))return false;
    state.simSearchMode=['50','100','all'].includes(d.simSearchMode)?d.simSearchMode:'50';$('#simSearchMode').value=state.simSearchMode;
    state.simBenefitExclusionsByHero=new Map((d.simBenefitExclusionsByHero||[]).map(([h,s])=>[Number(h),{signature:s.signature,items:new Map(s.items||[])}]));
    state.saveName=d.saveName||'';state.player=d.player||'';state.slot=Number.isInteger(d.slot)?d.slot:-1;
    state.relics=new Map(Array.isArray(d.relics)?d.relics:[]);
    state.presets=(Array.isArray(d.presets)?d.presets:[]).map(p=>({...p,timestamp:BigInt(p.timestamp||'0')}));
    state.globalIgnored=migrateIgnoreKeys(new Set(Array.isArray(d.globalIgnored)?d.globalIgnored:[]));
    state.heroIgnored=new Map((Array.isArray(d.heroIgnored)?d.heroIgnored:[]).map(([h,a])=>[Number(h),migrateIgnoreKeys(new Set(Array.isArray(a)?a:[]))]));
    state.hero=Number(d.hero)||state.presets[0]?.heroId||0;state.currentPresetPos=Number(d.currentPresetPos)||0;
    state.simConditionsByHero=new Map();
    if(d.v>=3&&Array.isArray(d.simConditionsByHero)){
      for(const [h,entries] of d.simConditionsByHero)state.simConditionsByHero.set(Number(h),new Map(Array.isArray(entries)?entries:[]));
    }else{
      // v2 migration: the formerly global simulator conditions belong to the saved active hero.
      state.simConditionsByHero.set(state.hero,new Map(Array.isArray(d.simConditions)?d.simConditions:[]));
    }
    state.simDemeritExclusionsByHero=new Map();
    if(d.v>=4&&Array.isArray(d.simDemeritExclusionsByHero)){
      for(const [h,s] of d.simDemeritExclusionsByHero){
        state.simDemeritExclusionsByHero.set(Number(h),{signature:String(s?.signature||''),keys:migrateDemeritKeys(new Set(Array.isArray(s?.keys)?s.keys:Array.isArray(s?.names)?s.names:[]))});
      }
    }
    activateSimConditionsForHero(state.hero);
    removeIgnoredSimConditions();
    simDemeritFilterState(state.hero);
    state.selectedGa=0;state.selectedSlot=-1;state.workingPresets.clear();state.simResults=[];state.simSelectedResult=-1;
    if(!state.relics.size)return false;
    $('#saveStatus').textContent=`復元済み：${state.saveName||'前回のセーブ'}`;$('#saveStatus').className='pill ok';
    $('#playerStatus').textContent=`プレイヤー：${state.player}`;$('#presetStatus').textContent=`プリセット：${state.presets.length}件`;
    renderHeroes();renderPresets();renderCandidatePane(-1);updateIgnoreButtons();renderSimulator();
    persistAppState();
    return true;
  }catch(e){console.warn('保存状態の復元に失敗しました',e);return false}
}
