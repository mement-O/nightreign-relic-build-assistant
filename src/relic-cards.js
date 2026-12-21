function relicEffectsHtml(r,{ignoredKeys=null,classes=null}={}){
  const eff=(r.effects||[]).map((id,i)=>{
    let cls=classes?.[i]||'';
    if(ignoredKeys&&isEffectIgnored(id,ignoredKeys))cls='ignored';
    return `<span class="eff ${cls}">${esc(effectName(id))}</span>`;
  }).join('');
  const curses=(r.curses||[]).map(id=>`<span class="eff curse">${esc(effectName(id))}</span>`).join('');
  return `<div class="effects">${eff}</div>${curses?`<div class="curse-effects">${curses}</div>`:''}`
}
function relicCard(p,slotIndex){
  const w=workingState(p),originalGa=w.original[slotIndex],ga=w.current[slotIndex],slot=slotIndex%3+1;
  if(!ga)return `<div class="empty-slot">Slot ${slot}：未設定</div>`;
  const r=state.relics.get(ga);
  if(!r)return `<div class="relic selectable" data-slot="${slotIndex}"><div class="relic-head"><span class="relic-name">所有遺物に見つかりません</span><span class="rid">GA 0x${ga.toString(16).padStart(8,'0')}</span></div></div>`;
  const m=relicMeta(r.relicId),replaced=ga!==originalGa,candidates=getCandidatesFor(p,slotIndex);
  const original=state.relics.get(originalGa),originalMeta=original?relicMeta(original.relicId):null;
  return `<div class="relic selectable ${state.selectedSlot===slotIndex?'selected':''} ${!candidates.length&&!replaced?'no-candidates':''}" data-slot="${slotIndex}">
    <div class="relic-head"><span class="dot" style="background:${COLOR_HEX[m.color]||'#999'}"></span><span class="relic-name">${esc(m.name)}</span>${!m.known?'<span class="deep">判定不能（色・通常／深層）</span>':m.deep?'<span class="deep">深層</span>':''}<span class="rid">#${r.relicId} / 0x${ga.toString(16).padStart(8,'0')}</span><span class="improvement-count ${candidates.length?'has':'none'}">${m.known?`改善候補 ${candidates.length}件`:'比較対象外'}${replaced?' / 置換済み':''}</span>${replaced?`<button class="reset-slot" data-reset-slot="${slotIndex}">元に戻す</button>`:''}</div>
    ${relicEffectsHtml(r)}
    ${replaced&&originalMeta?`<div class="original-note">← 元：${esc(originalMeta.name)}</div>`:''}
  </div>`
}
