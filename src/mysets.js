const MYSETS_STORAGE_KEY='nightreign_relic_mysets_v1';
let mySets=[],mySetSelectedId=null;
function mySetProfile(){return {player:state.player,slot:state.slot};}
function mySetRelicIdentity(r){return [r.ga,r.relicId,r.effects||[],r.curses||[]];}
function mySetKey(result,hero=state.hero,profile=mySetProfile()){
 return JSON.stringify([profile.player,profile.slot,hero,result.vessel.name,result.vessel.slots,result.relics.map(mySetRelicIdentity)]);
}
function mySetSaved(result){const k=mySetKey(result);return mySets.some(s=>s.key===k);}
function writeMySets(next){
 try{localStorage.setItem(MYSETS_STORAGE_KEY,JSON.stringify({v:1,sets:next}));mySets=next;return true;}
 catch(e){console.warn('マイセット保存失敗',e);showAlert('マイセットを保存できませんでした。ブラウザの保存容量・設定を確認してください。');return false;}
}
function loadMySets(){
 try{const d=JSON.parse(localStorage.getItem(MYSETS_STORAGE_KEY)||'null');if(d?.v===1&&Array.isArray(d.sets))mySets=d.sets.filter(s=>s&&typeof s.id==='string'&&typeof s.name==='string'&&s.profile&&Number.isInteger(s.hero)&&s.result?.vessel&&Array.isArray(s.result.vessel.slots)&&s.result.vessel.slots.length===6&&Array.isArray(s.result.relics)&&s.result.relics.length===6&&s.result.relics.every(r=>r&&Number.isInteger(r.relicId)&&Number.isInteger(r.ga)&&Array.isArray(r.effects)&&Array.isArray(r.curses))).map(s=>({...s,key:mySetKey(s.result,s.hero,s.profile)}));}
 catch(e){console.warn('マイセット読込失敗',e);}
}
function saveCurrentMySet(){
 const result=state.simResults[state.simSelectedResult];if(!result||mySetSaved(result))return;
 const entry={id:crypto.randomUUID(),name:($('#mySetName')?.value||'').trim().slice(0,80)||`${HERO_NAMES[state.hero]||'キャラクター'} / ${result.vessel.name}`,hero:state.hero,profile:mySetProfile(),createdAt:new Date().toISOString(),result:JSON.parse(JSON.stringify(result)),key:mySetKey(result)};
 if(writeMySets([...mySets,entry])){mySetSelectedId=entry.id;if($('#setHero'))$('#setHero').value=$('#setQuery').value='';renderSimResults();renderMySets();}
}
function moveMySet(id,delta){const next=[...mySets],i=next.findIndex(s=>s.id===id),rows=visibleSets(),j=next.indexOf(rows[rows.indexOf(next[i])+delta]);if(i<0||j<0||j>=next.length)return;[next[i],next[j]]=[next[j],next[i]];if(writeMySets(next))renderMySets();}
function renameMySet(id,value){const name=String(value||'').trim().slice(0,80);if(!name||!mySets.some(s=>s.id===id))return false;if(!writeMySets(mySets.map(s=>s.id===id?{...s,name}:s)))return false;renderMySets();return true;}
function deleteMySet(id){if(writeMySets(mySets.filter(s=>s.id!==id))){if(mySetSelectedId===id)mySetSelectedId=null;renderMySets();renderSimResults();}}
function mySetMissingCount(s){if(s.profile.player!==state.player||s.profile.slot!==state.slot)return null;return s.result.relics.filter(r=>JSON.stringify(mySetRelicIdentity(state.relics.get(r.ga)||{}))!==JSON.stringify(mySetRelicIdentity(r))).length;}
function replaceHeroConditions(entries){
 state.simConditions.clear();
 for(const c of entries)state.simConditions.set(c.key,c);
 state.simBenefitExclusionsByHero.delete(Number(state.hero));
 state.simResultPage=0;
 simSearchConditionsChanged();
 renderSimulator();persistAppState();
}
function applyMySet(s){
 if(!state.relics.size)return showAlert('先にセーブを読み込んでください。');
 if(simConditionsForHero(s.hero).size&&!showConfirm('マイセットのキャラクターの検索条件を上書きしますか？'))return;
 const previous=state.hero;
 simInvalidateSearch();
 state.hero=s.hero;
 const cat=simCatalog(),measures=simMeasureAllCatalogBenefits(s.result.relics,cat),entries=[];
 for(const item of cat){
  const m=measures.get(item.key);if(!m)continue;
  const value=item.rule==='count'?m.count:item.rule==='rank_sum'?m.sum-Number(item.rankZeroBased):null;
  if(value!==null&&(value<item.min||value>item.max))continue;
  entries.push({key:item.key,label:item.display,rule:item.rule,value});
 }
 if(!entries.length){state.hero=previous;return showAlert('現在のセーブで反映できる効果がありません。')}
 activateSimConditionsForHero(s.hero);
 state.currentPresetPos=0;state.selectedGa=0;state.selectedSlot=-1;
 replaceHeroConditions(entries);
 renderHeroes();renderPresets();renderCandidatePane(-1);
 $('[data-app-tab="simulator"]').click();
 const missing=new Set(),ignored=new Set(),keys=activeIgnoredKeys();
 for(const {id,relic} of simEffectiveRecords(s.result.relics)){
  const k=simEffectKeyFor(id,relic);if(!state.simConditions.has(k))(isEffectIgnored(id,keys)?ignored:missing).add(k);
 }
 if($('#applyNote'))$('#applyNote').innerHTML='<span>反映済み</span> '+entries.length+' · <span>評価対象外</span> '+ignored.size+' · <span>反映不可</span> '+missing.size;
 window.scrollTo({top:0,behavior:'instant'});
}
let mySetTotalsOpen=false;
function renderMySets(){
 const host=$('#mySetList');if(!host)return;
 mySetTotalsOpen=$('#mySetDetail details.totals')?.open??mySetTotalsOpen;
 const rows=visibleSets();if(mySets.length&&!rows.length){host.innerHTML='<p class="sim-empty">該当するマイセットはありません。</p>';$('#mySetDetail').innerHTML='';return}
 if(!mySets.length){host.innerHTML='<div class="sim-empty">保存した構成はありません。検索結果の「遺物構成を保存」から追加できます。</div>';$('#mySetDetail').innerHTML='';return;}
 if(!rows.some(s=>s.id===mySetSelectedId))mySetSelectedId=rows[0].id;
 const listTop=host.parentElement?.scrollTop||0;
 host.innerHTML=rows.map((s,i)=>`<article class="myset-row ${s.id===mySetSelectedId?'active':''}"><button class="myset-select" data-myset-select="${esc(s.id)}"><strong translate="no">${esc(s.name)}</strong><span>${esc(HERO_NAMES[s.hero]||'')} / ${esc(s.result.vessel.name)}</span><small><span translate="no">${esc(s.profile.player)}</span> · <span>セーブ枠 ${Number(s.profile.slot)+1}</span></small></button><div class="myset-actions"><button class="btn" data-myset-up="${esc(s.id)}" ${i===0?'disabled':''} aria-label="${esc(s.name)}を上へ">↑</button><button class="btn" data-myset-down="${esc(s.id)}" ${i===rows.length-1?'disabled':''} aria-label="${esc(s.name)}を下へ">↓</button><button class="btn danger" data-myset-delete="${esc(s.id)}">削除</button></div></article>`).join('');
 if(host.parentElement)host.parentElement.scrollTop=listTop;
 const selected=mySets.find(s=>s.id===mySetSelectedId),missing=mySetMissingCount(selected);
 $('#mySetDetail').innerHTML=`<form id="renameMySetForm" class="myset-save"><label>マイセット名<input id="editMySetName" value="${esc(selected.name)}" maxlength="80" required></label><button class="btn primary" type="submit">名前を保存</button><button type="button" class="btn" id="applyMySet">シミュレーターに反映</button></form>${missing===null?'<p class="note">別のセーブ枠から保存した構成です。</p>':missing?`<p class="note">現在のセーブで一致する遺物を確認できない枠が${missing}個あります。保存時の構成を表示しています。</p>`:''}${simDetailHtml(selected.result,selected.hero)}`;
 const totals=$('#mySetDetail details.totals');
 if(totals)totals.open=mySetTotalsOpen;
 $('#applyMySet').onclick=()=>applyMySet(selected);
 $('#renameMySetForm').onsubmit=e=>{e.preventDefault();renameMySet(selected.id,$('#editMySetName').value);};
 document.querySelectorAll('[data-myset-select]').forEach(b=>b.onclick=()=>{mySetSelectedId=b.dataset.mysetSelect;renderMySets();});
 document.querySelectorAll('[data-myset-up]').forEach(b=>b.onclick=()=>moveMySet(b.dataset.mysetUp,-1));
 document.querySelectorAll('[data-myset-down]').forEach(b=>b.onclick=()=>moveMySet(b.dataset.mysetDown,1));
 document.querySelectorAll('[data-myset-delete]').forEach(b=>b.onclick=()=>{const s=mySets.find(s=>s.id===b.dataset.mysetDelete);if(s&&showConfirm(`「${s.name}」をマイセットから削除しますか？`))deleteMySet(s.id);});
}
