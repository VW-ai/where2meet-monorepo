import { MapPin } from 'lucide-react';
import { defineMessages, useMessages } from '@/shared/lib/i18n';

const messages = defineMessages({
  en: {
    count: (n: number) => n + '/2 starting points',
    hint: 'Two starting points unlock place suggestions.',
  },
  zh: {
    count: (n: number) => '出发地 ' + n + '/2',
    hint: '填好两个出发地后就能看推荐地点。',
  },
});

export function StartProgress({ count }: { count: number }) {
  const t = useMessages(messages);
  return (
    <span
      role="status"
      title={t.hint}
      className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums"
    >
      <MapPin size={14} aria-hidden="true" />
      {t.count(count)}
      <span className="sr-only"> {t.hint}</span>
    </span>
  );
}
