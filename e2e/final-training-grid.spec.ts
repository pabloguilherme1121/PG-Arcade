import { expect, test } from '@playwright/test';

for(const id of ['mochila','lanternas','constelacao','hitori','mosaico','trilha-soma','kakurasu','termometros','aquarios'])for(const width of [320,390])test(`${id} training levels are playable and leave records intact at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:844});
 await page.addInitScript(game=>localStorage.setItem('pg-arcade-progress-v1',JSON.stringify({records:{[game]:500}})),id);
 await page.goto(`./#/jogar/${id}`);
 const game=page.locator(`[data-final-game="${id}"]`),mode=game.getByRole('combobox',{name:'Modo',exact:true});
 await mode.selectOption('training');
 const level=game.getByRole('combobox',{name:'Dificuldade',exact:true});
 for(const [index,difficulty] of ['easy','normal','hard'].entries()){
  await level.selectOption(difficulty);
  if(id==='mochila'){
   const capacity=[5,8,10][index],target=[9,14,18][index];
   await expect(game.locator('.final-instructions')).toContainText(`no máximo ${capacity}`);
   await expect(game.locator('.final-instructions')).toContainText(`valor ótimo de ${target}`);
   for(const item of [[4],[2,4],[3,5]][index])await game.getByRole('button',{name:new RegExp(`^Item ${item}:`)}).click();
  }else{
   const solutions:Record<string,number[]>={lanternas:[0,6,9,15],constelacao:[1,7,8,14],hitori:[0,6,9,15],mosaico:[0,2,3,5,8,9,11,14],'trilha-soma':[0,1,5,6,10,11,15],kakurasu:[0,2,5,6,8,11,13,15],termometros:[3,5,7,9,10,11,12,13,14,15],aquarios:[2,3,4,5,6,7,14,15]};
   const solution=solutions[id];
   await expect(game.locator('.final-grid button[aria-pressed="true"]')).toHaveCount((id==='aquarios'?[4,2,0]:[2,1,0])[index]);
   for(const cell of solution)if(await game.locator(`[data-cell="${cell}"]`).getAttribute('aria-pressed')==='false')await game.locator(`[data-cell="${cell}"]`).click();
  }
  await expect(game.getByRole('status')).toContainText('Treino concluído');
  expect(await page.evaluate(game=>JSON.parse(localStorage.getItem('pg-arcade-progress-v1')!).records[game],id)).toBe(500);
 }
 await mode.selectOption('classic');
 await expect(game.getByRole('status')).toContainText('Recorde: 500');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
