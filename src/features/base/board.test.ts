import { describe, expect, it } from 'vitest';
import { storedOf } from './board';
import type { BuildingStatus } from './board';

// 1時間に1個できる採掘場と書庫
const mine: BuildingStatus = { building: { kind: 'mine', level: 1, output: 'iceCrystal' }, active: true, rate: 1, workerIds: [] };
const library: BuildingStatus = {
  building: { kind: 'library', level: 1, output: 'trainingRecordSmall' },
  active: true,
  rate: 50,
  workerIds: [],
};

describe('storedOf', () => {
  it('採掘場も書庫も12時間までは時間どおりに貯まる', () => {
    expect(storedOf(mine, 5).count).toBe(5);
    expect(storedOf(library, 5).count).toBe(5);
  });

  it('採掘場も書庫も12時間を超えた分は貯まらない', () => {
    expect(storedOf(mine, 30).count).toBe(12);
    expect(storedOf(library, 30).count).toBe(12);
  });
});
