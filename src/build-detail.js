function simDetailHtml(result,hero=state.hero){
 const mark=arguments.length===1;
 const seen=new Set();
 const labels={start_skill:'開始戦技',start_affinity:'開始属性・状態異常',start_magic:'開始魔術・祈祷',weapon_find:'武器種発見'};
 function card(r,i){const m=relicMeta(r.relicId);const effects=(r.effects||[]).map(id=>{
  const rule=simRuleMasterForEffect(id,r),group=String(rule?.conflictGroup||'').toLowerCase();
  const badge=mark&&state.simConditions.has(simEffectKeyFor(id,r))?'<span class="match-mark" title="検索条件">✓</span>':'';
  if(rule?.ruleType!=='LEFTMOST_WINS'||!labels[group])return `<div>${badge}${esc(effectName(id))}</div>`;
  const key=hero===6&&(group==='start_skill'||group==='start_magic')?'revenant_start':group,applied=!seen.has(key);seen.add(key);
  return `<div class="priority-effect priority-${group} ${applied?'is-applied':'is-inactive'}"><span class="priority-label">${labels[group]} · ${applied?'適用':'左側優先で未適用'}</span>${applied?badge:""}${esc(effectName(id))}</div>`;
 }).join('');return `<div class="sim-detail-relic"><div class="sim-detail-head"><span class="dot" style="background:${COLOR_HEX[m.color]||'#999'}"></span><span class="sim-detail-name">Slot ${i%3+1}：${esc(m.name)}</span>${!m.known?'<span class="deep">判定不能</span>':m.deep?'<span class="deep">深層</span>':''}</div><div class="sim-detail-effects">${effects}${(r.curses||[]).map(id=>`<div class="sim-detail-curse">${esc(effectName(id))}</div>`).join('')}</div></div>`;}
 return totalPanel(result,hero)+`<div class="sim-detail-group"><div class="sim-detail-group-title">通常遺物</div>${result.relics.slice(0,3).map((r,i)=>card(r,i)).join('')}</div><div class="sim-detail-group"><div class="sim-detail-group-title">深層遺物</div>${result.relics.slice(3).map((r,i)=>card(r,i+3)).join('')}</div>`;
}
function renderSimDetail(result){
 const host=$('#simResultDetail');if(!result){host.innerHTML='<div class="sim-empty">左の検索結果を選択してください。</div>';return;}
 const saved=mySetSaved(result);
 host.innerHTML=`<div class="myset-save"><label>マイセット名<input id="mySetName" maxlength="80" placeholder="${esc(HERO_NAMES[state.hero]||'')} / ${esc(result.vessel.name)}"></label><button class="btn primary" id="saveMySetBtn" ${saved?'disabled':''}>${saved?'保存済み':'遺物構成を保存'}</button></div>${simDetailHtml(result)}`;
 $('#saveMySetBtn').onclick=saveCurrentMySet;
}
