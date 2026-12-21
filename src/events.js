$('#importBtn').onclick=async()=>{
 if(!window.showOpenFilePicker)return $('#fileInput').click();
 let file;
 try{
  const [handle]=await window.showOpenFilePicker({id:'nightreign-save',types:[{description:'Nightreign',accept:{'application/octet-stream':['.sl2','.co2']}}]});
  file=await handle.getFile();
 }catch(e){if(e.name!=='AbortError')$('#fileInput').click();return}
 await importFile(file);
};
 $('#copySavePath').onclick=async()=>{
  const path='%APPDATA%\\Nightreign\\';
  try{await navigator.clipboard.writeText(path);showAlert('保存先をコピーしました。ファイル選択画面のアドレス欄に貼り付けてください。')}
  catch{window.prompt(window.NR_I18N.t('保存先をコピー'),path)}
 };
 $('#resetConditions').onclick=()=>{
  if(state.simConditions.size&&!showConfirm('選択中のキャラクターの検索条件をリセットしますか？'))return;
  replaceHeroConditions([]);
 };
 $('#fileInput').onchange=e=>{const f=e.target.files?.[0];if(f)importFile(f);e.target.value=''};
function updateStickyOffsets(){
  const shell=document.querySelector('.sticky-shell');
  const spacer=$('#stickySpacer');
  if(!shell||!spacer)return;
  document.documentElement.style.setProperty('--header-height',Math.ceil(shell.getBoundingClientRect().height)+'px');
  spacer.style.height=`${Math.ceil(shell.getBoundingClientRect().height)}px`;
}
window.addEventListener('resize',()=>requestAnimationFrame(updateStickyOffsets));
if('ResizeObserver' in window){
  new ResizeObserver(()=>requestAnimationFrame(updateStickyOffsets)).observe(document.querySelector('.sticky-shell'));
}
requestAnimationFrame(updateStickyOffsets);
document.querySelectorAll('[data-app-tab]').forEach(btn=>btn.onclick=()=>{
  document.querySelectorAll('[data-app-tab]').forEach(b=>b.classList.toggle('active',b===btn));
  const tab=btn.dataset.appTab;
  $('#optimizerPanel').classList.toggle('hidden',tab!=='optimizer');
  $('#simulatorPanel').classList.toggle('hidden',tab!=='simulator');
  $('#mysetsPanel').classList.toggle('hidden',tab!=='mysets');
  if(tab==='mysets'){renderMySets();window.scrollTo({top:0,behavior:'instant'});}
  $('#optimizerStickyControls').classList.toggle('hidden',tab!=='optimizer');
  $('#simulatorStickyControls').classList.toggle('hidden',tab!=='simulator');
  if(tab==='simulator')renderSimulator();
  requestAnimationFrame(updateStickyOffsets);
  persistAppState();
});
$('#setHero').innerHTML+=Object.entries(HERO_NAMES).map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('');
$('#setHero').onchange=$('#setQuery').oninput=()=>{renderMySets();$('#mySetList').parentElement.scrollTop=0};
$('#sortBuilds').onchange=sortResults;
$('#prevPresetBtn').onclick=()=>changePreset(state.currentPresetPos-1);
$('#nextPresetBtn').onclick=()=>changePreset(state.currentPresetPos+1);
$('#presetSelect').onchange=e=>changePreset(Number(e.target.value));
function closeIgnoreModal(){
  $('#ignoreModal').classList.add('hidden');
  updateIgnoreButtons();
  renderPresets();
  if(state.selectedSlot>=0)renderCandidatePane(state.selectedSlot);
  renderSimulator();
  requestAnimationFrame(updateStickyOffsets);
  persistAppState();
}
$('#globalIgnoreBtn').onclick=()=>openIgnore('global');
$('#simGlobalIgnoreBtn').onclick=()=>openIgnore('global');
$('#simHeroIgnoreBtn').onclick=()=>{if(state.hero)openIgnore('hero')};
$('#simBenefitPreviewBtn').onclick=()=>{simBenefitDraft=new Map(simBenefitFilterState());renderSimBenefitPreview();$('#simBenefitPreviewDialog').showModal();};
$('#simBenefitPreviewClose').onclick=()=>$('#simBenefitPreviewDialog').close();
$('#simBenefitQuery').oninput=()=>renderSimBenefitPreviewList();
$('#simBenefitPreviewDialog').onclose=()=>{simBenefitDraft=null;};
$('#simBenefitClear').onclick=()=>{simBenefitDraft.clear();renderSimBenefitPreviewList();};
$('#simBenefitApply').onclick=async()=>{if(simActiveSearch!==null||!simBenefitDraft)return;const refresh=state.simAdditionalStats!==null||state.simAdditionalCandidates.length>0;state.simBenefitExclusionsByHero.set(Number(state.hero)||0,{signature:simConditionSignature(),items:new Map(simBenefitDraft)});$('#simBenefitPreviewDialog').close();persistAppState();const pending=runSimulatorSearch(),revision=simSearchRevision;await pending;if(refresh&&revision===simSearchRevision&&!state.simAdditionalCancelRequested&&simActiveSearch===null)await runSimulatorAdditionalSearch();simScrollToOutput('normal');};
$('#simSearchMode').onchange=()=>{state.simSearchMode=$('#simSearchMode').value;persistAppState();};
$('#simBenefitCategory').onchange=()=>renderSimBenefitPreviewList();
$('#simSearchBtn').onclick=()=>{if(simActiveSearch==='normal'){simRequestCancel('normal');return;}if(simActiveSearch)return;runSimulatorSearch();simScrollToOutput('normal');};
$('#simAdditionalSearchBtn').onclick=()=>{if(simActiveSearch==='additional'){simRequestCancel('additional');return;}if(simActiveSearch)return;runSimulatorAdditionalSearch();simScrollToOutput('additional');};

$('#heroIgnoreBtn').onclick=()=>{if(state.hero)openIgnore('hero')};
$('#ignoreModalClose').onclick=closeIgnoreModal;
$('#ignoreModal').onclick=e=>{if(e.target===$('#ignoreModal'))closeIgnoreModal()};
$('#ignoreSearch').oninput=renderIgnoreModal;
document.querySelectorAll('[data-ignore-category]').forEach(b=>b.onclick=()=>{state.ignoreCategory=b.dataset.ignoreCategory;renderIgnoreModal()});
$('#ignoreSelectedOnly').onclick=()=>{state.ignoreSelectedOnly=!state.ignoreSelectedOnly;renderIgnoreModal()};
$('#ignoreClearBtn').onclick=()=>{if(state.ignoreMode==='global')state.globalIgnored.clear();else heroIgnoredSet(state.hero).clear();simIgnoreSettingsChanged();renderIgnoreModal();updateIgnoreButtons();renderPresets();if(state.selectedSlot>=0)renderCandidatePane(state.selectedSlot);renderSimulator();persistAppState()};
