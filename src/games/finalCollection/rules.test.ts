import { describe,it,expect } from 'vitest';
import { finalGames, type FinalId } from '../../lib/finalCatalog';
import { games } from '../../lib/catalog';
import { gameHelp } from '../../lib/gameHelp';
import { gameCapabilities } from '../../lib/gameCapabilities';
import { initial, act, won, solutions, undo, weights, values, score, knapsackChallenge, type State, type TrainingLevel } from './rules';
export function solve(id:FinalId):number[]{
 const queue:{state:State;path:number[]}[]=[{state:initial(id),path:[]}],seen=new Set<string>();
 for(let n=0;n<queue.length&&n<10000;n++){
  const {state,path}=queue[n];if(won(id,state.cells))return path;
  for(let i=0;i<(id==='baldes'?6:id==='sapos'?5:5);i++){
   const next=act(id,state,i),key=next.cells.join(',');
   if(!seen.has(key)){seen.add(key);queue.push({state:{...next,history:[]},path:[...path,i]})}
  }
 }throw Error(`No reachable victory: ${id}`);
}
describe('18 complete games and truthful catalog capabilities',()=>{
 it('registers 150 unique titles with instructions and no unsupported clock',()=>{
  expect(games).toHaveLength(150);expect(new Set(games.map(g=>g.id)).size).toBe(150);
  for(const g of finalGames){expect(gameHelp[g.id].length).toBeGreaterThan(100);expect(gameCapabilities(g.id)).toMatchObject({solo:true,timedSessions:false,swipe:false,bot:false,localPlayers:1})}
 });
 for(const {id} of finalGames){
  it(`${id}: starts unfinished, accepts a valid solution, and rejects a damaged solution`,()=>{
   expect(won(id,initial(id).cells)).toBe(false);
   expect(won(id,solutions[id]!)).toBe(true);
   const broken=[...solutions[id]!];broken.fill(0);expect(won(id,broken)).toBe(false);
  });
 }
 for(const id of ['baldes','sapos','panquecas'] as const)it(`${id}: victory is reachable exclusively through legal moves and can be undone`,()=>{
  let state=initial(id);for(const action of solve(id))state=act(id,state,action);
  expect(won(id,state.cells)).toBe(true);expect(won(id,undo(state).cells)).toBe(false);
  expect(act(id,state,0)).toBe(state);expect(score(state)).toBeGreaterThan(0);
 });
 it('rejects illegal frog moves and empty bucket operations without spending a move',()=>{
  expect(act('sapos',initial('sapos'),0)).toEqual(initial('sapos'));
  expect(act('baldes',initial('baldes'),4)).toEqual(initial('baldes'));
 });
 it('the expedition goal is optimal under the actual capacity, not just a label',()=>{
  const possible=Array.from({length:32},(_,mask)=>weights.map((_,i)=>mask>>i&1));
  const best=Math.max(...possible.filter(c=>c.reduce((s,v,i)=>s+v*weights[i],0)<=10).map(c=>c.reduce((s,v,i)=>s+v*values[i],0)));
  expect(best).toBe(18);
 });
 it('invalid domino overlap and touching stars do not win',()=>{
  expect(won('dominosa',Array(24).fill(1))).toBe(false);
  expect(won('constelacao',Array.from({length:16},(_,i)=>Number(i%5===0)))).toBe(false);
 });
 it('pancake training levels are solvable and require progressively more flips',()=>{
  const levels:TrainingLevel[]=['easy','normal','hard'];
  const shortest=levels.map(level=>{
   const queue=[{state:initial('panquecas',level),steps:0}],seen=new Set<string>();
   for(const {state,steps} of queue){
    if(won('panquecas',state.cells))return steps;
    for(const flip of [2,3,4]){const next=act('panquecas',state,flip),key=next.cells.join(',');if(!seen.has(key)){seen.add(key);queue.push({state:next,steps:steps+1})}}
   }
   throw Error(`Unsolvable pancake level: ${level}`);
  });
  expect(shortest).toEqual([1,3,4]);
  expect(initial('panquecas').cells).toEqual([3,1,4,2]);
 });
 it('frog training levels are reachable and require progressively more legal moves',()=>{
  const levels:TrainingLevel[]=['easy','normal','hard'];
  const shortest=levels.map(level=>{
   const queue=[{state:initial('sapos',level),steps:0}],seen=new Set<string>();
   for(const {state,steps} of queue){
    if(won('sapos',state.cells))return steps;
    for(let cell=0;cell<5;cell++){const next=act('sapos',state,cell),key=next.cells.join(',');if(!seen.has(key)){seen.add(key);queue.push({state:next,steps:steps+1})}}
   }
   throw Error(`Unsolvable frog level: ${level}`);
  });
  expect(shortest).toEqual([2,4,8]);
  expect(initial('sapos').cells).toEqual([1,1,0,-1,-1]);
 });
 it('bucket training has distinct solvable targets and retains the classic four-litre goal',()=>{
  const levels:TrainingLevel[]=['easy','normal','hard'];
  const shortest=levels.map(level=>{
   const queue=[{state:initial('baldes'),steps:0}],seen=new Set<string>();
   for(const {state,steps} of queue){
    if(won('baldes',state.cells,level))return steps;
    for(let action=0;action<6;action++){const next=act('baldes',state,action,1,level),key=next.cells.join(',');if(!seen.has(key)){seen.add(key);queue.push({state:next,steps:steps+1})}}
   }
   throw Error(`Unsolvable bucket level: ${level}`);
  });
  expect(shortest).toEqual([1,2,6]);
  expect(won('baldes',[0,4])).toBe(true);
  expect(won('baldes',[0,4],'hard')).toBe(false);
  expect(act('baldes',{cells:[0,4],moves:0,history:[]},3,1,'hard').cells).toEqual([0,0]);
 });
 it('knapsack training targets are actually optimal at every capacity',()=>{
  const levels:TrainingLevel[]=['easy','normal','hard'];
  const options=Array.from({length:32},(_,mask)=>weights.map((_,i)=>mask>>i&1));
  for(const level of levels){
   const {capacity,target}=knapsackChallenge(level);
   const feasible=options.filter(c=>c.reduce((sum,v,i)=>sum+v*weights[i],0)<=capacity);
   expect(Math.max(...feasible.map(c=>c.reduce((sum,v,i)=>sum+v*values[i],0)))).toBe(target);
   expect(feasible.some(c=>won('mochila',c,level))).toBe(true);
   expect(won('mochila',initial('mochila',level).cells,level)).toBe(false);
  }
 });
 for(const id of ['lanternas','constelacao'] as const)it(`${id} starts unfinished with removable pieces and admits distinct solutions`,()=>{
  const levels:TrainingLevel[]=['easy','normal','hard'];
  const counts=levels.map(level=>{
   let state=initial(id,level);
   expect(won(id,state.cells,level)).toBe(false);
   const prefilled=state.cells.flatMap((v,i)=>v?[i]:[]);
   if(prefilled.length){const removed=act(id,state,prefilled[0],1,level);expect(removed.cells[prefilled[0]]).toBe(0);state=removed;}
   for(const [index,value] of solutions[id]!.entries())if(value&&!state.cells[index])state=act(id,state,index,1,level);
   expect(won(id,state.cells,level)).toBe(true);
   return prefilled.length;
  });
  expect(counts).toEqual([2,1,0]);
  // A distinct placement is valid as well, so training doesn't force the preset solution.
  const alternative = id==='lanternas' ? [3,5,10,12] : [2,4,11,13];
  expect(won(id,Array.from({length:16},(_,i)=>Number(alternative.includes(i))))).toBe(true);
 });
 for(const [id,expected] of [['hitori',[2,3,4]],['mosaico',[6,7,8]],['trilha-soma',[5,6,7]],['kakurasu',[6,7,8]],['termometros',[8,9,10]],['aquarios',[4,6,8]]] as const)it(`${id} training levels are unfinished and require increasing moves`,()=>{
  const levels:TrainingLevel[]=['easy','normal','hard'];
  const starts=levels.map(level=>initial(id,level));
  for(const start of starts){
   expect(won(id,start.cells)).toBe(false);
   const first=start.cells.indexOf(1);
   if(first>=0)expect(act(id,start,first).cells[first]).toBe(0);
  }
  const minima=[Infinity,Infinity,Infinity];
  // Exhaust every binary grid to check shortest completion, not just one known solution.
  for(let mask=0;mask<65536;mask++){
   const cells=Array.from({length:16},(_,i)=>(mask>>i)&1);
   if(!won(id,cells))continue;
   starts.forEach((start,i)=>{minima[i]=Math.min(minima[i],cells.reduce((sum,value,j)=>sum+Number(value!==start.cells[j]),0));});
  }
  expect(minima).toEqual(expected);
 },20000);
 for(const level of ['easy','normal','hard'] as TrainingLevel[])it(`filling training starts from the bottom at ${level}`,()=>{
  const thermometers=initial('termometros',level).cells;
  expect(thermometers.every((v,i)=>!v||i>=12||!!thermometers[i+4])).toBe(true);
  const aquariums=initial('aquarios',level).cells;
  for(const i of [0,2,8,10]){
   expect(aquariums[i]).toBe(aquariums[i+1]);
   expect(aquariums[i+4]).toBe(aquariums[i+5]);
   expect(aquariums[i]).toBeLessThanOrEqual(aquariums[i+4]);
  }
 });
});
