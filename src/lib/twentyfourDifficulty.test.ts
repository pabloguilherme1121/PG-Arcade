import { describe, expect, it } from 'vitest';
import { evaluate24, question } from './quizExpansion';

const solutions: Record<string, string> = {
  '1,1,5,8': '8*(5-1-1)',
  '1,3,3,9': '(1+3)*(9-3)',
  '3,4,6,8': '(3*4)*(8-6)',
  '1,2,4,5': '4*(5+2-1)',
  '1,2,3,4': '(1+2+3)*4',
  '3,3,8,8': '8/(3-8/3)',
  '2,2,6,6': '(2+6)/(2/6)',
  '1,3,4,6': '6/(1-3/4)',
  '4,4,4,4': '4+4+4*4',
  '2,3,4,6': '(3-2)*4*6',
  '1,5,5,5': '5*(5-1/5)',
  '3,3,7,7': '7*(3+3/7)',
  '4,4,7,7': '7*(4-4/7)',
  '1,4,5,6': '6/(5/4-1)',
  '1,6,6,8': '6/(1-6/8)',
};

// Search every operation order, requiring integer intermediate values.
function canSolveWithoutFractions(values: number[]): boolean {
  if (values.length === 1) return values[0] === 24;
  for (let i = 0; i < values.length; i++) for (let j = i + 1; j < values.length; j++) {
    const a = values[i], b = values[j];
    const rest = values.filter((_, index) => index !== i && index !== j);
    const next = [a + b, a - b, b - a, a * b];
    if (b !== 0 && a % b === 0) next.push(a / b);
    if (a !== 0 && b % a === 0) next.push(b / a);
    if (next.some(value => canSolveWithoutFractions([...rest, value]))) return true;
  }
  return false;
}

describe('Desafio 24 difficulty', () => {
  it('offers distinct sets with valid expressions at every level', () => {
    const levels = [0, 1, 2].map(difficulty => {
      const seen = new Set<string>();
      for (let round = 0; round < 30; round++) {
        const numbers = question('twentyfour', difficulty, 1, round).numbers;
        const key = [...numbers].sort((a, b) => a - b).join(',');
        seen.add(key);
        expect(solutions[key], `missing solution for ${key}`).toBeDefined();
        expect(evaluate24(solutions[key], numbers), key).toBe(true);
        if (difficulty === 0) expect(canSolveWithoutFractions(numbers), key).toBe(true);
        if (difficulty === 2) expect(canSolveWithoutFractions(numbers), key).toBe(false);
      }
      return seen;
    });
    expect(levels.map(level => level.size)).toEqual([4, 6, 5]);
    for (let i = 0; i < levels.length; i++) for (let j = i + 1; j < levels.length; j++) {
      expect([...levels[i]].filter(key => levels[j].has(key))).toEqual([]);
    }
  });

  it('preserves the existing normal sequence for a fixed seed', () => {
    const expected = ['3,3,8,8', '2,2,6,6', '1,3,4,6', '4,4,4,4', '2,3,4,6', '1,2,3,4'];
    expect(expected.map((_, round) => question('twentyfour', 1, 1, round).numbers.sort((a, b) => a - b).join(','))).toEqual(expected);
  });
});
