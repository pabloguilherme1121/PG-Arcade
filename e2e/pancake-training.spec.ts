import { expect, test } from '@playwright/test';

for (const width of [320, 390]) test(`pancake training preserves the classic record at ${width}px`, async ({ page }) => {
  await page.setViewportSize({width, height: 844});
  await page.addInitScript(() => localStorage.setItem('pg-arcade-progress-v1', JSON.stringify({records:{panquecas:500}})));
  await page.goto('./#/jogar/panquecas');
  const game=page.locator('[data-final-game="panquecas"]');
  const mode=game.getByRole('combobox', {name:'Modo',exact:true});
  const stack=game.locator('.final-stack li');
  await expect(stack).toHaveText(['3','1','4','2']);
  await mode.selectOption('training');
  await game.getByRole('combobox', {name:'Dificuldade',exact:true}).selectOption('easy');
  await expect(stack).toHaveText(['2','1','3','4']);
  await expect(game).toContainText('Treino sem recorde');
  await game.getByRole('button', {name:'Inverter 2 do topo'}).click();
  await expect(game.getByRole('status')).toContainText('Treino concluído');
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('pg-arcade-progress-v1')!).records.panquecas)).toBe(500);
  await game.getByRole('button', {name:'Reiniciar',exact:true}).click();
  await expect(stack).toHaveText(['2','1','3','4']);
  await game.getByRole('combobox', {name:'Dificuldade',exact:true}).selectOption('hard');
  await expect(stack).toHaveText(['4','2','3','1']);
  await mode.selectOption('classic');
  await expect(stack).toHaveText(['3','1','4','2']);
  for (const n of [2,3,4,2]) await game.getByRole('button', {name:`Inverter ${n} do topo`}).click();
  await expect(game.getByRole('status')).toContainText('Vitória!');
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pg-arcade-progress-v1')!).records.panquecas)).toBe(980);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
