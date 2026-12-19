'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { defineMessages, useMessages } from '@/shared/lib/i18n';
import { invitationPath } from '@/shared/lib/meeting-link';

const messages = defineMessages({
  en: {
    open: 'Open an invitation',
    prompt: 'Paste the invitation link you were sent',
    notALink: 'That isn’t an invitation link. Paste the whole link from the message.',
  },
  zh: {
    open: '打开一份邀请',
    prompt: '粘贴你收到的邀请链接',
    notALink: '这不是邀请链接。请把消息里的完整链接粘贴进来。',
  },
});

/** For the installed app, which has no address bar to paste an invitation link into. */
export function OpenInvitation() {
  const t = useMessages(messages);
  const router = useRouter();
  const [badLink, setBadLink] = useState(false);
  return (
    <div className="mt-4">
      <button
        type="button"
        className="min-h-11 cursor-pointer text-[15px] font-semibold text-[#bc3942] hover:underline"
        onClick={() => {
          const link = window.prompt(t.prompt);
          if (!link?.trim()) return;
          const path = invitationPath(link);
          setBadLink(!path);
          if (path) router.push(path);
        }}
      >
        {t.open}
      </button>
      {badLink && (
        <p role="alert" className="text-sm text-[#b3261e]">
          {t.notALink}
        </p>
      )}
    </div>
  );
}
