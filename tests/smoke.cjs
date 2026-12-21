const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),a=fs.readFileSync(require('node:path').join(__dirname,'../assets/app.js'),'utf8');
const ctx={assert,console};vm.runInNewContext(a.slice(a.indexOf('function backupSettings'),a.indexOf("$('#openSettings')"))+
a.slice(a.indexOf('function mySetRelicIdentity'),a.indexOf('function mySetSaved'))+
a.slice(a.indexOf('function resetWorkingSlot'),a.indexOf('function bindRelicClicks'))+
a.slice(a.indexOf('function usedInOtherSlot'),a.indexOf('function relationCandidateClasses'))+
a.slice(a.indexOf('function sortResults'),a.indexOf('function renderSimResults'))+`
const state={simConditionsByHero:new Map([[2,new Map([['a',{key:'a',label:'a',rule:'rank_sum',value:0}]])]]),simSearchMode:'all',globalIgnored:new Set(['ignore:2']),heroIgnored:new Map(),simResults:[]};
const relics=Array.from({length:6},(_,ga)=>({ga,relicId:123,curses:[],effects:[1]})),result={vessel:{name:'v',slots:Array(6).fill('red')},relics};
const mySets=[{id:'abc',result,hero:2,name:'test',profile:{player:'p',slot:1}}];
let d=JSON.parse(JSON.stringify(backupSettings()));assert.equal(decodeBackup(d).simConditionsByHero.get(2).get('a').value,0);assert.equal(d.sets[0].key,mySetKey(result,2,mySets[0].profile));assert.throws(()=>decodeBackup({}));
const w={original:[1,2],current:[3,1]};function workingState(){return w}let warning=false;function showAlert(){warning=true}resetWorkingSlot({},0);assert(warning);assert.equal(w.current[0],3);
const sort={value:'copies'};function $(){return sort}function renderSimResults(){}state.simResults=[{relics:[{curses:[2,3]}]},result];sortResults();assert.equal(state.simResults[0],result);sort.value='';sortResults();assert.equal(state.simResults[1],result);console.log('PASS backup roundtrip, invalid backup, duplicate guard, sorting')
`,ctx);
