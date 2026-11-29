import { describe, expect, it } from 'vitest';
import { getAndroidBackAction } from './nativeBackButton';

describe('getAndroidBackAction', () => {
  it('goes back when the app has an internal history entry', () => {
    expect(getAndroidBackAction('/tools/pdf', 2)).toBe('back');
  });

  it('returns to home when a deep link has no in-app history', () => {
    expect(getAndroidBackAction('/tools/pdf', 0)).toBe('home');
  });

  it('exits the app at the home screen with no prior entry', () => {
    expect(getAndroidBackAction('/', 0)).toBe('exit');
  });
});
