function simColorIndex(name){return {red:0,blue:1,yellow:2,green:3}[name]}
function simRelicFitsSlot(r,slotColor,slotIndex){const m=relicMeta(r.relicId);if(!m.known)return false;if((slotIndex<3&&m.deep)||(slotIndex>=3&&!m.deep))return false;if(slotColor==='any')return true;return m.color===simColorIndex(slotColor)}
function simConflictGroup(name){
 const n=String(name||'');
 if(/^潜在する力から、.+を見つけやすくなる$/.test(n))return 'weapon_find';
 if(/出撃時の武器/.test(n)&&/戦技/.test(n))return 'start_skill';
 if(/出撃時の武器/.test(n)&&/魔術|祈祷|杖|聖印/.test(n))return 'start_magic';
 if(/出撃時の武器/.test(n)&&/魔力|炎|雷|聖|毒|出血|冷気|属性/.test(n))return 'start_affinity';
 return null
}
function simConflictGroupForEffect(id,relic){
 const rule=simRuleMasterForEffect(id,relic);
 return simConflictGroupFromRule(rule)||simConflictGroup(effectName(id))
}
function simUiConflictGroup(item){return simConflictGroupFromRule(item?.master)||simConflictGroup(item?.display||item?.base||'')}
function simUiConflictSet(group){
 // 復讐者のみ、開始戦技変更と開始魔術/祈祷変更も相互競合。
 if(state.hero===6&&(group==='start_skill'||group==='start_magic'))return new Set(['start_skill','start_magic']);
 return new Set(group?[group]:[])
}
function simEffectiveConflictKey(cg){
 if(state.hero===6&&(cg==='start_skill'||cg==='start_magic'))return 'revenant_start_skill_magic';
 return cg
}
function simEffectiveRecords(relics){const out=[],seenConflict=new Set();for(let si=0;si<relics.length;si++){const r=relics[si];for(const id of r.effects||[]){const e=effectInfo(id),cg=simConflictGroupForEffect(id,r),ck=simEffectiveConflictKey(cg);if(ck){if(seenConflict.has(ck))continue;seenConflict.add(ck)}out.push({id,e,relic:r,slot:si})}}return out}
let simSearchRankMetaCache=null;
function simRankMetaMap(){
 if(simSearchRankMetaCache)return simSearchRankMetaCache;
 const m=new Map();
 for(const item of simCatalog())if(item.rule==='rank_sum')m.set(item.key,{zeroBased:!!item.rankZeroBased});
 return m
}
function simRankPoints(key,level,rankMeta){return (level??0)+((rankMeta.get(key)?.zeroBased)?1:0)}
function simRankTargetPoints(key,value,rankMeta){return Number(value)+((rankMeta.get(key)?.zeroBased)?1:0)}
function simMeasureConditions(relics){const recs=simEffectiveRecords(relics),wanted=new Set(state.simConditions.keys()),rankMeta=simRankMetaMap(),measures=new Map();for(const rec of recs){const k=simEffectKeyFor(rec.id,rec.relic);if(!wanted.has(k))continue;let m=measures.get(k)||{count:0,sum:0,present:false};m.count++;m.sum+=simRankPoints(k,rec.e.level??0,rankMeta);m.present=true;measures.set(k,m)}return measures}
function simMatches(relics){const measures=simMeasureConditions(relics);for(const [k,c] of state.simConditions){const m=measures.get(k)||{count:0,sum:0,present:false};if(c.rule==='rank_sum'){const rankMeta=simRankMetaMap();if(!m.present||m.sum!==simRankTargetPoints(k,c.value,rankMeta))return false}else if(c.rule==='count'){if(m.count!==c.value)return false}else if(!m.present)return false}return true}
function simBuildSearchInfo(){
 const wanted=new Set(state.simConditions.keys()), rankMeta=simRankMetaMap(), info=new Map();
 for(const r of state.relics.values()){
  const direct=[], conflicts=[];
  for(const id of r.effects||[]){
   const e=effectInfo(id),cg=simConflictGroupForEffect(id,r),key=simEffectKeyFor(id,r);
   const rec={key,level:simRankPoints(key,e.level??0,rankMeta),wanted:wanted.has(key)};
   if(cg)conflicts.push({...rec,cg:simEffectiveConflictKey(cg)}); else if(rec.wanted)direct.push(rec);
  }
  info.set(r.ga,{direct,conflicts,contributes:direct.length>0||conflicts.some(x=>x.wanted)});
 }
 return info
}
function simCandidatePools(vessel,searchInfo){
 const all=[...state.relics.values()];
 return vessel.slots.map((color,i)=>all.filter(r=>simRelicFitsSlot(r,color,i)).sort((a,b)=>Number(searchInfo.get(b.ga)?.contributes)-Number(searchInfo.get(a.ga)?.contributes)))
}
function simApplyRelic(r,searchInfo,measures,seenConflicts){
 const changes=[],newConflicts=[];const inf=searchInfo.get(r.ga)||{direct:[],conflicts:[]};
 const addRec=rec=>{let m=measures.get(rec.key);if(!m){m={count:0,sum:0,present:false};measures.set(rec.key,m)}changes.push([rec.key,m.count,m.sum,m.present]);m.count++;m.sum+=rec.level;m.present=true};
 for(const rec of inf.direct)addRec(rec);
 for(const rec of inf.conflicts){if(seenConflicts.has(rec.cg))continue;seenConflicts.add(rec.cg);newConflicts.push(rec.cg);if(rec.wanted)addRec(rec)}
 return ()=>{for(let i=changes.length-1;i>=0;i--){const [k,c,s,p]=changes[i],m=measures.get(k);m.count=c;m.sum=s;m.present=p;if(!c&&!s&&!p)measures.delete(k)}for(const cg of newConflicts)seenConflicts.delete(cg)}
}
function simMeasureMatches(measures){const rankMeta=simRankMetaMap();for(const [k,c] of state.simConditions){const m=measures.get(k)||{count:0,sum:0,present:false};if(c.rule==='rank_sum'){if(!m.present||m.sum!==simRankTargetPoints(k,c.value,rankMeta))return false}else if(c.rule==='count'){if(m.count!==c.value)return false}else if(!m.present)return false}return true}
function simExceeded(measures){const rankMeta=simRankMetaMap();for(const [k,c] of state.simConditions){const m=measures.get(k);if(!m)continue;if(c.rule==='rank_sum'&&m.sum>simRankTargetPoints(k,c.value,rankMeta))return true;if(c.rule==='count'&&m.count>c.value)return true}return false}
function simRemainingBounds(pools,searchInfo){
 const bounds=Array(7);bounds[6]=new Map();
 for(let d=5;d>=0;d--){const cur=new Map();for(const [k,v] of bounds[d+1])cur.set(k,{sum:v.sum,count:v.count,present:v.present});
  const slotMax=new Map();for(const r of pools[d]){const inf=searchInfo.get(r.ga);if(!inf)continue;for(const rec of [...inf.direct,...inf.conflicts]){if(!rec.wanted)continue;let x=slotMax.get(rec.key)||{sum:0,count:0,present:false};x.sum=Math.max(x.sum,rec.level);x.count=1;x.present=true;slotMax.set(rec.key,x)}}
  for(const [k,x] of slotMax){let v=cur.get(k)||{sum:0,count:0,present:false};v={sum:v.sum+x.sum,count:v.count+x.count,present:v.present||x.present};cur.set(k,v)}bounds[d]=cur
 }
 return bounds
}
function simCanStillReach(measures,bound,depth){const rankMeta=simRankMetaMap();for(const [k,c] of state.simConditions){const m=measures.get(k)||{count:0,sum:0,present:false},b=bound[depth]?.get(k)||{sum:0,count:0,present:false};if(c.rule==='rank_sum'){const target=simRankTargetPoints(k,c.value,rankMeta);if(m.sum>target||m.sum+b.sum<target)return false}else if(c.rule==='count'){if(m.count>c.value||m.count+b.count<c.value)return false}else if(!m.present&&!b.present)return false}return true}
function simContributionSignature(inf){
 const direct=(inf?.direct||[]).map(x=>`D:${x.key}:${x.level}`).sort();
 const conflicts=(inf?.conflicts||[]).map(x=>`C:${x.cg}:${x.key}:${x.level}:${x.wanted?1:0}`).sort();
 return direct.concat(conflicts).join('|')||'__FILLER__'
}
function simGroupedCandidatePools(vessel,searchInfo){
 const raw=simCandidatePools(vessel,searchInfo);
 return raw.map(pool=>{
  const groups=new Map();
  for(const relic of pool){
   const inf=searchInfo.get(relic.ga)||{direct:[],conflicts:[]};
   const sig=simContributionSignature(inf);
   let g=groups.get(sig);
   if(!g){g={sig,info:inf,members:[]};groups.set(sig,g)}
   g.members.push(relic)
  }
  return [...groups.values()].sort((a,b)=>{
   const ac=a.sig==='__FILLER__'?0:1,bc=b.sig==='__FILLER__'?0:1;
   return bc-ac||b.members.length-a.members.length
  })
 })
}
function simRemainingGroupBounds(groupPools){
 const bounds=Array(7);bounds[6]=new Map();
 for(let d=5;d>=0;d--){
  const cur=new Map();for(const [k,v] of bounds[d+1])cur.set(k,{sum:v.sum,count:v.count,present:v.present});
  const slotMax=new Map();
  for(const g of groupPools[d])for(const rec of [...(g.info.direct||[]),...(g.info.conflicts||[])]){
   if(!rec.wanted)continue;
   const x=slotMax.get(rec.key)||{sum:0,count:0,present:false};
   x.sum=Math.max(x.sum,rec.level);x.count=1;x.present=true;slotMax.set(rec.key,x)
  }
  for(const [k,x] of slotMax){const v=cur.get(k)||{sum:0,count:0,present:false};cur.set(k,{sum:v.sum+x.sum,count:v.count+x.count,present:v.present||x.present})}
  bounds[d]=cur
 }
 return bounds
}
function simApplyGroup(group,measures,seenConflicts){
 const changes=[],newConflicts=[];const inf=group.info||{direct:[],conflicts:[]};
 const addRec=rec=>{let m=measures.get(rec.key);if(!m){m={count:0,sum:0,present:false};measures.set(rec.key,m)}changes.push([rec.key,m.count,m.sum,m.present]);m.count++;m.sum+=rec.level;m.present=true};
 for(const rec of inf.direct||[])addRec(rec);
 for(const rec of inf.conflicts||[]){if(seenConflicts.has(rec.cg))continue;seenConflicts.add(rec.cg);newConflicts.push(rec.cg);if(rec.wanted)addRec(rec)}
 return ()=>{for(let i=changes.length-1;i>=0;i--){const [k,c,sum,p]=changes[i],m=measures.get(k);m.count=c;m.sum=sum;m.present=p;if(!c&&!sum&&!p)measures.delete(k)}for(const cg of newConflicts)seenConflicts.delete(cg)}
}
function simDemeritNamesFromRelics(relics){
 const out=[];
 for(const r of relics||[])for(const id of r.curses||[]){const n=demeritKey(id);if(n)out.push(n)}
 return out
}
function simHasExcludedDemerit(relics){
 const excluded=simDemeritFilterState().keys;
 if(!excluded.size)return false;
 return simDemeritNamesFromRelics(relics).some(n=>excluded.has(n))
}
function simMaterializeGroupPattern(vessel,groups,limit){
 const out=[],chosen=Array(6),used=new Set();
 function rec(depth){
  if(out.length>=limit)return;
  if(depth===6){
   const relics=[...chosen];
   // Pattern search and actual relic expansion must use the identical exact-match rule.
   // This also guards future changes to rank aggregation / conflict handling.
   if(simMatches(relics)&&!simHasExcludedDemerit(relics)&&!simHasExcludedBenefit(relics))out.push({vessel,relics});
   return
  }
  for(const relic of groups[depth].members){
   if(used.has(relic.ga))continue;
   used.add(relic.ga);chosen[depth]=relic;rec(depth+1);used.delete(relic.ga);
   if(out.length>=limit)return
  }
 }
 rec(0);return out
}
