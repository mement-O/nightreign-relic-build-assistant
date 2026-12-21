function renderHeroes(){
  const counts=new Map();for(const p of state.presets)counts.set(p.heroId,(counts.get(p.heroId)||0)+1);
  const ids=[...counts.keys()].sort((a,b)=>a-b);
  $('#heroList').innerHTML=ids.length?ids.map(id=>`<button class="hero-btn ${state.hero===id?'active':''}" data-hero="${id}">${esc(HERO_NAMES[id]||`ID${id}`)}<span class="hero-count">${counts.get(id)}</span></button>`).join(''):'<span class="muted">プリセットがありません。</span>';
  document.querySelectorAll('[data-hero]').forEach(b=>b.onclick=()=>{
    state.hero=Number(b.dataset.hero);
    activateSimConditionsForHero(state.hero);
    simDemeritFilterState(state.hero);
    state.simAdditionalCandidates=[];state.simAdditionalStats=null;
    state.currentPresetPos=0;
    state.selectedGa=0;state.selectedSlot=-1;
    renderHeroes();
    renderPresets();
    renderCandidatePane(-1);
    updateIgnoreButtons();
    persistAppState();
  });
  simRenderHeroes();
  updateIgnoreButtons();
}
function renderPresets(){
  const list=getHeroPresetList();
  $('#viewTitle').textContent=state.hero?`${HERO_NAMES[state.hero]}のプリセット`:'プリセット';
  syncPresetNav();
  if(!list.length){
    $('#presetList').innerHTML='<div class="empty">このキャラクターのプリセットはありません。</div>';
    return;
  }
  const p=list[state.currentPresetPos];
  workingState(p);
  $('#presetList').innerHTML=`<div class="preset-grid"><article class="preset"><div class="preset-head"><div class="preset-title">${p.name?'<span translate="no">'+esc(p.name)+'</span>':'<span style="color:#8e98a7">名称なし</span>'}</div><div class="preset-meta"><span>${esc(HERO_NAMES[p.heroId]||`ID${p.heroId}`)}</span><span>登録：${formatDate(p.timestamp)}</span><span>Vessel ID：${p.vesselId}</span><span>Preset #${p.index+1}</span></div></div><div class="section"><div class="section-title">通常遺物</div>${[0,1,2].map(i=>relicCard(p,i)).join('')}</div><div class="section"><div class="section-title">深層遺物</div>${[3,4,5].map(i=>relicCard(p,i)).join('')}</div></article></div>`;
  bindRelicClicks();
}
