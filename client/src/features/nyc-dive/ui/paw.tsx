export function PawShape({ color, outline = false }: { color: string; outline?: boolean }) {
  return (
    <g
      fill={outline ? 'none' : color}
      stroke={outline ? color : 'none'}
      strokeWidth={outline ? 1.6 : 0}
    >
      <ellipse cx="12" cy="16" rx="5.2" ry="4.4" />
      <circle cx="5.6" cy="10.4" r="2.3" />
      <circle cx="9.4" cy="6.2" r="2.3" />
      <circle cx="14.6" cy="6.2" r="2.3" />
      <circle cx="18.4" cy="10.4" r="2.3" />
    </g>
  );
}

export function Paw({
  color,
  outline = false,
  className,
}: {
  color: string;
  outline?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <PawShape color={color} outline={outline} />
    </svg>
  );
}
