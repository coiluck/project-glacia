import { describe, expect, it } from 'vitest';
import type { MeResponse } from '../contract';
import { craftItem } from './craft';

// craftItem は user の items しか見ない
const meWith = (items: Record<string, number>) => ({ user: { items } }) as unknown as MeResponse;

describe('craftItem', () => {
  it('覚醒石を2個作ると、氷晶片6個と鋼の欠片4個が減り、覚醒石が2個増える', () => {
    const { user } = craftItem(meWith({ iceCrystal: 7, steelScrap: 4, awakenStone: 1 }), { itemId: 'awakenStone', count: 2 });
    expect(user.items).toEqual({ iceCrystal: 1, awakenStone: 3 });
  });

  it('素材が足りなければ合成できない', () => {
    expect(() => craftItem(meWith({ iceCrystal: 5, steelScrap: 4 }), { itemId: 'awakenStone', count: 2 })).toThrow(
      /素材が足りない/,
    );
  });

  it('recipe の無いアイテムは合成できない', () => {
    expect(() => craftItem(meWith({ iceCrystal: 9 }), { itemId: 'iceCrystal', count: 1 })).toThrow(/合成できないアイテム/);
  });

  it('個数は1以上の整数', () => {
    const me = meWith({ iceCrystal: 9, steelScrap: 9 });
    for (const count of [0, -1, 1.5]) {
      expect(() => craftItem(me, { itemId: 'awakenStone', count }), String(count)).toThrow(/個数が不正/);
    }
  });
});
