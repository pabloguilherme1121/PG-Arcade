import { expect, test } from '@playwright/test';

for (const width of [320,390]) test(`frog training plays without overwriting the classic record at ${width}px`, async ({page})=>{
  await page.setViewportSize({width,height:844});
  await page.addInitScript(()=>localStorage.setItem('pg-arcade-progress-v1',JSON.stringify({records:{sapos:500}})));
  await page.goto('./#/jogar/sapos');
  const game=page.locator('[data-final-game="sapos"]');
  const mode=game.getByRole('combobox',{name:'Modo',exact:true});
  const frogs=game.locator('.final-frogs button');
  await mode.selectOption('training');
  await game.getByRole('combobox',{name:'Dificuldade',exact:true}).selectOption('easy');
  await expect(frogs).toHaveText(['←','·','→','←','→']);
  await frogs.nth(3).click();await frogs.nth(2).click();
  await expect(game.getByRole('status')).toContainText('Treino concluído');
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('pg-arcade-progress-v1')!).records.sapos)).toBe(500);
  await game.getByRole('button',{name:'Reiniciar',exact:true}).click();
  await expect(frogs).toHaveText(['←','·','→','←','→']);
  await game.getByRole('combobox',{name:'Dificuldade',exact:true}).selectOption('normal');
  await expect(frogs).toHaveText(['→','←','·','←','→']);
  await mode.selectOption('classic');
  await expect(frogs).toHaveText(['→','→','·','←','←']);
  for(const i of [1,3,4,2,0,1,3,2])await frogs.nth(i).click();
  await expect(game.getByRole('status')).toContainText('Vitória!');
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pg-arcade-progress-v1')!).records.sapos)).toBe(960);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
