let simBenefitDraft=null,simBenefitSearchExclusions=null;
function simBenefitFilterState(){const h=Number(state.hero)||0,sig=simConditionSignature();let s=state.simBenefitExclusionsByHero.get(h);if(!s||s.signature!==sig){s={signature:sig,items:new Map()};state.simBenefitExclusionsByHero.set(h,s)}return s.items;}
function simBenefitIdentity(id,relic){const rule=simRuleMasterForEffect(id,relic);if(!rule)return null;const ranked=rule.uiMode==='RANK_SUM'||rule.ruleType==='UNIQUE_LEVEL';return rule.masterKey+(ranked?':rank:'+(effectInfo(id).level??0):'')+':scope:'+(relicMeta(relic.relicId).deep?'deep':'normal');}
function simHasExcludedBenefit(relics){const excluded=simBenefitSearchExclusions||simBenefitFilterState();return excluded.size>0&&simEffectiveRecords(relics).some(({id,relic})=>excluded.has(simBenefitIdentity(id,relic)));}
function simConditionSignature(map=state.simConditions){
 return JSON.stringify([...map.entries()].sort((a,b)=>String(a[0]).localeCompare(String(b[0]))).map(([k,c])=>[k,c?.rule??'',c?.value??null]))
}
function simDemeritFilterState(hero=state.hero){
 const h=Number(hero)||0, sig=simConditionSignature(simConditionsForHero(h));
 let s=state.simDemeritExclusionsByHero.get(h);
 if(!s){s={signature:sig,keys:new Set()};state.simDemeritExclusionsByHero.set(h,s)}
 if(s.signature!==sig){s.signature=sig;s.keys.clear()}
 return s
}
function simSearchConditionsChanged(){
 if($('#applyNote'))$('#applyNote').textContent='';
 simInvalidateSearch();
 const h=Number(state.hero)||0;
 state.simDemeritExclusionsByHero.set(h,{signature:simConditionSignature(state.simConditions),keys:new Set()});
 state.simResults=[];state.simSelectedResult=-1;
 state.simAdditionalCandidates=[];state.simAdditionalStats=null;
 if($('#simSearchStatus'))$('#simSearchStatus').innerHTML='';
 renderSimDemeritFilter();renderSimAdditionalCandidates();
}
function simConditionsForHero(hero=state.hero){
 const h=Number(hero)||0;
 if(!state.simConditionsByHero.has(h))state.simConditionsByHero.set(h,new Map());
 return state.simConditionsByHero.get(h)
}
function activateSimConditionsForHero(hero=state.hero){
 simInvalidateSearch();
 state.simConditions=simConditionsForHero(hero);
 return state.simConditions
}
let simSearchRevision=0,simActiveSearch=null,simAdditionalRefreshTimer=null;
function simInvalidateSearch(){
 if($('#applyNote'))$('#applyNote').textContent='';
 if(simAdditionalRefreshTimer!==null){clearTimeout(simAdditionalRefreshTimer);simAdditionalRefreshTimer=null;}
 simSearchRevision++;simBenefitSearchExclusions=null;simActiveSearch=null;simSearchRankMetaCache=null;
 state.simAdditionalCancelRequested=false;
 state.simResults=[];state.simSelectedResult=-1;state.simAdditionalCandidates=[];state.simAdditionalStats=null;
 if($('#simSearchStatus'))$('#simSearchStatus').innerHTML='';
 simUpdateSearchButtons();renderSimResults();renderSimAdditionalCandidates();
}
function simUpdateSearchButtons(){
 const busy=simActiveSearch!==null;
 if($("#simBenefitPreviewBtn"))$("#simBenefitPreviewBtn").disabled=busy||(!state.simResults.length&&!simBenefitFilterState().size);
 if($('#sortBuilds'))$('#sortBuilds').disabled=busy;if($("#simSearchMode"))$("#simSearchMode").disabled=busy;if($("#simBenefitApply"))$("#simBenefitApply").disabled=busy;
 for(const [id,kind,label] of [['#simSearchBtn','normal','検索'],['#simAdditionalSearchBtn','additional','追加スキル検索']]){
  const b=$(id);if(!b)continue;const own=simActiveSearch===kind;
  b.disabled=!state.relics.size||(busy&&!own)||(own&&state.simAdditionalCancelRequested);
  b.textContent=own?(state.simAdditionalCancelRequested?'中断中…':'検索中断'):label;b.classList.toggle('danger',own);
 }
}
function simBeginSearch(kind){
 const previous=kind==='additional'?{results:state.simResults,selected:state.simSelectedResult}:null;
 simInvalidateSearch();if(previous){state.simResults=previous.results;state.simSelectedResult=previous.selected;renderSimResults();}
 simBenefitSearchExclusions=new Map(simBenefitFilterState());simActiveSearch=kind;simUpdateSearchButtons();return simSearchRevision;
}
function simRequestCancel(kind){if(simActiveSearch!==kind)return;state.simAdditionalCancelRequested=true;simUpdateSearchButtons();}
function simScrollToOutput(kind){requestAnimationFrame(()=>{const target=$('#simOutputStart');if(!target)return;const offset=(document.querySelector('.sticky-shell')?.getBoundingClientRect().height||180)+12;window.scrollTo({top:Math.max(0,window.scrollY+target.getBoundingClientRect().top-offset),behavior:'smooth'});});}
function simDemeritSelectionChanged(){
 const refresh=state.simAdditionalCandidates.length>0||state.simAdditionalStats!==null||simActiveSearch==='additional'||simAdditionalRefreshTimer!==null;
 if(simActiveSearch!==null||refresh){const results=state.simResults,selected=state.simSelectedResult;simInvalidateSearch();state.simResults=results;state.simSelectedResult=selected;renderSimResults();}
 persistAppState();renderSimDemeritFilter();
 if(refresh){const revision=simSearchRevision;simAdditionalRefreshTimer=setTimeout(()=>{simAdditionalRefreshTimer=null;if(revision===simSearchRevision&&state.simConditions.size)runSimulatorAdditionalSearch();},150);}
}
function simFinishSearch(revision){if(revision!==simSearchRevision)return;simActiveSearch=null;simBenefitSearchExclusions=null;simSearchRankMetaCache=null;simUpdateSearchButtons();}

function removeIgnoredSimConditions(){
 for(const [hero,conditions] of state.simConditionsByHero){
  const ignored=new Set([...state.globalIgnored,...(state.heroIgnored.get(hero)||[])]);
  let changed=false;
  for(const [key] of conditions){
   const rule=EFFECT_RULES.find(r=>key===r.masterKey||(r.uiMode==='UNIQUE_LEVEL'&&key.startsWith(r.masterKey+':level:')));
   if(!rule||!(rule.effectIds||[]).some(id=>isEffectIgnored(id,ignored)))continue;
   conditions.delete(key);changed=true;
  }
  if(changed)state.simDemeritExclusionsByHero.set(hero,{signature:simConditionSignature(conditions),keys:new Set()});
 }
}
function simIgnoreSettingsChanged(){
 removeIgnoredSimConditions();
 simSearchConditionsChanged();
 simSearchRankMetaCache=null;
 persistAppState();
 renderSimulator();
}
