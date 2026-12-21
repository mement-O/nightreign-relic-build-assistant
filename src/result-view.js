function renderSimDemeritFilter(){
 const host=$('#simDemeritFilter');if(!host)return;
 const selected=simDemeritFilterState().keys;
 const names=new Set(selected);
 const counts=new Map();
 for(const result of state.simResults)for(const n of new Set(simDemeritNamesFromRelics(result.relics))){names.add(n);counts.set(n,(counts.get(n)||0)+1);}
 const common=n=>state.simResults.complete===true&&state.simResults.length>0&&counts.get(n)===state.simResults.length&&!selected.has(n);
 const list=[...names].sort((a,b)=>demeritLabel(a).localeCompare(demeritLabel(b),'ja'));
 if(!list.length){host.innerHTML='';return}
 host.innerHTML=`<div class="sim-demerit-filter-box"><div class="sim-demerit-filter-head"><div><div class="sim-demerit-filter-title">検索結果に含まれるデメリット効果</div><div class="sim-demerit-filter-help">チェックした効果を含む構成を次回検索から除外します。追加スキル候補を表示中は自動で再検索します。検索条件を変更するまで選択状態を保持します。</div></div><div class="muted">除外：${selected.size}件</div></div><div class="sim-demerit-filter-grid">${list.map(n=>`<label class="sim-demerit-filter-item ${selected.has(n)?'selected':''}"><input type="checkbox" data-sim-demerit-exclude="${esc(n)}" ${selected.has(n)?'checked':''} ${common(n)?'disabled':''}><span>${esc(demeritLabel(n))} <small>${counts.get(n)||0} / ${state.simResults.length}</small>${common(n)?'<small class="muted">（取得した全結果に共通）</small>':''}</span></label>`).join('')}</div></div>`;
 document.querySelectorAll('[data-sim-demerit-exclude]').forEach(ch=>ch.onchange=()=>{
  if(ch.disabled)return;
  const s=simDemeritFilterState(),name=ch.dataset.simDemeritExclude;
  if(ch.checked)s.keys.add(name);else s.keys.delete(name);
  simDemeritSelectionChanged()
 })
}
function simColorChip(c){const cls=c==='any'?' any':'';const color={red:'#ff4053',blue:'#3292ff',yellow:'#ffbd1d',green:'#14c875'}[c]||'';return `<span class="sim-color-chip${cls}" ${c==='any'?'':`style="background:${color}"`} title="${c}"></span>`}
function simDemeritSummary(result){const names=[];for(const r of result.relics)for(const id of r.curses||[])names.push(effectName(id));if(!names.length)return '<span class="sim-no-demerit">デメリットなし</span>';const m=new Map();for(const n of names)m.set(n,(m.get(n)||0)+1);return [...m].map(([n,c])=>`${esc(n)}${c>1?` ×${c}`:''}`).join(' / ')}
function simResultBenefits(){
 if(state.simResults.complete!==undefined&&state.simResults.benefits)return state.simResults.benefits;
 const items=new Map();
 const catalog=simCatalog(),allowed=new Set(catalog.map(x=>x.master.masterKey));
 const selected=new Set(catalog.filter(x=>state.simConditions.has(x.key)).map(x=>x.master.masterKey));
 const sources=state.simResults;
 for(const result of sources){const seen=new Set();
  for(const {id,relic} of simEffectiveRecords(result.relics)){
   const rule=simRuleMasterForEffect(id,relic),info=effectInfo(id);
   if(rule&&(rule.ruleType==='DEMERIT'||String(rule.category).startsWith('demerit_')||(rule.character&&rule.character!==HERO_NAMES[state.hero])))continue;
   if(!rule||!allowed.has(rule.masterKey)||selected.has(rule.masterKey))continue;
   const ranked=rule&&(rule.uiMode==='RANK_SUM'||rule.ruleType==='UNIQUE_LEVEL');
   const key=simBenefitIdentity(id,relic);
   if(seen.has(key))continue;seen.add(key);
   if(!items.has(key)){
    let label=rule?simRuleName(rule):effectName(id);
    if(ranked)label+=` ＋${info.level??0}`;
    label+=relicMeta(relic.relicId).deep?'（深層）':'';
    items.set(key,{key,label,category:rule?.gameGroup||'その他',count:0,required:state.simConditions.has(simEffectKeyFor(id,relic)),order:rule?.displayOrder??99999});
   }
   items.get(key).count++;
  }
 }
 const groupOrder=new Map((window.NR_GAME_FILTER_MASTER?.hierarchy||[]).flatMap(major=>major.groups.map(group=>group.label)).map((label,index)=>[label,index]));
 const sortedBenefits=[...items.values()].sort((a,b)=>(groupOrder.get(a.category)??999)-(groupOrder.get(b.category)??999)||a.order-b.order||a.label.localeCompare(b.label,'ja'));
 if(state.simResults.complete!==undefined)Object.defineProperty(state.simResults,'benefits',{value:sortedBenefits});return sortedBenefits;
}
function simBenefitPreviewItems(){const items=new Map(simResultBenefits().map(x=>[x.key,x]));for(const [key,x] of simBenefitFilterState())if(!items.has(key))items.set(key,{...x,count:0});return [...items.values()].sort((a,b)=>Number(simBenefitFilterState().has(b.key))-Number(simBenefitFilterState().has(a.key)));}
function renderSimBenefitPreview(){const items=simBenefitPreviewItems(),button=$('#simBenefitPreviewBtn');if(!button)return;button.disabled=(!state.simResults.length&&!simBenefitFilterState().size)||simActiveSearch!==null;button.textContent='メリット効果の除外候補を見る（除外 '+simBenefitFilterState().size+'種類）';const select=$('#simBenefitCategory'),previous=select.value;select.innerHTML='<option value="">すべての分類</option>'+[...new Set(items.map(x=>x.category))].map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('');select.value=previous;renderSimBenefitPreviewList(items);}
function renderSimBenefitPreviewList(items=simBenefitPreviewItems()){const draft=simBenefitDraft||simBenefitFilterState(),query=normalizeEffectIdentity($('#simBenefitQuery').value),category=$('#simBenefitCategory').value;const shown=items.filter(x=>(!category||x.category===category)&&(!query||(window.NR_I18N?.matches(x.label,query)??normalizeEffectIdentity(x.label).includes(query))));$('#simBenefitPreviewCount').textContent=shown.length+' / '+items.length+'種類・取得した検索結果 '+state.simResults.length+'件・選択 '+draft.size+'種類';$('#simBenefitPreviewList').innerHTML=shown.map(x=>'<li class="benefit-preview-row"><label><input type="checkbox" data-benefit-key="'+esc(x.key)+'" '+(draft.has(x.key)?'checked':'')+'><span class="benefit-preview-category">'+esc(x.category)+'</span> '+esc(x.label.replace(/（通常）/g,''))+(simBenefitFilterState().has(x.key)?'（除外中）':'')+'</label><span>'+x.count+' / '+state.simResults.length+'件</span></li>').join('')||'<li class="sim-empty">該当するメリット効果はありません。</li>';document.querySelectorAll('[data-benefit-key]').forEach(ch=>ch.onchange=()=>{const item=items.find(x=>x.key===ch.dataset.benefitKey);if(ch.checked)simBenefitDraft.set(item.key,item);else simBenefitDraft.delete(item.key);renderSimBenefitPreviewList();});}

function buildTotals(result,hero){
 const totals=new Map(),seen=new Set(),curses=new Map();
 for(const r of result.relics){
  for(const id of r.curses||[]){
   const label=effectName(id);
   const row=curses.get(label)||{label,n:0,order:Infinity};
   row.order=Math.min(row.order,simRuleMasterForEffect(id,r)?.displayOrder??Infinity);
   row.n++;curses.set(label,row);
  }
  for(const id of r.effects||[]){
   const rule=simRuleMasterForEffect(id,r);
   if(!rule||rule.ruleType==='DEMERIT'||(rule.character&&rule.character!==HERO_NAMES[hero]))continue;
   let group=simConflictGroupForEffect(id,r);
   if(hero===6&&['start_skill','start_magic'].includes(group))group='rev';
   if(group&&seen.has(group))continue;if(group)seen.add(group);
   const k=simEffectKeyFor(id,r),mode=simRuleMode(rule);
   let row=totals.get(k);
   if(!row){
    let label=mode==='unique_level'?effectName(id):simRuleName(rule);
    if(rule.deepAvailable&&!rule.normalAvailable)label+='（深層）';
    row={label,mode,n:0,order:rule.displayOrder??Infinity};totals.set(k,row)
   }
   row.n+=mode==='rank_sum'?(effectInfo(id).level??0)+Number(!!rule.zeroBasedRank):1;
  }
 }
 return {totals,curses}
}
function totalPanel(result,hero){
 const {totals,curses}=buildTotals(result,hero);
 const numeric=[],other=[];
 for(const row of totals.values()){
  (row.mode==='rank_sum'||row.mode==='count'?numeric:other).push(row);
 }
 function section(title,kind,rows){
  if(!rows.length)return '';
  rows.sort((a,b)=>a.order-b.order||a.label.localeCompare(b.label,'ja'));
  const lines=rows.map(({label,mode,n})=>{
   const value=kind==='negative'?'×'+n:mode==='rank_sum'?n+'pt':mode==='count'?n+'個':'';
   return `<li><span>${esc(label)}</span>${value?'<b>'+value+'</b>':''}</li>`;
  });
  return `<section class="total-group ${kind}"><h4>${title}</h4><ul>${lines.join('')}</ul></section>`;
 }
 return '<details class="totals"><summary>合計効果</summary>'+
  section('加算・個数型','numeric',numeric)+section('その他の効果','other',other)+
  section('デメリット','negative',[...curses.values()])+'</details>';
}
function renderConditions(cat){
 const host=$('#chips');if(!host)return;
 $('#pickedCount').textContent='('+state.simConditions.size+')';
 const items=new Map(cat.map(i=>[i.key,i]));
 host.innerHTML=[...state.simConditions].map(([k,c])=>{
  const item=items.get(k),value=!item?'':c.rule==='rank_sum'?simPointLabel(item,c.value):c.rule==='count'?c.value+'個':'';
  const cls=item?simConflictUiClass(simUiConflictGroup(item)):"";
  return `<span class="${esc(cls)}"><button data-jump="${esc(k)}" ${item?'':'disabled'}><span>${esc(item?.display||c.label)}</span> <b>${value}</b></button><button data-drop="${esc(k)}" aria-label="条件を外す">×</button></span>`
 }).join('');
 host.onclick=e=>{
  const button=e.target.closest('button');if(!button)return;
  if(button.dataset.drop){state.simConditions.delete(button.dataset.drop);simSearchConditionsChanged();persistAppState();renderSimulator();return}
  const el=[...document.querySelectorAll('[data-sim-check]')].find(n=>n.dataset.simCheck===button.dataset.jump);
  if(el){el.focus({preventScroll:true});el.closest('label').scrollIntoView({block:'center'})}
 }
}
function sortResults(){
 const mode=$('#sortBuilds').value;
 const allowed=mode==='extra'?new Set(simCatalog().map(item=>item.key)):null;
 const saved=new Set(mySets.map(s=>s.key));
 const scores=state.simResults.map((r,i)=>{
  if(r.searchOrder===undefined)Object.defineProperty(r,'searchOrder',{value:i});
  let score=0;
  if(mode==='copies')score=r.relics.reduce((n,x)=>n+(x.curses||[]).length,0);
  if(mode==='types')score=new Set(simDemeritNamesFromRelics(r.relics)).size;
  if(mode==='extra')score=-[...buildTotals(r,state.hero).totals.keys()].filter(k=>allowed.has(k)&&!state.simConditions.has(k)).length;
  if(mode==='saved')score=-Number(saved.has(mySetKey(r)));
  return {score,r}
 });
 scores.sort((a,b)=>a.score-b.score||a.r.searchOrder-b.r.searchOrder);
 scores.forEach(({r},i)=>state.simResults[i]=r);
 state.simResultPage=0;state.simSelectedResult=state.simResults.length?0:-1;
 renderSimResults();$('#simResultList').scrollTop=0;
}
function visibleSets(){
 const hero=Number($('#setHero')?.value),q=String($('#setQuery')?.value||'').trim().normalize('NFKC').toLowerCase();
 return mySets.filter(s=>(!hero||s.hero===hero)&&s.name.normalize('NFKC').toLowerCase().includes(q))
}


function renderSimResults(){const pages=Math.max(1,Math.ceil(state.simResults.length/50));state.simResultPage=Math.min(state.simResultPage,pages-1);$('#simResultPages').innerHTML='<button class="btn" id="simPagePrev" '+(!state.simResultPage?'disabled':'')+'>前へ</button> '+(state.simResultPage+1)+' / '+pages+'ページ <button class="btn" id="simPageNext" '+(state.simResultPage>=pages-1?'disabled':'')+'>次へ</button>';$('#simPagePrev').onclick=()=>{state.simResultPage--;renderSimResults()};$('#simPageNext').onclick=()=>{state.simResultPage++;renderSimResults()};renderSimBenefitPreview();if(!$('#simResultList'))return;$('#simResultCount').textContent=state.simResults.length?`(${state.simResults.length}件)`:'';if(!state.simResults.length){$('#simResultList').innerHTML=(window.NR_I18N?.sourceText($('#simSearchStatus'))||$('#simSearchStatus').textContent).includes('検索完了')?'<div class="sim-empty">条件に合う構成はありません。検索条件や除外する効果を見直してください。</div>':'<div class="sim-empty">検索後に結果を表示します。</div>';$('#simResultDetail').innerHTML='<div class="sim-empty">左の検索結果を選択してください。</div>';return}$('#simResultList').innerHTML=state.simResults.slice(state.simResultPage*50,(state.simResultPage+1)*50).map((r,j)=>{const i=state.simResultPage*50+j;return `<button class="sim-result-item ${i===state.simSelectedResult?'active':''} ${mySetSaved(r)?'is-saved':''}" data-sim-result="${i}"><div class="sim-result-top"><span class="sim-vessel-name">${esc(r.vessel.name)}${mySetSaved(r)?'<span class="saved-badge">保存済み</span>':''}</span><span class="sim-color-row">${r.vessel.slots.slice(0,3).map(simColorChip).join('')}<span class="sim-divider"></span>${r.vessel.slots.slice(3).map(simColorChip).join('')}</span></div><div class="sim-demerits">${simDemeritSummary(r)}</div></button>`}).join('');document.querySelectorAll('[data-sim-result]').forEach(b=>b.onclick=()=>{state.simSelectedResult=Number(b.dataset.simResult);renderSimResults()});renderSimDetail(state.simResults[state.simSelectedResult])}
