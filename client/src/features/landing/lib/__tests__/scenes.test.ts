import { describe, expect, it } from 'vitest';
import { SCENES, sceneDate, sceneDrafts, sceneTitle } from '../scenes';

describe('the home planner', () => {
  it('has the same starting plan before and after the browser supplies its local time', () => {
    const initial = sceneDrafts('en', {}, null);
    expect(initial.dinner).toMatchObject({ title: 'Dinner with friends', when: null });
    expect(initial.custom.title).toBe('');
    const plans = sceneDrafts('en', {}, new Date(2026, 6, 8, 12));
    expect(plans.dinner.title).toBe(initial.dinner.title);
    expect(plans.basketball.when).toEqual(new Date(2026, 6, 8, 17, 30));
    expect(plans.museum.when).toEqual(new Date(2026, 6, 8, 13));
    expect(plans.custom.when).toEqual(new Date(2026, 6, 8, 19, 30));
  });

  it('chooses the next occurrence, including the exact minute and the turn of the year', () => {
    const now = new Date(2026, 11, 31, 17, 30);
    expect(sceneDate('basketball', now)).toEqual(new Date(2027, 0, 1, 17, 30));
    expect(sceneDate('museum', now)).toEqual(new Date(2027, 0, 1, 13));
    expect(sceneDate('dinner', now)).toEqual(new Date(2026, 11, 31, 19, 30));
    expect(now).toEqual(new Date(2026, 11, 31, 17, 30));
  });

  it('keeps a linked time and place on the matching plan only', () => {
    const seed = {
      title: 'Pickup basketball with Sam',
      placeId: 'ChIJ7Tv68jhawokR9bWS2N7TXS4',
      time: '2027-01-18T13:37:00.000Z',
    };
    const plans = sceneDrafts('en', seed, new Date(2026, 11, 12));
    expect(plans.basketball).toEqual({
      title: seed.title,
      placeId: seed.placeId,
      when: new Date(seed.time),
    });
    expect(SCENES.filter((id) => plans[id].placeId)).toEqual(['basketball']);
    expect(plans.dinner.title).toBe('Dinner with friends');
    expect(plans.dinner.when).not.toEqual(plans.basketball.when);
  });

  it('keeps a custom seed intact and localizes the other presets', () => {
    const title = '朋友们一起去看展';
    const plans = sceneDrafts('zh', { title }, new Date(2026, 6, 8));
    expect(plans.museum.title).toBe(title);
    expect(plans.basketball.title).toBe('约朋友去打篮球');
    expect(sceneTitle('dinner', 'zh')).toBe('和朋友一起吃饭');
    expect(sceneTitle('custom', 'zh')).toBe('');
  });
});
