import { describe, expect, it } from 'vitest';
import { invitationPath } from '../meeting-link';

describe('invitationPath', () => {
  it('opens a pasted meeting link, short link, meeting ID or short code', () => {
    expect(invitationPath('https://www.where2meet.org/meet/evt_1795979638066_JgwoeEkVRbkdPInO')).toBe(
      '/meet/evt_1795979638066_JgwoeEkVRbkdPInO'
    );
    expect(invitationPath('Join us! https://www.where2meet.org/m/JgwoeEkVRb ')).toBe('/m/JgwoeEkVRb');
    expect(invitationPath('evt_1795979638066_JgwoeEkVRbkdPInO')).toBe(
      '/meet/evt_1795979638066_JgwoeEkVRbkdPInO'
    );
    expect(invitationPath('JgwoeEkVRb')).toBe('/m/JgwoeEkVRb');
  });

  it('refuses words that are not a link, instead of sending them to a 404', () => {
    expect(invitationPath('hi')).toBeNull();
    expect(invitationPath('https://www.where2meet.org/meet/hi')).toBeNull();
    expect(invitationPath('   ')).toBeNull();
  });
});
