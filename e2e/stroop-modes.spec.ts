import { expect, test } from '@playwright/test';

test('Cor em Conflito offers distinct palettes and unlimited practice without records', async ({ page }) => {
  // Ten or more real rounds take 21-25 s in WebKit CI, too close to the default 30 s.
  test.setTimeout(60_000);
  await page.addInitScript(() => localStorage.setItem('pg-arcade-progress-v1', JSON.stringify({ recordsV2: { 'stroop|free|2': 1234 } })));
  await page.goto('./#/jogar/stroop');
  const arena = page.locator('[data-arcade-arena][data-game-id="stroop"]');
  const difficulty = arena.getByLabel('Dificuldade', { exact: true });
  const mode = arena.getByLabel('Modo de Cor em Conflito');
  const options = arena.locator('.quiz-choices button');
  for (const [level, count, description] of [['0', 3, 'Três cores'], ['1', 4, 'Quatro cores'], ['2', 5, 'Cinco cores']] as const) {
    await difficulty.selectOption(level);
    await expect(difficulty).toHaveAccessibleDescription(new RegExp(description));
    await expect(options).toHaveCount(count);
  }
  await mode.selectOption('practice');
  await expect(mode).toHaveAccessibleDescription(/não gera recorde/);
  for (let round = 0; round < 11; round++) {
    const label = await arena.locator('h2.stroop').getAttribute('aria-label');
    const color = label?.split('tinta ')[1];
    expect(color).toBeTruthy();
    await arena.getByRole('button', { name: color!, exact: true }).click();
    await expect(arena.getByRole('status')).toContainText('Resposta certa');
    await arena.getByRole('button', { name: 'Próxima rodada' }).click();
  }
  await expect(arena.locator('.new-hud')).toContainText('12');
  await expect(arena.getByRole('heading', { name: 'Sessão concluída' })).toHaveCount(0);
  await arena.getByRole('button', { name: 'Pausar', exact: true }).click();
  await expect(arena).toContainText('Partida pausada');
  await arena.getByRole('button', { name: 'Continuar', exact: true }).first().click();
  await expect(arena.locator('.new-hud')).toContainText('12');
  await arena.getByRole('button', { name: 'Reiniciar', exact: true }).click();
  await expect(arena.locator('.new-hud')).toContainText('Rodada 1');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('pg-arcade-progress-v1')!).recordsV2)).toEqual({ 'stroop|free|2': 1234 });
});

test('Cor em Conflito precision saves the new palette without replacing the earlier record', async ({ page }) => {
  // Ten or more real rounds take 21-25 s in WebKit CI, too close to the default 30 s.
  test.setTimeout(60_000);
  await page.addInitScript(() => localStorage.setItem('pg-arcade-progress-v1', JSON.stringify({ recordsV2: { 'stroop|free|2': 1234 } })));
  await page.goto('./#/jogar/stroop');
  const arena = page.locator('[data-arcade-arena][data-game-id="stroop"]');
  await arena.getByLabel('Dificuldade', { exact: true }).selectOption('2');
  for (let round = 0; round < 10; round++) {
    const color = (await arena.locator('h2.stroop').getAttribute('aria-label'))?.split('tinta ')[1];
    expect(color).toBeTruthy();
    await arena.getByRole('button', { name: color!, exact: true }).click();
    if (round < 9) await arena.getByRole('button', { name: 'Próxima rodada' }).click();
  }
  await expect(arena.getByRole('heading', { name: 'Sessão concluída' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('pg-arcade-progress-v1')!).recordsV2['stroop|free|palette2-2'])).toBeGreaterThan(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('pg-arcade-progress-v1')!).recordsV2['stroop|free|2'])).toBe(1234);
});
