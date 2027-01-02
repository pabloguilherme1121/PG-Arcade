import { describe, expect, it } from 'vitest';
import { seeded } from './boardExpansion';
import { colorNames, colorValues, question } from './quizExpansion';

describe('Cor em Conflito difficulty', () => {
  it('offers three different palette sizes and always asks for an available conflicting color', () => {
    for (const level of [0, 1, 2]) for (let round = 0; round < 50; round++) {
      const q = question('stroop', level, 1, round);
      expect(q.choices).toEqual(colorNames.slice(0, 3 + level));
      expect(q.answer).toBe(colorNames[q.color]);
      expect(q.choices).toContain(q.answer);
      expect(q.prompt).not.toBe(q.answer.toUpperCase());
      expect(q.choices.map(name => name.toUpperCase())).toContain(q.prompt);
      expect(colorValues[q.color]).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('preserves the original normal palette and sequence', () => {
    for (let round = 0; round < 50; round++) {
      const rng = seeded(1031 + round * 7907 + 71);
      rng(); rng(); // Shared generation consumes two random numbers first.
      const color = Math.floor(rng() * 4);
      const prompt = colorNames[(color + 1 + Math.floor(rng() * 3)) % 4].toUpperCase();
      const q = question('stroop', 1, 1, round);
      expect([q.color, q.prompt, q.choices]).toEqual([color, prompt, colorNames.slice(0, 4)]);
    }
  });
});
