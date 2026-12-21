function renderOriginalBlock(base,ignored){
  const m=relicMeta(base.relicId);
  return `<div class="relic"><div class="relic-head"><span class="dot" style="background:${COLOR_HEX[m.color]||'#999'}"></span><span class="relic-name">${esc(m.name)}</span>${!m.known?'<span class="deep">判定不能（色・通常／深層）</span>':m.deep?'<span class="deep">深層</span>':''}<span class="rid">#${base.relicId} / 0x${base.ga.toString(16).padStart(8,'0')}</span></div>${relicEffectsHtml(base,{ignoredKeys:ignored})}</div>`
}
function renderCandidateCard(p,slotIndex,item,currentGa,{outside=false}={}){
  const c=item.relic,m=relicMeta(c.relicId),chosen=c.ga===currentGa,conflict=!chosen&&usedInOtherSlot(p,slotIndex,c.ga),classes=relationCandidateClasses(item.rel,c);
  return `<div class="candidate-card ${chosen?'chosen':''} ${conflict?'disabled':''}" data-candidate-ga="${c.ga}" data-slot="${slotIndex}" data-conflict="${conflict?1:0}">
    <div class="candidate-head"><span class="dot" style="background:${COLOR_HEX[m.color]||'#999'}"></span><span class="relic-name">${esc(m.name)}</span>${!m.known?'<span class="deep">判定不能（色・通常／深層）</span>':m.deep?'<span class="deep">深層</span>':''}<span class="rid">#${c.relicId} / 0x${c.ga.toString(16).padStart(8,'0')}</span>${chosen?'<span class="candidate-status chosen">現在選択中</span>':conflict?'<span class="candidate-status conflict">他スロットで使用中</span>':outside?'<span class="candidate-status outside">現在の条件では候補外</span>':''}</div>
    ${relicEffectsHtml(c,{classes})}
    ${item.rel?.safeCurse?'<span class="safe-badge">デメリット同等以下</span>':''}
  </div>`
}
function renderCandidatePane(slotIndex){
  const pane=$('#candidatePane'),p=currentPreset();if(slotIndex==null||slotIndex<0||!p){pane.innerHTML='';return}
  const w=workingState(p),originalGa=w.original[slotIndex],currentGa=w.current[slotIndex],base=comparableRelic(originalGa);if(!base){pane.innerHTML='';return}
  const ignored=activeIgnoredKeys(),candidates=getCandidatesFor(p,slotIndex);
  let items=[...candidates],outside=false;
  if(currentGa!==originalGa&&!items.some(x=>x.ga===currentGa)){const cur=comparableRelic(currentGa);if(cur){items.unshift({ga:currentGa,relic:cur,rel:null});outside=true}}
  pane.innerHTML=`<div class="candidate-toolbar"><h2>改善候補</h2>${currentGa!==originalGa?`<button class="reset-current" id="resetCurrentBtn">元に戻す</button>`:''}</div>
    <div class="candidate-section-title">元の遺物</div>${renderOriginalBlock(base,ignored)}
    <div class="candidate-section-title">改善候補 ${candidates.length}件</div>
    ${items.length?`<div class="candidate-list">${items.map((x,i)=>renderCandidateCard(p,slotIndex,x,currentGa,{outside:outside&&i===0&&x.ga===currentGa})).join('')}</div>`:'<div class="candidate-placeholder">現在の評価条件では改善候補がありません。</div>'}`;
  const reset=$('#resetCurrentBtn');if(reset)reset.onclick=()=>resetWorkingSlot(p,slotIndex);
  document.querySelectorAll('.candidate-card[data-candidate-ga]').forEach(el=>el.onclick=()=>{if(el.dataset.conflict==='1')return;adoptCandidate(p,slotIndex,Number(el.dataset.candidateGa))})
}
function adoptCandidate(p,slotIndex,ga){const w=workingState(p);if(usedInOtherSlot(p,slotIndex,ga))return;w.current[slotIndex]=ga;state.selectedSlot=slotIndex;state.selectedGa=ga;renderPresets();renderCandidatePane(slotIndex)}
function resetWorkingSlot(p,slotIndex){const w=workingState(p);if(usedInOtherSlot(p,slotIndex,w.original[slotIndex]))return showAlert('元の遺物は別の枠で使用中です。先にその枠を戻してください。');w.current[slotIndex]=w.original[slotIndex];state.selectedSlot=slotIndex;state.selectedGa=w.current[slotIndex];renderPresets();renderCandidatePane(slotIndex)}
function bindRelicClicks(){
  document.querySelectorAll('.relic.selectable[data-slot]').forEach(el=>el.onclick=e=>{if(e.target.closest('[data-reset-slot]'))return;const slot=Number(el.dataset.slot),p=currentPreset(),w=workingState(p),replaced=w.current[slot]!==w.original[slot],count=getCandidatesFor(p,slot).length;if(!replaced&&count===0)return;state.selectedSlot=slot;state.selectedGa=w.current[slot];renderPresets();renderCandidatePane(slot)});
  document.querySelectorAll('[data-reset-slot]').forEach(b=>b.onclick=e=>{e.stopPropagation();const p=currentPreset();resetWorkingSlot(p,Number(b.dataset.resetSlot))})
}
function getHeroPresetList(){return state.presets.filter(p=>p.heroId===state.hero).sort((a,b)=>(a.counter-b.counter)||(a.index-b.index))}
function presetDisplayName(p,i){const t=s=>window.NR_I18N?.t(s)??s;const name=p.name&&p.name.trim()?p.name.trim():t('名称なし');return `${i+1}. ${name} — ${t(formatDate(p.timestamp))}`}
// Only generated labels change language; user names and selection stay intact.
window.addEventListener?.('nr-language-change',syncPresetNav);
function syncPresetNav(){
  const list=getHeroPresetList();
  if(!list.length){
    state.currentPresetPos=0;
    $('#presetSelect').innerHTML='<option>プリセットなし</option>';
    $('#presetSelect').disabled=true;
    $('#prevPresetBtn').disabled=true;
    $('#nextPresetBtn').disabled=true;
    $('#presetPosition').textContent='';
    return;
  }
  if(state.currentPresetPos<0)state.currentPresetPos=0;
  if(state.currentPresetPos>=list.length)state.currentPresetPos=list.length-1;
  $('#presetSelect').innerHTML=list.map((p,i)=>`<option translate="no" value="${i}" ${i===state.currentPresetPos?'selected':''}>${esc(presetDisplayName(p,i))}</option>`).join('');
  $('#presetSelect').disabled=false;
  $('#prevPresetBtn').disabled=state.currentPresetPos<=0;
  $('#nextPresetBtn').disabled=state.currentPresetPos>=list.length-1;
  $('#presetPosition').textContent=`${state.currentPresetPos+1} / ${list.length}`;
}
function changePreset(pos){
  const list=getHeroPresetList();
  if(!list.length)return;
  state.currentPresetPos=Math.max(0,Math.min(pos,list.length-1));
  state.selectedGa=0;state.selectedSlot=-1;
  renderPresets();
  renderCandidatePane(-1);
}
