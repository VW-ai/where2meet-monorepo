import { expect, it } from 'vitest';
import { pickLabel, rememberPick } from '../suggested-place';

it('shows a place name only for the last matching selection in this page', () => {
  rememberPick('museum', 'Museum entrance');
  expect(pickLabel('museum')).toBe('Museum entrance');
  expect(pickLabel('garden')).toBeUndefined();
  expect(pickLabel()).toBeUndefined();
  rememberPick('garden', 'Winter Garden');
  expect(pickLabel('garden')).toBe('Winter Garden');
  expect(pickLabel('museum')).toBeUndefined();
});
