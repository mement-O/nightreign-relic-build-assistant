function heroIgnoredSet(heroId){if(!state.heroIgnored.has(heroId))state.heroIgnored.set(heroId,new Set());return state.heroIgnored.get(heroId)}
function activeIgnoredSet(){return activeIgnoredKeys()}
function updateIgnoreButtons(){
 const globalCount=state.globalIgnored.size;
 const hs=state.hero?heroIgnoredSet(state.hero):new Set();
 const heroCount=hs.size;
 $('#globalIgnoreCount').textContent=`(${globalCount})`;
 $('#heroIgnoreCount').textContent=`(${heroCount})`;
 $('#heroIgnoreBtn').disabled=!state.hero;
 if(state.hero)$('#heroIgnoreBtn').childNodes[0].nodeValue=`${HERO_NAMES[state.hero]}：評価対象外 `;
 // Simulator uses the same state, so its visible controls must be synchronized
 // even while the optimizer tab is the currently opened tab.
 $('#simGlobalIgnoreCount').textContent=`(${globalCount})`;
 $('#simHeroIgnoreCount').textContent=`(${heroCount})`;
 $('#simHeroIgnoreBtn').disabled=!state.hero;
 if(state.hero)$('#simHeroIgnoreBtn').childNodes[0].nodeValue=`${HERO_NAMES[state.hero]}：評価対象外 `;
 else $('#simHeroIgnoreBtn').childNodes[0].nodeValue='キャラクター個別：評価対象外 ';
}

function effectCategory(e){
  // Classification must be language-independent. The category rules are based on
  // the canonical Japanese master labels, not the currently displayed JA/EN text.
  const n=e.jaName||MASTER_DATA_SNAPSHOT.effectNames[e.id]||e.name||'';
  // ゲーム内「遺物効果」分類に合わせた表示用分類。
  // 順序は、より限定的なカテゴリを先に判定する。
  if(/^【[^】]+】/.test(n))return 'character_special';
  if(/デメリット|低下|減少|下が|被ダメージ時.*(?:毒|腐敗|出血|冷気|睡眠|発狂)|回避.*カット率低下|連続.*カット率低下/.test(n)){
    if(/生命力|精神力|持久力|筋力|技量|知力|信仰|神秘|最大HP|最大Ｆ?Ｐ|最大FP|最大スタミナ/.test(n))return 'demerit_status';
    if(/カット率|被ダメージ|防御/.test(n))return 'demerit_defense';
    return 'demerit_action';
  }
  if(/出撃時の武器/.test(n)){
    if(/戦技/.test(n))return 'starting_weapon';
    if(/魔術|祈祷|杖|聖印/.test(n))return 'starting_magic';
    return 'starting_enchant';
  }
  if(/出撃時(?:に)?(?:\s*\[[^\]]+\]|\s*［[^］]+］)?.*(?:持つ|所持)|出撃時.*(?:アイテム|壺|ナイフ|石|ボルト|矢|雫)/.test(n))return 'starting_item';
  if(/マップ|地変|火口|山嶺|腐れ森|ノクラテオ|隠れ都|大空洞|湖沼|地下砦|魔術師塔|封牢|教会|砦|野営地|潜在する力から.*見つけやすく/.test(n))return 'map_environment';
  if(/味方|チーム|周囲の味方|自身を除く周囲/.test(n))return 'team';
  if(/大剣のみ|直剣のみ|特大剣のみ|曲剣のみ|刀のみ|槍のみ|斧のみ|槌のみ|拳のみ|爪のみ|弓のみ|クロスボウのみ|武器種/.test(n))return 'weapon';
  if(/魔術|祈祷|魔法|魔術師|輝石|重力|夜の魔術|カーリア|火の祈祷|雷の祈祷|神狩り|竜餐|狂い火|黄金律|魔術強化|祈祷強化/.test(n))return 'magic';
  if(/スキル|アーツ|アビリティ/.test(n))return 'skill_arts';
  if(/生命力|精神力|持久力|筋力|技量|知力|信仰|神秘|最大HP|最大ＨＰ|最大ＦＰ|最大FP|最大スタミナ|ルーン獲得量/.test(n))return 'status';
  if(/免疫|頑健|正気|抗死|毒耐性|腐敗耐性|出血耐性|冷気耐性|睡眠耐性|発狂耐性|状態異常耐性/.test(n))return 'resist';
  if(/カット率|ガード時.*軽減|被ダメージ.*軽減|防御力|強靭度/.test(n))return 'defense';
  if(/HP回復|ＨＰ回復|FP回復|ＦＰ回復|スタミナ回復|聖杯瓶.*回復|回復量|回復効果|徐々に.*回復/.test(n))return 'heal';
  if(/物理攻撃|魔力攻撃|炎攻撃|雷攻撃|聖攻撃|攻撃力|攻撃を強化|攻撃強化|与えるダメージ|致命の一撃|状態の敵に対する攻撃|連続攻撃|タメ攻撃|ジャンプ攻撃|ガードカウンター|背後.*攻撃/.test(n))return 'attack';
  return 'action';
}
function categoryMatches(selected, actual){
  if(selected==='all')return true;
  if(selected==='starting_bonus')return ['starting_weapon','starting_enchant','starting_magic'].includes(actual);
  return selected===actual;
}
const CHARACTER_DISPLAY_ORDER=['追跡者','守護者','鉄の目','レディ','無頼漢','復讐者','隠者','執行者','学者','葬儀屋'];
function characterNameFromEffectName(name){const m=String(name||'').match(/^【([^】]+)】/);return m?m[1]:'その他'}
function canonicalCharacterName(o){return characterNameFromEffectName(o?.jaName||MASTER_DATA_SNAPSHOT.effectNames[o?.id]||o?.name||o?.label)}
function characterDisplayName(ja){return ja}
function characterSortIndex(name){const i=CHARACTER_DISPLAY_ORDER.indexOf(name);return i>=0?i:CHARACTER_DISPLAY_ORDER.length}
function sortCharacterEffects(a,b){
  const ca=canonicalCharacterName(a), cb=canonicalCharacterName(b);
  const ia=characterSortIndex(ca), ib=characterSortIndex(cb);
  if(ia!==ib)return ia-ib;
  if(ca!==cb)return ca.localeCompare(cb,'ja');
  return (a.id||0)-(b.id||0);
}
function renderCharacterGroupedOptions(opts,{ignore=false}={}){
  let html='', last=null;
  for(const o of opts){
    const ch=canonicalCharacterName(o);
    if(ch!==last){html+=`<div class="character-effect-group">${esc(characterDisplayName(ch))}</div>`;last=ch;}
    if(ignore){html+=`<label class="effect-option"><input type="checkbox" data-ignore-key="${esc(o.key)}" ${state.ignoreKeys.has(o.key)?'checked':''}><span>${esc(o.label)}</span></label>`;}
    else {html+=`<label class="effect-option ${o.curse?'curse-option':''}"><input type="checkbox" data-effect-id="${o.id}" ${state.filterIds.has(o.id)?'checked':''}><span>${esc(o.name)}${o.name.startsWith('Effect ')?` <span class="rid">${o.id}</span>`:''}</span></label>`;}
  }
  return html;
}
function ignoreOptionsInSave(){
  const map=new Map();

  for(const r of state.relics.values())for(const id of r.effects||[]){
    const e=effectInfo(id);

    // Stable effect-family ID, independent of the display language.
    const rankedKey=e.group;
    const baseLabel=ignoreBaseLabel(e.name);
    const key=effectIgnoreKey(e);

    const label=rankedKey?`${baseLabel}（全ランク）`:baseLabel;
    const category=effectCategory(e);

    const prev=map.get(key);
    if(!prev || e.id<prev.id){
      map.set(key,{
        key,
        label,
        category,
        id:e.id,
        name:e.name,
        jaName:e.jaName
      });
    }
  }

  return [...map.values()].sort((a,b)=>a.id-b.id);
}
function effectsInSave(){return ignoreOptionsInSave()}
function renderIgnoreModal(){
  const globalMode=state.ignoreMode==='global',local=globalMode?state.globalIgnored:heroIgnoredSet(state.hero);
  $('#ignoreModalTitle').textContent=globalMode?'全キャラクター共通：評価対象外とする効果':`${HERO_NAMES[state.hero]}：追加で評価対象外とする効果`;
  $('#ignoreModalNote').textContent=globalMode?'ランク付き効果は同一EffectGroupをまとめて評価対象外にします。':'全キャラクター共通で選択済みの効果は変更できません。ランク付き効果は同一EffectGroupをまとめて扱います。';
  $('#ignoreClearBtn').textContent=globalMode?'共通選択をすべて解除':'このキャラクターの追加選択を解除';
  document.querySelectorAll('[data-ignore-category]').forEach(b=>b.classList.toggle('active',b.dataset.ignoreCategory===state.ignoreCategory));
  $('#ignoreSelectedOnly').classList.toggle('active',state.ignoreSelectedOnly);

  const q=$('#ignoreSearch').value.trim().toLowerCase();
  let opts=ignoreOptionsInSave().filter(o=>{
    const inherited=!globalMode&&state.globalIgnored.has(o.key);
    const checked=inherited||local.has(o.key);
    return (state.ignoreSelectedOnly?checked:categoryMatches(state.ignoreCategory,o.category))
      &&(!q||(window.NR_I18N?.matches(o.label,q)??o.label.toLowerCase().includes(q))||String(o.id).includes(q));
  });

  if(!state.ignoreSelectedOnly&&state.ignoreCategory==='character_special')opts=opts.sort(sortCharacterEffects);

  const optionHtml=o=>{
    const inherited=!globalMode&&state.globalIgnored.has(o.key);
    const checked=inherited||local.has(o.key);
    return `<label class="effect-option ${inherited?'disabled':''}"><input type="checkbox" data-ignore-key="${esc(o.key)}" ${checked?'checked':''} ${inherited?'disabled':''}><span>${esc(o.label)}${inherited?' <span class="muted">（共通設定）</span>':''}</span></label>`;
  };

  if(!opts.length){
    $('#ignoreEffectList').innerHTML='<div class="empty">該当する効果がありません。</div>';
  }else if(!state.ignoreSelectedOnly&&state.ignoreCategory==='character_special'){
    let html='',last=null;
    for(const o of opts){
      const ch=canonicalCharacterName(o);
      if(ch!==last){html+=`<div class="character-effect-group">${esc(characterDisplayName(ch))}</div>`;last=ch;}
      html+=optionHtml(o);
    }
    $('#ignoreEffectList').innerHTML=html;
  }else{
    $('#ignoreEffectList').innerHTML=opts.map(optionHtml).join('');
  }

  document.querySelectorAll('[data-ignore-key]').forEach(c=>c.onchange=()=>{
    const key=c.dataset.ignoreKey;
    if(c.checked)local.add(key);else local.delete(key);
    simIgnoreSettingsChanged();
    updateIgnoreButtons();
    renderIgnoreModal();
  });
  if($('#simGlobalIgnoreCount'))$('#simGlobalIgnoreCount').textContent=`(${state.globalIgnored.size})`;
  if($('#simHeroIgnoreCount'))$('#simHeroIgnoreCount').textContent=`(${state.hero?heroIgnoredSet(state.hero).size:0})`;
  if($('#simHeroIgnoreBtn'))$('#simHeroIgnoreBtn').disabled=!state.hero;
}
function openIgnore(mode){
  if(!state.relics.size)return;
  state.ignoreMode=mode;state.ignoreCategory='all';state.ignoreSelectedOnly=false;$('#ignoreSearch').value='';
  renderIgnoreModal();$('#ignoreModal').classList.remove('hidden');
}
