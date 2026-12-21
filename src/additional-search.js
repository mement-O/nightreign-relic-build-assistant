function simAdditionalUniverse(cat){
 const out=new Map(),existing=state.simConditions;
 const activeConflictGroups=new Set();
 for(const [k] of existing){
  const item=cat.find(x=>x.key===k),cg=simUiConflictGroup(item);
  if(cg)activeConflictGroups.add(simConflictUiNormalized(cg))
 }
 for(const item of cat){
  const cur=existing.get(item.key),cg=simUiConflictGroup(item);
  if(!cur&&cg&&activeConflictGroups.has(simConflictUiNormalized(cg)))continue;
  if(cur){
   if(item.rule==='rank_sum'||item.rule==='count'){
    for(let v=Number(cur.value)+1;v<=item.max;v++){
     const id=`${item.key}::${v}`;
     out.set(id,{id,key:item.key,value:v,rule:item.rule,label:item.display,cat:item.cat,item,kind:'upgrade',from:Number(cur.value)})
    }
   }
   continue
  }
  if(item.rule==='rank_sum'||item.rule==='count'){
   for(let v=item.min;v<=item.max;v++){
    const id=`${item.key}::${v}`;
    out.set(id,{id,key:item.key,value:v,rule:item.rule,label:item.display,cat:item.cat,item,kind:'new'})
   }
  }else{
   const id=`${item.key}::on`;
   out.set(id,{id,key:item.key,value:null,rule:item.rule,label:item.display,cat:item.cat,item,kind:'new'})
  }
 }
 return out
}
function simAdditionalBaseStatus(measures){
 const rankMeta=simRankMetaMap(),upgrades=[];
 for(const [k,c] of state.simConditions){
  const m=measures.get(k)||{count:0,sum:0,present:false};
  if(c.rule==='rank_sum'){
   const target=simRankTargetPoints(k,c.value,rankMeta);
   if(!m.present||m.sum<target)return null;
   if(m.sum>target)upgrades.push([k,m.sum-(rankMeta.get(k)?.zeroBased?1:0)]);
  }else if(c.rule==='count'){
   if(m.count<c.value)return null;
   if(m.count>c.value)upgrades.push([k,m.count]);
  }else if(!m.present)return null
 }
 return upgrades.length<=1?upgrades:null
}
function simAdditionalCanStillReach(measures,bounds,depth){
 const rankMeta=simRankMetaMap();let alreadyHigher=0;
 for(const [k,c] of state.simConditions){
  const m=measures.get(k)||{count:0,sum:0,present:false},b=bounds[depth]?.get(k)||{sum:0,count:0,present:false};
  if(c.rule==='rank_sum'){
   const target=simRankTargetPoints(k,c.value,rankMeta);
   if(m.sum>target)alreadyHigher++;
   if(m.sum+b.sum<target)return false
  }else if(c.rule==='count'){
   if(m.count>c.value)alreadyHigher++;
   if(m.count+b.count<c.value)return false
  }else if(!m.present&&!b.present)return false
 }
 return alreadyHigher<=1
}
function simMeasureAllCatalogBenefits(relics,cat){
 const byKey=new Map(cat.map(x=>[x.key,x])),ignored=activeIgnoredKeys(),rankMeta=simRankMetaMap(),measures=new Map();
 for(const rec of simEffectiveRecords(relics)){
  if(isEffectIgnored(rec.id,ignored))continue;
  // simCatalog already applies the patched rule master, hero and ignore filters.
  // Reuse that catalog instead of reclassifying Japanese labels with legacy rules.
  const k=simEffectKeyFor(rec.id,rec.relic),item=byKey.get(k);if(!item)continue;
  let m=measures.get(k);if(!m){m={count:0,sum:0,present:false};measures.set(k,m)}
  m.count++;m.sum+=simRankPoints(k,rec.e.level??0,rankMeta);m.present=true
 }
 return measures
}
function simCollectAdditionalFromComposition(relics,cat,universe,found,mode){
 const measures=simMeasureAllCatalogBenefits(relics,cat),rankMeta=simRankMetaMap();
 if(mode==='new'){
  for(const item of cat){
   if(state.simConditions.has(item.key))continue;
   const cg=simUiConflictGroup(item);
   if(cg){
    let blocked=false;
    for(const [k] of state.simConditions){
     const other=cat.find(x=>x.key===k);
     if(other&&simConflictUiNormalized(simUiConflictGroup(other))===simConflictUiNormalized(cg)){blocked=true;break}
    }
    if(blocked)continue
   }
   const m=measures.get(item.key);if(!m?.present)continue;
   let id;
   if(item.rule==='rank_sum')id=`${item.key}::${m.sum-(rankMeta.get(item.key)?.zeroBased?1:0)}`;
   else if(item.rule==='count')id=`${item.key}::${m.count}`;
   else id=`${item.key}::on`;
   if(universe.has(id))found.set(id,universe.get(id))
  }
 }else if(mode?.key){
  const item=cat.find(x=>x.key===mode.key),m=measures.get(mode.key);
  if(!item||!m?.present)return;
  let value=item.rule==='rank_sum'?m.sum-(rankMeta.get(item.key)?.zeroBased?1:0):m.count;
  const id=`${item.key}::${value}`;
  if(universe.has(id))found.set(id,universe.get(id))
 }
}
async function simEnumerateActualForAdditional(groups,onComposition,progress){
 const searchRevision=simSearchRevision;
 const chosen=Array(6),used=new Set();let stopped=false;
 async function rec(depth){
  if(stopped||state.simAdditionalCancelRequested||searchRevision!==simSearchRevision){stopped=true;return true;}
  if(depth===6){
   progress.actual++;
   // Share normal search's demerit rule before either new or upgrade collection.
   // Rejected compositions must not trigger the upgrade branch's early stop.
   const res=(simHasExcludedDemerit(chosen)||simHasExcludedBenefit(chosen))?false:onComposition([...chosen]);
   if(res===true){stopped=true;return true}
   if((progress.actual&2047)===0&&performance.now()-progress.lastYield>30){
    progress.lastYield=performance.now();await new Promise(r=>setTimeout(r,0))
   }
   return false
  }
  for(const relic of groups[depth].members){
   if(used.has(relic.ga))continue;
   used.add(relic.ga);chosen[depth]=relic;
   if(await rec(depth+1)){used.delete(relic.ga);return true}
   used.delete(relic.ga)
  }
  return false
 }
 await rec(0);return stopped
}
function renderSimAdditionalCandidates(){
 const host=$('#simAdditionalCandidates');if(!host)return;
 const list=state.simAdditionalCandidates||[],stats=state.simAdditionalStats;
 if(!list.length&&!stats){host.innerHTML='';return}
 const fmt=(v,value=v.value)=>v.rule==='rank_sum'?simPointLabel(v.item,value):v.rule==='count'?`${value}個`:'';
 const upgrades=list.filter(x=>x.kind==='upgrade');
 const additions=list.filter(x=>x.kind!=='upgrade');
 const order=new Map(SIM_CATEGORY_ORDER.map((c,i)=>[c,i]));
 const sorter=(a,b)=>(order.get(a.cat)??99)-(order.get(b.cat)??99)||a.label.localeCompare(b.label,'ja')||(a.value??0)-(b.value??0);
 upgrades.sort(sorter);additions.sort(sorter);
 const group=(title,items)=>items.length?`<div class="sim-additional-group"><div class="sim-additional-group-title">${title}</div><div class="sim-additional-grid">${items.map(x=>{
   const label=x.kind==='upgrade'?`${esc(x.label)} <span class="arrow">${fmt(x,x.from)} →</span> ${fmt(x)}`:`${esc(x.label)}${fmt(x)?` ${fmt(x)}`:''}`;
   return `<button class="sim-additional-item ${x.kind==='upgrade'?'upgrade':''}" data-sim-additional="${esc(x.id)}">${label}</button>`
 }).join('')}</div></div>`:'';
 const statsText=stats?`${stats.patterns.toLocaleString()}探索パターン / ${stats.compositions.toLocaleString()}実構成 / ${stats.elapsed}`:'';
 host.innerHTML=`<div class="sim-additional-box"><div class="sim-additional-head"><div><div class="sim-additional-title">追加スキル候補（${list.length}件）</div><div class="sim-additional-help">候補を選ぶと現在の検索条件へ反映します。既存の加算・個数条件の上位候補を優先表示しています。</div></div><div class="sim-additional-stats">${statsText}</div></div>${list.length?group('現在の条件を強化',upgrades)+group('新しく追加できる効果',additions):'<div class="sim-additional-empty">現在の条件から追加できる効果は見つかりませんでした。</div>'}</div>`;
 document.querySelectorAll('[data-sim-additional]').forEach(btn=>btn.onclick=()=>{
  const c=(state.simAdditionalCandidates||[]).find(x=>x.id===btn.dataset.simAdditional);if(!c)return;
  const cat=simCatalog(),item=cat.find(x=>x.key===c.key);if(!item)return;
  const cg=simUiConflictGroup(item);
  if(cg){
   const conflictSet=simUiConflictSet(cg);
   for(const [otherKey] of [...state.simConditions]){
    if(otherKey===c.key)continue;
    const other=cat.find(x=>x.key===otherKey);
    if(other&&conflictSet.has(simUiConflictGroup(other)))state.simConditions.delete(otherKey)
   }
  }
  state.simConditions.set(c.key,{key:c.key,value:(c.rule==='rank_sum'||c.rule==='count')?c.value:null,rule:c.rule,label:item.display});
  simSearchConditionsChanged();persistAppState();renderSimulator()
 })
}
async function runSimulatorAdditionalSearch(){
 if(!state.relics.size)return;
 if(!state.simConditions.size){showAlert('まず検索条件を1つ以上選択してください。');return}
 const searchRevision=simBeginSearch('additional');
 const started=performance.now(),formatElapsed=ms=>{if(ms<1000)return `${Math.round(ms)}ms`;const s=ms/1000;if(s<60)return `${s.toFixed(s<10?2:1)}秒`;const m=Math.floor(s/60),rs=s-m*60;return `${m}分${rs.toFixed(1)}秒`};
 simUpdateSearchButtons();
 state.simAdditionalCandidates=[];state.simAdditionalStats=null;renderSimAdditionalCandidates();
 simSearchRankMetaCache=simRankMetaMap();
 await new Promise(r=>setTimeout(r,0));
 if(searchRevision!==simSearchRevision)return;
 const cat=simCatalog(),universe=simAdditionalUniverse(cat),found=new Map(),searchInfo=simBuildSearchInfo(),vessels=SIM_VESSELS[state.hero]||[];
 let patterns=0,actual=0,lastYield=performance.now(),stopAll=false;
 const progress={actual:0,lastYield};let timeLimit=false;const deadline=setTimeout(()=>{if(searchRevision===simSearchRevision){timeLimit=true;simRequestCancel('additional')}},60000);
 try{
  outer:for(const vessel of vessels){
   if(state.simAdditionalCancelRequested||searchRevision!==simSearchRevision)break outer;
   const groupPools=simGroupedCandidatePools(vessel,searchInfo);if(groupPools.some(p=>!p.length))continue;
   const bounds=simRemainingGroupBounds(groupPools),measures=new Map(),seenConflicts=new Set(),chosenGroups=[];
   async function dfs(depth){
    if(searchRevision!==simSearchRevision)return true;
    if(state.simAdditionalCancelRequested){stopAll=true;return true}
    if(stopAll)return true;
    if(!simAdditionalCanStillReach(measures,bounds,depth))return false;
    if(depth===6){
     const upgrades=simAdditionalBaseStatus(measures);if(upgrades===null)return false;
     patterns++;
     if(upgrades.length===1){
      const [key,value]=upgrades[0],id=`${key}::${value}`;
      if(universe.has(id)&&!found.has(id)){
       let accepted=false;
       await simEnumerateActualForAdditional(chosenGroups,relics=>{
        accepted=true;simCollectAdditionalFromComposition(relics,cat,universe,found,{key});return true
       },progress);
      }
     }else{
      await simEnumerateActualForAdditional(chosenGroups,relics=>{
       simCollectAdditionalFromComposition(relics,cat,universe,found,'new');
       // all candidate possibilities found: safe global early stop
       if(found.size>=universe.size)return true
      },progress);
     }
     if(found.size>=universe.size){stopAll=true;return true}
     return false
    }
    for(const group of groupPools[depth]){
     chosenGroups.push(group);const undo=simApplyGroup(group,measures,seenConflicts);
     if(await dfs(depth+1)){undo();chosenGroups.pop();return true}
     undo();chosenGroups.pop();
     if(searchRevision!==simSearchRevision)return true;
     if(performance.now()-progress.lastYield>35){
      progress.lastYield=performance.now();
      state.simAdditionalCandidates=[...found.values()];
      state.simAdditionalStats={patterns,compositions:progress.actual,elapsed:formatElapsed(performance.now()-started)};
      renderSimAdditionalCandidates();
      await new Promise(r=>setTimeout(r,0));
      if(state.simAdditionalCancelRequested){stopAll=true;return true}
     }
    }
    return false
   }
   await dfs(0);
   if(stopAll)break outer
  }
 }finally{
  clearTimeout(deadline);simFinishSearch(searchRevision)
 }
 if(searchRevision!==simSearchRevision)return;
 state.simAdditionalCandidates=[...found.values()];
 const elapsed=formatElapsed(performance.now()-started);
 state.simAdditionalStats={patterns,compositions:progress.actual,elapsed,cancelled:state.simAdditionalCancelRequested};
 renderSimAdditionalCandidates();
 if(state.simAdditionalCancelRequested){
  const host=$('#simAdditionalCandidates .sim-additional-stats');
  if(host)host.textContent=`${timeLimit?"60秒の安全停止":"中断"} / ${patterns.toLocaleString()}探索パターン / ${progress.actual.toLocaleString()}実構成 / ${elapsed}`;
 }
}
