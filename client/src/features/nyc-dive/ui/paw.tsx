export const PAW_PADS: readonly (readonly [number, number, number, number])[] = [
  [12, 16, 5.2, 4.4],
  [5.6, 10.4, 2.3, 2.3],
  [9.4, 6.2, 2.3, 2.3],
  [14.6, 6.2, 2.3, 2.3],
  [18.4, 10.4, 2.3, 2.3],
];

export function PawShape({ color, outline = false }: { color: string; outline?: boolean }) {
  return (
    <g
      fill={outline ? 'none' : color}
      stroke={outline ? color : 'none'}
      strokeWidth={outline ? 1.6 : 0}
    >
      {PAW_PADS.map(([cx, cy, rx, ry]) => (
        <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} />
      ))}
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
