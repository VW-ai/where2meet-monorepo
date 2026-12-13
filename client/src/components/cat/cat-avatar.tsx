import type { ReactNode } from 'react';
import { CAT_HEAD_PATH } from '@/features/meeting/lib/cat-head';

export function CatAvatar({
  size,
  fill,
  className,
  title,
  children,
}: {
  size: number;
  fill: string;
  className?: string;
  title?: string;
  children: ReactNode;
}) {
  const singleInitial = typeof children === 'string' && Array.from(children).length === 1;
  return (
    <span
      className={className}
      title={title}
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        position: 'relative',
        flex: 'none',
        display: 'inline-grid',
        placeItems: 'center',
      }}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible">
        <path
          d={CAT_HEAD_PATH}
          fill={fill}
          stroke="white"
          strokeWidth={size < 22 ? 12 : 8}
          paintOrder="stroke"
        />
      </svg>
      <span
        style={{
          position: 'relative',
          paddingTop: size * 0.15,
          lineHeight: 1,
          fontSize: size * (singleInitial ? 0.45 : 0.37),
          fontWeight: 700,
        }}
      >
        {children}
      </span>
    </span>
  );
}
