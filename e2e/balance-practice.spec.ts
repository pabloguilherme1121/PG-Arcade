import { expect, test } from '@playwright/test';

test('treino das balanças permite experimentar sem limites nem recorde', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pg-arcade-progress-v1', JSON.stringify({ records: { balancas: 1400 } })));
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('./#/jogar/balancas');
  const game = page.locator('[data-balance-riddle]');
  const mode = game.getByLabel('Modo de Enigma das Balanças');
  await mode.selectOption('practice');
  await expect(mode).toHaveAccessibleDescription(/ilimitadas, sem pontuação ou recorde/);
  const a = game.locator('[data-balance-coin="0"]');
  const b = game.locator('[data-balance-coin="1"]');
  for (let i = 0; i < 4; i++) {
    await a.click(); await b.click(); await b.click();
    await game.getByRole('button', { name: 'Pesar moedas' }).click();
  }
  await expect(game.locator('.balance-history li')).toHaveCount(4);
  await game.getByLabel('Escolher moeda suspeita').selectOption('0');
  for (let i = 0; i < 3; i++) await game.getByRole('button', { name: 'Acusar moeda' }).click();
  await expect(game.locator('.balance-stats')).toContainText('3/∞');
  await expect(game.getByRole('button', { name: 'Acusar moeda' })).toBeEnabled();
  await game.getByLabel('Escolher moeda suspeita').selectOption('2');
  await game.getByLabel('Natureza da moeda falsa').selectOption('light');
  await game.getByRole('button', { name: 'Acusar moeda' }).click();
  await expect(game.locator('.balance-result')).toContainText('Moeda falsa descoberta!');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('pg-arcade-progress-v1')!).records.balancas)).toBe(1400);
  await game.getByRole('button', { name: 'Reiniciar', exact: true }).click();
  await expect(mode).toHaveValue('practice');
  await expect(game.locator('.balance-history li')).toHaveCount(0);
  await mode.selectOption('challenge');
  await expect(game.locator('.balance-stats')).toContainText('0/3');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
});
