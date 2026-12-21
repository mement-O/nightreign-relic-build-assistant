async function simMaterializeGroupPatternAsync(vessel,groups,limit,revision){
 let ticks=0;
 const out=[],chosen=Array(6),used=new Set();
 async function rec(depth){
  if(state.simAdditionalCancelRequested||revision!==simSearchRevision)return;
  if(++ticks%512===0){await new Promise(r=>setTimeout(r,0));if(state.simAdditionalCancelRequested||revision!==simSearchRevision)return;}
  if(out.length>=limit||state.simAdditionalCancelRequested||revision!==simSearchRevision)return;
  if(depth===6){
   const relics=[...chosen];
   // Pattern search and actual relic expansion must use the identical exact-match rule.
   // This also guards future changes to rank aggregation / conflict handling.
   if(simMatches(relics)&&!simHasExcludedDemerit(relics)&&!simHasExcludedBenefit(relics))out.push({vessel,relics});
   return
  }
  for(const relic of groups[depth].members){
   if(used.has(relic.ga))continue;
   used.add(relic.ga);chosen[depth]=relic;await rec(depth+1);used.delete(relic.ga);
   if(out.length>=limit)return
  }
 }
 await rec(0);return out
}

async function runSimulatorSearch(){
 if(!state.relics.size)return;if(!state.simConditions.size){showAlert('検索する効果を1つ以上選択してください。');return}
 if($('#sortBuilds'))$('#sortBuilds').value='';const searchRevision=simBeginSearch('normal');state.simResultPage=0;const resultLimit=state.simSearchMode==='all'?20000:Number(state.simSearchMode);
 const searchStartedAt=performance.now();let timedOut=false;const safetyTimer=setTimeout(()=>{if(searchRevision===simSearchRevision){timedOut=true;state.simAdditionalCancelRequested=true;simUpdateSearchButtons();}},60000);
 const formatElapsed=ms=>{if(ms<1000)return `${Math.round(ms)}ms`;const s=ms/1000;if(s<60)return `${s.toFixed(s<10?2:1)}秒`;const m=Math.floor(s/60),rs=s-m*60;return `${m}分${rs.toFixed(1)}秒`};
 // v7で追加した+0始まりランク判定用メタ情報は、simCatalog()の全遺物走査を伴う。
 // 探索ノードごとに再生成すると極端に遅くなるため、検索1回につき1度だけ固定する。
 simSearchRankMetaCache=simRankMetaMap();
 simUpdateSearchButtons();state.simResults=[];state.simSelectedResult=-1;
 $('#simSearchStatus').innerHTML='<div class="note">検索中… 0件（探索パターン 0 / 経過 0.00秒）</div>';renderSimDemeritFilter();renderSimResults();
 await new Promise(r=>setTimeout(r,0));
 if(searchRevision!==simSearchRevision){clearTimeout(safetyTimer);return;}
 const vessels=SIM_VESSELS[state.hero]||[],searchInfo=simBuildSearchInfo();let capped=false,nodes=0,lastYield=performance.now(),matchedPatterns=0;
 const measures=new Map(),seenConflicts=new Set(),chosenGroups=[];
 try{
  outer:for(const vessel of vessels){
   const groupPools=simGroupedCandidatePools(vessel,searchInfo);if(groupPools.some(p=>!p.length))continue;
   const bounds=simRemainingGroupBounds(groupPools);
   async function dfs(depth){
    if(searchRevision!==simSearchRevision||state.simAdditionalCancelRequested)return true;
    if(state.simResults.length>=resultLimit){capped=true;return true}
    if(!simCanStillReach(measures,bounds,depth))return false;
    if(depth===6){
     if(simMeasureMatches(measures)){
      matchedPatterns++;
      const actual=await simMaterializeGroupPatternAsync(vessel,chosenGroups,resultLimit-state.simResults.length,searchRevision);
      if(searchRevision!==simSearchRevision)return true;for(const result of actual)state.simResults.push(result);
      if(state.simResults.length>=resultLimit){capped=true;return true}
     }
     return false
    }
    for(const group of groupPools[depth]){
     nodes++;chosenGroups.push(group);const undo=simApplyGroup(group,measures,seenConflicts);
     if(!simExceeded(measures)&&await dfs(depth+1)){undo();chosenGroups.pop();return true}
     undo();chosenGroups.pop();
     if(searchRevision!==simSearchRevision)return true;
     if(nodes%1000===0||performance.now()-lastYield>40){const now=performance.now();$('#simSearchStatus').innerHTML=`<div class="note">検索中… ${state.simResults.length}件 / ${nodes.toLocaleString()}探索パターン（成立パターン ${matchedPatterns.toLocaleString()} / 経過 ${formatElapsed(now-searchStartedAt)}）</div>`;await new Promise(r=>setTimeout(r,0));lastYield=performance.now()}
    }
    return false
   }
   if(await dfs(0)&&(state.simResults.length>=resultLimit||searchRevision!==simSearchRevision||state.simAdditionalCancelRequested))break outer
  }
 }finally{clearTimeout(safetyTimer);simFinishSearch(searchRevision)}
 if(searchRevision!==simSearchRevision)return;
 Object.defineProperty(state.simResults,'complete',{value:!capped&&!timedOut&&!state.simAdditionalCancelRequested});if(timedOut)$('#simSearchStatus').dataset.safetyStop='true';else delete $('#simSearchStatus').dataset.safetyStop;state.simSelectedResult=state.simResults.length?0:-1;const elapsed=formatElapsed(performance.now()-searchStartedAt);
 $('#simSearchStatus').innerHTML=state.simAdditionalCancelRequested?`<div class="note">検索中断（全件未完了）：${state.simResults.length}件（検索時間：${elapsed}）</div>`:capped?`<div class="sim-limit-note">${state.simSearchMode==='all'?'安全上限2万件に到達しました（全件未完了）。':`${resultLimit}件で検索を打ち切りました。ほかにも結果がある可能性があります。`}検索時間：${elapsed}（${nodes.toLocaleString()}探索パターン / 成立パターン ${matchedPatterns.toLocaleString()}）</div>`:`<div class="note">検索完了：${state.simResults.length}件（${nodes.toLocaleString()}探索パターン / 成立パターン ${matchedPatterns.toLocaleString()} / 検索時間：${elapsed}）</div>`;if(timedOut)$('#simSearchStatus').innerHTML+='<div class="note">60秒の安全停止（全件未完了）</div>';renderSimDemeritFilter();renderSimResults();persistAppState()
}
