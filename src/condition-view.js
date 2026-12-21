function simRenderHeroes(){
 const ids=Object.keys(HERO_NAMES).map(Number);const html=state.relics.size?ids.map(id=>`<button class="hero-btn ${state.hero===id?'active':''}" data-sim-hero="${id}">${esc(HERO_NAMES[id])}</button>`).join(''):'<span class="muted">セーブ読込後に表示します。</span>';$('#simHeroList').innerHTML=html;
 document.querySelectorAll('[data-sim-hero]').forEach(b=>b.onclick=()=>{state.hero=Number(b.dataset.simHero);activateSimConditionsForHero(state.hero);simDemeritFilterState(state.hero);state.simAdditionalCandidates=[];state.simAdditionalStats=null;state.currentPresetPos=0;state.selectedGa=0;state.selectedSlot=-1;state.simResults=[];state.simSelectedResult=-1;renderHeroes();renderPresets();renderCandidatePane(-1);updateIgnoreButtons();renderSimulator();requestAnimationFrame(updateStickyOffsets);persistAppState();});
}
function simConflictUiClass(group){
 return group?`leftmost-group leftmost-${group.replaceAll('_','-')}`:''
}
function simSelectedConflictGroups(cat){
 const groups=new Set();
 for(const [k] of state.simConditions){
  const item=cat.find(x=>x.key===k),cg=simUiConflictGroup(item);
  if(!cg)continue;
  if(state.hero===6&&(cg==='start_skill'||cg==='start_magic'))groups.add('revenant_start_skill_magic');
  else groups.add(cg);
 }
 return groups
}
function simConflictUiNormalized(group){
 if(state.hero===6&&(group==='start_skill'||group==='start_magic'))return 'revenant_start_skill_magic';
 return group
}
function simPointLabel(item,value){return (Number(value)+(item.rankZeroBased?1:0))+'pt'}
function simOptionHtml(item){
 const cond=state.simConditions.get(item.key);let control='';
 if(item.rule==='rank_sum'){let opts=[];for(let v=item.min;v<=item.max;v++)opts.push(`<option value="${v}" ${cond?.value===v?'selected':''}>${simPointLabel(item,v)}</option>`);control=`<select data-sim-value="${esc(item.key)}">${opts.join('')}</select>`}
 else if(item.rule==='count'){let opts=[];for(let v=1;v<=Math.max(1,item.max);v++)opts.push(`<option value="${v}" ${cond?.value===v?'selected':''}>${v}個</option>`);control=`<select data-sim-value="${esc(item.key)}">${opts.join('')}</select>`}
 let label=item.display;if(item.rule==='unique_level'){const lv=Math.max(...item.levels);if(lv>0&&!/[＋+]\s*\d+\s*$/.test(label))label+=`＋${lv}`}
 const cg=simUiConflictGroup(item), normalized=simConflictUiNormalized(cg);
 const selectedGroups=simSelectedConflictGroups(window.__simRenderCatalog||[]);
 const dimmed=!!cg&&!cond&&selectedGroups.has(normalized);
 const cls=[cond?'checked':'',simConflictUiClass(cg),dimmed?'leftmost-dimmed':''].filter(Boolean).join(' ');
 return `<label class="sim-effect ${cls}"${cg?` data-leftmost-group="${esc(cg)}"`:''}><input type="checkbox" data-sim-check="${esc(item.key)}" ${cond?'checked':''}><span class="sim-effect-label">${esc(label)}</span>${control}</label>`;
}
function renderSimulator(){simRenderHeroes();updateIgnoreButtons();if(!state.relics.size){$('#simEffectCategories').innerHTML='<div class="sim-empty">セーブデータをインポートしてください。</div>';$('#simSearchBtn').disabled=true;$('#simAdditionalSearchBtn').disabled=true;return}const cat=simCatalog();
 // Rule-master migrations must not invalidate the user's saved selections.
 // If an effect changed from ON/OFF to exact-count, preserve it as 1 copy.
 let conditionRuleMigrated=false;
 for(const [k,c] of state.simConditions){
  const item=cat.find(x=>x.key===k);if(!item)continue;
  if(c.rule!==item.rule){
   c.rule=item.rule;c.label=item.display;
   if(item.rule==='count')c.value=Math.max(1,Number(c.value)||1);
   else if(item.rule==='rank_sum')c.value=Math.min(item.max,Math.max(item.min,Number(c.value)||item.min));
   else c.value=null;
   state.simConditions.set(k,c);conditionRuleMigrated=true
  }else if(item.rule==='count'&&(!Number.isFinite(Number(c.value))||Number(c.value)<1)){
   c.value=1;state.simConditions.set(k,c);conditionRuleMigrated=true
  }
  if((item.rule==='count'||item.rule==='rank_sum')&&Number(c.value)>item.max){
   c.value=item.max;state.simConditions.set(k,c);conditionRuleMigrated=true;
  }
 }
 if(conditionRuleMigrated){simSearchConditionsChanged();persistAppState();}
 // Do not destructively delete saved search conditions merely because an item is not
 // visible in the current render pass. This keeps selections stable across tab changes
 // and page reloads; visibility/filtering is handled separately from persisted state.
 // Older saved states may contain multiple choices from one LEFTMOST_WINS group.
 // Keep the last selected condition and remove the others so the UI/search state is consistent.
 const seenUiConflict=new Map();
 for(const [k] of [...state.simConditions]){
  const item=cat.find(x=>x.key===k),cg=simUiConflictGroup(item);
  if(!cg)continue;
  const normalized=(state.hero===6&&(cg==='start_skill'||cg==='start_magic'))?'revenant_start_skill_magic':cg;
  if(seenUiConflict.has(normalized))state.simConditions.delete(seenUiConflict.get(normalized));
  seenUiConflict.set(normalized,k);
 }
 window.__simRenderCatalog=cat;
 const by=new Map();for(const x of cat){if(!by.has(x.cat))by.set(x.cat,[]);by.get(x.cat).push(x)}
 let html=`<div class="sim-leftmost-legend"><span class="skill"><i></i>開始戦技変更</span><span class="affinity"><i></i>開始属性・状態異常付与</span><span class="magic"><i></i>開始魔術・祈祷変更</span><span class="weaponfind"><i></i>潜在する力：武器種発見</span></div>`;
 for(const c of SIM_CATEGORY_ORDER){const xs=by.get(c);if(!xs?.length)continue;html+=`<section class="sim-category"><div class="sim-category-title">${esc(SIM_CATEGORY_LABELS[c]||c)}</div><div class="sim-effect-grid">${xs.map(simOptionHtml).join('')}</div></section>`}
 $('#simEffectCategories').innerHTML=html||'<div class="sim-empty">表示できるメリット効果がありません。</div>';simUpdateSearchButtons();renderConditions(cat);$('#simConditionSummary').textContent=`検索条件：${state.simConditions.size}件`;
 document.querySelectorAll('[data-sim-check]').forEach(ch=>ch.onchange=()=>{
  const k=ch.dataset.simCheck,item=cat.find(x=>x.key===k);
  if(ch.checked){
   const cg=simUiConflictGroup(item);
   if(cg){
    const conflictSet=simUiConflictSet(cg);
    for(const [otherKey] of [...state.simConditions]){
     if(otherKey===k)continue;
     const other=cat.find(x=>x.key===otherKey);
     if(other&&conflictSet.has(simUiConflictGroup(other)))state.simConditions.delete(otherKey);
    }
   }
   let v=null;
   if(item.rule==='rank_sum'||item.rule==='count'){
    const sel=ch.closest('.sim-effect')?.querySelector('[data-sim-value]');
    const selected=sel?Number(sel.value):NaN;
    const min=item.rule==='count'?1:item.min;
    v=Number.isInteger(selected)&&selected>=min&&selected<=item.max?selected:min;
   }
   state.simConditions.set(k,{key:k,value:v,rule:item.rule,label:item.display})
  }else state.simConditions.delete(k);
  simSearchConditionsChanged();persistAppState();renderSimulator()
 });
 document.querySelectorAll('[data-sim-value]').forEach(sel=>sel.onchange=()=>{const k=sel.dataset.simValue,c=state.simConditions.get(k);if(c){const next=Number(sel.value);if(c.value!==next){c.value=next;state.simConditions.set(k,c);simSearchConditionsChanged();renderConditions(cat);persistAppState();renderSimResults()}}});
 renderSimAdditionalCandidates();renderSimDemeritFilter();renderSimResults();}
