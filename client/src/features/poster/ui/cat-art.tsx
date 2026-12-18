import type { ReactNode } from 'react';
import {
  CAT_BRIM,
  CAT_EYE_LEFT,
  CAT_EYE_RIGHT,
  CAT_HAT,
  CAT_MOUTH,
} from '@/features/portal/lib/cat-paths';
import type { CatProp } from '../model/posters';

export const CAT_INK = '#1a161b';

/** The logo's ears and cheeks without the hat, on a body that runs off the bottom. Logo units. */
export const CAT_BODY =
  'M7 1400V470C12 330 30 180 59 57C74 17 95 2 122 2.4C176 7 214 56 266 138L331 249C345 274 357 286 383 286H645C668 284 680 274 690 257L762 132C803 69 848 6 911 2.5C940 6 958 31 968 65C1000 180 1015 330 1018 470V1400Z';

const line = (d: string, width = 10) => <path d={d} stroke="#fff" strokeWidth={width} />;
const solid = (d: string) => <path d={d} fill={CAT_INK} />;

/**
 * What sits between the ears, in logo units. Also drawn by the server's PNGs (satori), so only
 * plain SVG shapes.
 */
export const CAT_PROPS: Record<CatProp, ReactNode> = {
  party: (
    <g>
      {solid(CAT_HAT)}
      <path d="M409 262H623" stroke={CAT_INK} strokeWidth="54" />
      <path d={CAT_BRIM} fill="#fff" />
    </g>
  ),
  ramen: (
    <g>
      <path d="M500 96 690-74M540 100 722-44" stroke={CAT_INK} strokeWidth="15" />
      <path
        d="M382 118c4-52 62-74 118-70 66-4 138 12 142 70Z"
        fill="#fff"
        stroke={CAT_INK}
        strokeWidth="12"
      />
      <path
        d="M408 104c10-26 30-34 46-34M440 108c6-22 22-30 40-32M474 108c6-16 14-22 28-24"
        stroke={CAT_INK}
        strokeWidth="8"
      />
      <ellipse cx="572" cy="88" rx="38" ry="23" fill="#fff" stroke={CAT_INK} strokeWidth="9" />
      <circle cx="572" cy="90" r="11" fill={CAT_INK} />
      {solid(
        'M350 112h324c6 0 11 5 10 12-8 84-52 136-104 152v14H444v-14c-52-16-96-68-104-152-1-7 4-12 10-12Z'
      )}
      {line(
        'M376 168c16 18 32 18 48 0s32-18 48 0 32 18 48 0 32-18 48 0 32 18 48 0 20-14 30-12',
        11
      )}
    </g>
  ),
  drinks: (
    <g>
      <path d="M566 60 636-62" stroke={CAT_INK} strokeWidth="10" />
      {solid(
        'M352-14h320c9 0 13 10 7 17L524 170v94c44 2 72 10 72 26H428c0-16 28-24 72-26v-94L345 3c-6-7-2-17 7-17Z'
      )}
      <path d="M404 30h216l-108 112Z" fill="#fff" />
      <circle cx="540" cy="66" r="23" fill={CAT_INK} />
      <circle cx="533" cy="62" r="6" fill="#fff" />
    </g>
  ),
  hoops: (
    <g>
      <circle cx="512" cy="152" r="142" fill={CAT_INK} />
      {line('M512 10v284M370 152h284M414 50c62 56 62 148 0 204M610 50c-62 56-62 148 0 204', 9)}
    </g>
  ),
  book: (
    <g>
      {solid('M372 212h286c10 0 16 6 16 16v46c0 10-6 16-16 16H372c-22 0-36-16-36-39s14-39 36-39Z')}
      {solid(
        'M392 126h262c22 0 36 16 36 39s-14 39-36 39H392c-10 0-16-6-16-16v-46c0-10 6-16 16-16Z'
      )}
      <g transform="rotate(-9 500 80)">
        {solid('M396 44h236c10 0 16 6 16 16v44c0 10-6 16-16 16H396c-22 0-36-15-36-38s14-38 36-38Z')}
        {line('M398 66h248M398 98h248', 7)}
      </g>
      {line('M376 236h296M376 266h296M652 150H378M652 180H378', 7)}
    </g>
  ),
  coffee: (
    <g>
      {solid('M424 40h176l-26 238c-1 8-6 12-14 12h-96c-8 0-13-4-14-12Z')}
      <path d="M431 106h162l-9 88H440Z" fill="#fff" />
      {solid('M414 4h196c8 0 14 6 14 14v22c0 8-6 14-14 14H414c-8 0-14-6-14-14V18c0-8 6-14 14-14Z')}
      {solid('M436-30h152l10 40H426Z')}
      {solid('M512 176c-34-22-26-46-10-46 6 0 10 5 10 10 0-5 4-10 10-10 16 0 24 24-10 46Z')}
    </g>
  ),
  picnic: (
    <g transform="rotate(-6 512 200)">
      {solid('M318 110h388c0 104-86 180-194 180S318 214 318 110Z')}
      <path d="M352 110h320c-4 82-74 144-160 144S356 192 352 110Z" fill="#fff" />
      {solid('M372 110h280c-4 70-64 122-140 122S376 180 372 110Z')}
      {line('M440 142v14M512 142v14M584 142v14M476 182v14M548 182v14', 13)}
    </g>
  ),
  santa: (
    <g>
      {solid(
        'M394 230C404 124 470 48 556 42C618 38 664 66 680 124L650 134C640 102 614 90 592 98C614 136 628 184 632 230Z'
      )}
      <circle cx="668" cy="140" r="34" fill="#fff" stroke={CAT_INK} strokeWidth="12" />
      <rect
        x="366"
        y="212"
        width="292"
        height="76"
        rx="38"
        fill="#fff"
        stroke={CAT_INK}
        strokeWidth="12"
      />
      <path
        d="M404 250h4M450 240h4M500 258h4M548 242h4M598 254h4M630 238h4"
        stroke={CAT_INK}
        strokeWidth="12"
      />
    </g>
  ),
  gift: (
    <g>
      {solid('M512 98C474 30 404 26 416 70C424 98 470 102 512 98Z')}
      {solid('M512 98C550 30 620 26 608 70C600 98 554 102 512 98Z')}
      {line('M512 98C484 58 446 48 440 66M512 98C540 58 578 48 584 66', 9)}
      {solid('M384 146h256v128c0 9-7 16-16 16H400c-9 0-16-7-16-16Z')}
      {solid(
        'M368 98h288c8 0 14 6 14 14v28c0 8-6 14-14 14H368c-8 0-14-6-14-14v-28c0-8 6-14 14-14Z'
      )}
      <path d="M498 98h28v192h-28Z" fill="#fff" />
      {line('M384 154h256', 9)}
    </g>
  ),
  tree: (
    <g>
      {solid('M512-26 586 70H552L628 166H586L668 262H356L438 166H396L472 70H438Z')}
      {solid('M490 262h44v28h-44Z')}
      {line('M462 110c34 16 68 16 102-6M428 206c56 26 118 26 174-10', 9)}
      {[
        [496, 92],
        [560, 132],
        [448, 176],
        [530, 226],
        [610, 236],
        [414, 240],
      ].map(([cx, cy]) => (
        <circle key={cx} cx={cx} cy={cy} r="13" fill="#fff" />
      ))}
      <path
        d="M512-70l11 23 25 3-18 17 5 25-23-12-23 12 5-25-18-17 25-3Z"
        fill="#fff"
        stroke={CAT_INK}
        strokeWidth="9"
      />
    </g>
  ),
};

/** A poster's drawing: the cat peeks over the bottom edge, under the title. */
export function catDrawing(prop: CatProp): ReactNode {
  return (
    <g transform="translate(24 56) scale(.0508)">
      {solid(CAT_BODY)}
      <path d={CAT_EYE_LEFT + CAT_EYE_RIGHT + CAT_MOUTH} fill="#fff" />
      {CAT_PROPS[prop]}
    </g>
  );
}
