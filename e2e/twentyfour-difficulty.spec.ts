import { expect, test } from '@playwright/test';

test('Desafio 24 explains each difficulty and accepts a solution', async ({ page }) => {
  await page.goto('./#/jogar/twentyfour');
  const arena = page.locator('[data-arcade-arena][data-game-id="twentyfour"]');
  const difficulty = arena.getByLabel('Dificuldade', { exact: true });
  const input = arena.getByLabel('Expressão usando + - * / e parênteses', { exact: true });
  for (const scenario of [
    { value: '0', description: 'soma, subtração e multiplicação', solution: '(1+3)*(9-3)' },
    { value: '1', description: 'divisão ou frações', solution: '8/(3-8/3)' },
    { value: '2', description: 'frações intermediárias', solution: '7*(3+3/7)' },
  ]) {
    await difficulty.selectOption(scenario.value);
    await expect(difficulty).toHaveAccessibleDescription(new RegExp(scenario.description));
    await input.fill(scenario.solution);
    await arena.getByRole('button', { name: 'Confirmar resposta' }).click();
    await expect(arena.getByRole('status')).toContainText('Resposta certa');
    await expect(arena.getByRole('button', { name: 'Próxima rodada' })).toBeVisible();
  }
});
