import { expect, it } from "vitest";
import { validateProgressBackup } from "./progressBackup";
it("rejects malformed structure and unsupported data before merging", () => {
  for (const data of [
    null,
    [],
    { favorites: "snake", records: {} },
    { favorites: [], records: [] },
    { favorites: ["snake"], records: {}, dailyActivity: { version: 1, days: { "2026-99-99": {} } } },
    { favorites: ["unknown"], records: {} },
    { favorites: [], records: { snake: -1 } },
    { favorites: [], records: {}, recordsV2: { "reflexo|free|unknown": 5 } },
    { favorites: [], records: {}, visits: { snake: -1 } },
    { favorites: [], records: {}, visits: { unknown: 2 } },
    { favorites: [], records: {}, visits: { snake: 1.5 } },
    { favorites: [], records: {}, visits: "broken" },
    { favorites: [], records: {}, last: "unknown" },
    { favorites: [], records: {}, last: 123 },
  ]) expect(validateProgressBackup(data)).toBe("invalid");
});
it("distinguishes empty copies and accepts old and configuration-aware backups", () => {
  expect(validateProgressBackup({ favorites: [], records: {} })).toBe("empty");
  expect(validateProgressBackup({ favorites: ["snake"], records: {} })).toBe("valid");
  expect(validateProgressBackup({ favorites: [], records: {}, recordsV2: { "reflexo|free|hard": 4500 } })).toBe("valid");
});

it('validates long calendars independently of the 400-day retention policy', () => {
  const days = Object.fromEntries(Array.from({ length: 401 }, (_, index) => [
    new Date(Date.UTC(2025, 0, 1 + index)).toISOString().slice(0, 10), { snake: 1 },
  ]));
  expect(validateProgressBackup({ favorites: [], records: {}, dailyActivity: { version: 1, days } })).toBe('valid');
});
