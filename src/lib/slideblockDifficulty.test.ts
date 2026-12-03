import { expect, it } from 'vitest';
import { boardClick, newBoard, slideVehicle, type BoardState } from './boardExpansion';
import { addScopedRecord, normalizeScopedRecords } from './scopedRecords';
import { scopedRecordLabel } from './scopedRecordLabels';

// Search legal moves, rather than assuming that a more crowded board is solvable.
function shortestSolution(initial: BoardState): number | undefined {
  const queue = [initial];
  const seen = new Set([initial.aux.filter((_, i) => i % 3 === 0).join(',')]);
  for (let i = 0; i < queue.length; i++) {
    const state = queue[i];
    for (let vehicle = 0; vehicle < state.aux.length / 3; vehicle++) {
      const selected = boardClick(state, state.aux[vehicle * 3]);
      const stride = state.aux[vehicle * 3 + 2] ? 6 : 1;
      for (const delta of [-stride, stride]) {
        const next = slideVehicle(selected, delta);
        if (next.moves === state.moves) continue;
        if (next.status === 'won') return next.moves;
        const key = next.aux.filter((_, index) => index % 3 === 0).join(',');
        if (!seen.has(key)) { seen.add(key); queue.push(next); }
      }
    }
  }
  return undefined;
}

it('offers distinct solvable traffic puzzles with increasingly long shortest solutions', () => {
  const levels = [0, 1, 2].map(level => newBoard('slideblock', level));
  const lengths = levels.map(shortestSolution);
  expect(lengths.every(Number.isFinite)).toBe(true);
  expect(lengths[0]!).toBeLessThan(lengths[1]!);
  expect(lengths[1]!).toBeLessThan(lengths[2]!);
  expect(newBoard('slideblock', 99).cells).toEqual(levels[1].cells);
});

it('keeps previous records while separating the redesigned layouts through backup normalization', () => {
  const old = { 'slideblock|free|0': 1500, 'slideblock|free|1': 1200, 'slideblock|free|2': 1800 };
  const updated = addScopedRecord(old, 'slideblock|free|traffic2-0', 1100);
  const restored = normalizeScopedRecords(JSON.parse(JSON.stringify(updated)));
  expect(restored).toEqual({ ...old, 'slideblock|free|traffic2-0': 1100 });
  expect(scopedRecordLabel('slideblock|free|0')).toContain('Percurso anterior');
  expect(scopedRecordLabel('slideblock|free|traffic2-0')).toContain('Novo percurso');
});
