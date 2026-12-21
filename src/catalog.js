function simBaseLabel(name){return ignoreBaseLabel(name).replace(/\s*[（(](?:通常|深層)[）)]\s*$/,'').trim()}
function simRuleMasterForEffect(id,relic){
 const meta=relicMeta(relic.relicId);if(!meta.known)return null;
 const deep=meta.deep;
 const candidates=EFFECT_RULES_BY_ID.get(Number(id))||[];
 return candidates.find(r=>deep?r.deepAvailable:r.normalAvailable)||null
}
function simRuleName(rule){return rule?.displayNameJa||rule?.displayName||''}
function simRuleMode(rule){
 if(!rule)return 'boolean';
 if(rule.uiMode==='RANK_SUM')return 'rank_sum';
 if(rule.uiMode==='COUNT')return 'count';
 if(rule.uiMode==='UNIQUE_LEVEL')return 'unique_level';
 return 'boolean'
}
function simConflictGroupFromRule(rule){
 const g=rule?.conflictGroup||null;
 return g?String(g).toLowerCase():null
}
function simEffectKeyFor(id,relic){
 const rule=simRuleMasterForEffect(id,relic);
 if(!rule)return `unmapped:${id}`;
 const e=effectInfo(id);
 if(rule.uiMode==='UNIQUE_LEVEL')return `${rule.masterKey}:level:${e.level??0}`;
 return rule.masterKey
}
function simCatalog(){
 const ignored=activeIgnoredKeys(), map=new Map();
 for(const r of state.relics.values()){
  const meta=relicMeta(r.relicId);
  for(const id of r.effects||[]){
   const e=effectInfo(id),rule=simRuleMasterForEffect(id,r);
   if(!rule)continue;
   const cat=rule.category||effectCategory(e);
   if(cat.startsWith('demerit_')||rule.ruleType==='DEMERIT'||isEffectIgnored(id,ignored))continue;
   if(cat==='character_special'&&rule.character&&rule.character!==(HERO_NAMES[state.hero]||''))continue;
   const key=simEffectKeyFor(id,r), base=simRuleName(rule);
   let item=map.get(key);
   if(!item){item={key,base,cat,ids:new Set(),levels:new Set(),normalLevels:new Set(),deepLevels:new Set(),normalCount:0,deepCount:0,group:rule.effectGroup,display:base,master:rule};map.set(key,item)}
   item.ids.add(id);item.levels.add(e.level??0);
   if(meta.deep){item.deepLevels.add(e.level??0);item.deepCount++}else{item.normalLevels.add(e.level??0);item.normalCount++}
  }
 }
 for(const item of map.values()){
  const rule=item.master;
  item.rule=simRuleMode(rule);
  if((rule.normalAvailable&&!rule.deepAvailable)||(rule.deepAvailable&&!rule.normalAvailable)){
   item.display+=rule.deepAvailable?'（深層）':'';
  }
  if(item.rule==='rank_sum'){
   item.rankZeroBased=!!rule.zeroBasedRank;
   const nmax=rule.normalAvailable?(rule.normalRankMax??(item.rankZeroBased?0:null)):null;
   const dmax=rule.deepAvailable?(rule.deepRankMax??(item.rankZeroBased?0:null)):null;
   const nSlots=rule.normalAvailable?3:0,dSlots=rule.deepAvailable?3:0;
   const nPoints=nmax==null?0:(nmax+(item.rankZeroBased?1:0))*nSlots;
   const dPoints=dmax==null?0:(dmax+(item.rankZeroBased?1:0))*dSlots;
   const mins=[rule.normalRankMin,rule.deepRankMin].filter(v=>v!=null);
   item.min=item.rankZeroBased?0:(mins.length?Math.min(...mins):0);
   item.max=nPoints+dPoints-(item.rankZeroBased?1:0);
   if(item.max<item.min)item.max=item.min;
  }else if(item.rule==='count'){
   item.min=1;
   item.max=(rule.normalAvailable?3:0)+(rule.deepAvailable?3:0);
  }
  // The official maximum limits selectable targets, not actual measured copies.
  if((item.rule==='count'||item.rule==='rank_sum')&&Number.isFinite(rule.theoreticalMax)&&rule.theoreticalMax>=item.min){
   item.max=Math.min(item.max,Math.floor(rule.theoreticalMax));
  }
 }
 return [...map.values()].sort((a,b)=>(a.master.displayOrder??999999)-(b.master.displayOrder??999999)||a.display.localeCompare(b.display,'ja'));
}
