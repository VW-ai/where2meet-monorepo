import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CAT_HEAD_PATH } from '@/features/meeting/lib/cat-head';
import { LocaleProvider } from '@/shared/lib/i18n';
import { personPinLook } from '../../map/map-pins';
import { Avatar } from '../../mobile/phone-parts';
import { ParticipantAvatar } from '../venue-v2-parts';

const maya = { name: 'Maya', color: 'teal' };

describe('participant avatars', () => {
  it('keeps the map color and silhouette while adapting initials to the available space', () => {
    const pin = personPinLook(maya, { locale: 'en', isSelf: false, isSelected: false });
    const phone = renderToStaticMarkup(<Avatar person={maya} size={26} />);
    const small = renderToStaticMarkup(<ParticipantAvatar participant={maya} small />);
    for (const markup of [small, phone]) {
      expect(markup).toContain(`d="${CAT_HEAD_PATH}"`);
      expect(markup).toContain(`fill="${pin.color}"`);
    }
    expect(small).toContain('>M</span>');
    expect(phone).toContain(`>${pin.label}</span>`);
  });

  it.each(['en', 'zh'] as const)('uses the same self label as the %s map', (locale) => {
    const pin = personPinLook(maya, { locale, isSelf: true, isSelected: false });
    const avatar = renderToStaticMarkup(
      <LocaleProvider locale={locale}>
        <Avatar person={maya} isYou size={26} />
      </LocaleProvider>
    );
    expect(avatar).toContain(`>${pin.label}</span>`);
  });
});
