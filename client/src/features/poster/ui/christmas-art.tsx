import type { ReactNode } from 'react';
import type { ChristmasArt } from '../model/posters';

/** The holiday posters' drawings. The same rules as poster-art.tsx: plain shapes, calm top 45%. */
export const CHRISTMAS_DRAWINGS: Record<ChristmasArt, ReactNode> = {
  tree: (
    <g transform="translate(4 7)">
      <circle cx="64" cy="72" r="38" fill="#21417c" />
      <circle cx="64" cy="72" r="27" fill="#2c5296" />
      <path d="M-8 88c20-9 40-8 60-3s36 3 50-3v22H-8Z" fill="#f4f8ff" />
      <path d="M60 82h8v11h-8Z" fill="#6b3b22" />
      <path d="M64 64 88 85c-4 3-8 3-12 0-4 3-8 3-12 0-4 3-8 3-12 0-4 3-8 3-12 0Z" fill="#1c7a53" />
      <path
        d="M64 54 83 72c-3 3-7 3-9.500 0-3 3-7 3-9.500 0-3 3-7 3-9.500 0-3 3-7 3-9.500 0Z"
        fill="#239163"
      />
      <path d="M64 43 77 59c-3 3-6 3-8.500 0-2 3-6 3-9 0-2 3-5.500 3-8.500 0Z" fill="#2fab76" />
      <path
        d="M56 58c6 3 13 2 18-3M49 72c10 4 23 2 31-6M44 84c14 5 31 2 40-7"
        stroke="#ffe9b8"
        strokeWidth=".9"
      />
      <g fill="#ffcf4a">
        <circle cx="60" cy="59.500" r="1.700" />
        <circle cx="72" cy="71" r="1.900" />
        <circle cx="54" cy="86" r="1.900" />
        <circle cx="80" cy="80" r="1.900" />
      </g>
      <g fill="#ff5b5b">
        <circle cx="69" cy="58" r="1.700" />
        <circle cx="56" cy="74" r="1.900" />
        <circle cx="71" cy="84.500" r="1.900" />
      </g>
      <g fill="#8fd3ff">
        <circle cx="64" cy="73.500" r="1.900" />
        <circle cx="62" cy="87" r="1.900" />
      </g>
      <path
        d="m64 35 2.400 5.200 5.700.6-4.200 3.900 1.200 5.600-5.100-2.800-5.100 2.800 1.200-5.600-4.200-3.900 5.700-.6Z"
        fill="#ffcf4a"
      />
      <g fill="#fff">
        <circle cx="12" cy="56" r="1.200" />
        <circle cx="24" cy="66" r=".9" />
        <circle cx="10" cy="74" r=".9" />
        <circle cx="32" cy="53" r=".8" />
        <circle cx="92" cy="50" r="1.200" />
        <circle cx="86" cy="62" r=".8" />
        <circle cx="90" cy="18" r=".9" />
      </g>
    </g>
  ),
  gift: (
    <g transform="translate(2 7)">
      <path d="M-4 82h108v24H-4Z" fill="#f28fa2" />
      <ellipse cx="58" cy="92" rx="38" ry="5" fill="#d96a80" />
      <path d="M28 60h60v33H28Z" fill="#d22a42" />
      <path d="M70 60h18v33H70Z" fill="#b01c34" />
      <path d="M24 51h68v12H24Z" fill="#e63d54" />
      <path d="M70 51h22v12H70Z" fill="#c3263c" />
      <path d="M50 51h12v42H50Z" fill="#fff3dc" />
      <path d="M50 51h12v12H50Z" fill="#ffe2a8" />
      <path d="M56 51c-5-13-19-15-21-8s10 9 21 8Z" fill="#1c7a53" />
      <path d="M56 51c5-13 19-15 21-8s-10 9-21 8Z" fill="#239163" />
      <path d="M52 49c-4-5-9-7-12-5M60 49c4-5 9-7 12-5" stroke="#0f5a3c" strokeWidth="1.300" />
      <circle cx="56" cy="50" r="4" fill="#2fab76" />
      <path d="M46 63 24 72" stroke="#8a4a1f" strokeWidth="1" />
      <g transform="rotate(-14 18 76)">
        <path d="M8 68h16l5 7-5 7H8Z" fill="#fff8ea" />
        <circle cx="24.500" cy="75" r="1.200" fill="#d22a42" />
        <path
          d="M13.500 73c0-3.500 5.500-3.500 5.500 0 0 2-2.700 2-2.700 4M16.300 79.300v.1"
          stroke="#a8172f"
          strokeWidth="1.700"
        />
      </g>
    </g>
  ),
  skate: (
    <g transform="translate(2 4)">
      <path d="M-4 84h108v20H-4Z" fill="#e9f7ff" />
      <path d="M-4 84h108v3H-4Z" fill="#9bcfea" />
      <path d="M6 96c12-5 24 3 38-1M60 98c10-4 24 1 36-3" stroke="#9bcfea" strokeWidth="1.600" />
      <path d="M44 42h23c1 8 2 13 8 16 8 3 16 4 16 13v3H42c-1-12 3-20 2-32Z" fill="#fff" />
      <path d="M42.200 66c9 4 14-3 22 1 8 3 18 2 26.500 0 .3 1 .3 4 .3 7H42Z" fill="#dcebf7" />
      <path
        d="M42 41.500c0-3 2-4.500 4-4.500h19c3 0 4 2 4 4.500s-1 4.500-4 4.500H46c-2 0-4-1.500-4-4.500Z"
        fill="#e63d54"
      />
      <path
        d="M60 51l8-1.500M61 56l8.500-2M63 61l9-3M66.500 65.500l8-5"
        stroke="#e63d54"
        strokeWidth="1.800"
      />
      <path d="M41 74h51v4H41Z" fill="#16356b" />
      <path d="M49 78v5M81 78v5" stroke="#16356b" strokeWidth="3" />
      <path d="M40 84h50c4 0 6-2 6-5" stroke="#5d7ea8" strokeWidth="2.600" />
      <g stroke="#fff" strokeWidth="1.500">
        <path d="M18 52v14M11.900 55.500l12.100 7M11.900 62.500l12.100-7" />
        <path d="M86 40v8M82.500 42l7 4M82.500 46l7-4" />
      </g>
      <circle cx="30" cy="76" r="1.400" fill="#fff" />
      <circle cx="10" cy="76" r="1" fill="#fff" />
    </g>
  ),
  cookie: (
    <g transform="translate(0 3)">
      <ellipse cx="54" cy="78" rx="48" ry="27" fill="#0f4337" />
      <ellipse cx="54" cy="75" rx="48" ry="27" fill="#fff3dc" />
      <ellipse cx="54" cy="75" rx="39" ry="21" fill="#f7dfb8" />
      <path
        d="m80 56 3.500 7.500 8 1-6 5.700 1.600 8-7.100-4-7.100 4 1.600-8-6-5.700 8-1Z"
        fill="#e0a256"
        stroke="#e0a256"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="m80 60.500 2.200 4.700 5 .7-3.700 3.500.9 5-4.400-2.500-4.400 2.500.9-5-3.700-3.500 5-.7Z"
        fill="#ff8f9f"
      />
      <circle cx="24" cy="76" r="10" fill="#c67a36" />
      <circle cx="24" cy="75" r="10" fill="#d98e45" />
      <g fill="#5b2c17">
        <circle cx="20" cy="71" r="1.700" />
        <circle cx="27" cy="70" r="1.700" />
        <circle cx="24" cy="77" r="1.700" />
        <circle cx="30" cy="77" r="1.500" />
        <circle cx="18" cy="79" r="1.400" />
      </g>
      <g transform="rotate(-8 52 70)">
        <path d="M52 57v14M40 65h24M47 86l4-14M57 86l-4-14" stroke="#b56a32" strokeWidth="10.500" />
        <circle cx="52" cy="54" r="10" fill="#b56a32" />
        <path d="M48 56.500c2 2.500 6 2.500 8 0" stroke="#fff8ea" strokeWidth="1.500" />
        <circle cx="48.500" cy="52" r="1.300" fill="#fff8ea" />
        <circle cx="55.500" cy="52" r="1.300" fill="#fff8ea" />
        <path
          d="M38.500 62v6M65.500 62v6M43.500 84l6 2M60.500 84l-6 2"
          stroke="#fff8ea"
          strokeWidth="1.500"
        />
        <circle cx="52" cy="67.500" r="1.500" fill="#e63d54" />
        <circle cx="52" cy="73" r="1.500" fill="#e63d54" />
      </g>
    </g>
  ),
  sweater: (
    <g>
      <circle cx="50" cy="86" r="42" fill="#d93c4c" />
      <path
        d="M36 47c-9 2-16 6-19 13L7 90l14 5 8-19v30h44V76l8 19 14-5-10-30c-3-7-10-11-19-13Z"
        fill="#17694b"
      />
      <path d="M36 47c3 8 26 8 30 0l-4-2H40Z" fill="#0f4a35" />
      <path d="M38 46c3 5 22 5 26 0" stroke="#fff3dc" strokeWidth="2" />
      <path d="m8 86 14 5M94 86l-14 5" stroke="#fff3dc" strokeWidth="3.400" strokeLinecap="butt" />
      <path
        d="m29 62 3.700 4 3.700-4 3.700 4 3.700-4 3.700 4 3.500-4 3.700 4 3.700-4 3.700 4 3.700-4 3.700 4 3.200-4"
        stroke="#ffcf4a"
        strokeWidth="1.800"
        strokeLinejoin="round"
      />
      <path d="M51 70 62 86H40Z" fill="#2fab76" />
      <path d="M51 78 65 96H37Z" fill="#2fab76" />
      <circle cx="51" cy="70" r="2.400" fill="#ffcf4a" />
      <circle cx="47.500" cy="82" r="1.700" fill="#ff5b5b" />
      <circle cx="55" cy="84" r="1.700" fill="#ffcf4a" />
      <circle cx="52" cy="91" r="1.700" fill="#fff" />
      <g fill="#fff3dc">
        <circle cx="33" cy="74" r="1.300" />
        <circle cx="69" cy="74" r="1.300" />
        <circle cx="33" cy="84" r="1.300" />
        <circle cx="69" cy="84" r="1.300" />
        <circle cx="20" cy="70" r="1.300" />
        <circle cx="82" cy="70" r="1.300" />
        <circle cx="17" cy="79" r="1.300" />
        <circle cx="85" cy="79" r="1.300" />
      </g>
    </g>
  ),
  cocoa: (
    <g>
      <circle cx="54" cy="76" r="40" fill="#fbc766" />
      <path
        d="M46 42c-4-4 4-7 0-12M57 40c-4-4 4-7 0-12M68 42c-4-4 4-7 0-12"
        stroke="#fff3dc"
        strokeWidth="2.200"
        opacity=".9"
      />
      <ellipse cx="54" cy="97" rx="36" ry="5" fill="#d98e2a" />
      <path d="M80 64c14-3 16 18-3 19" stroke="#c3263a" strokeWidth="6" />
      <path d="M26 56h56v24c0 12-9 18-18 18H44c-9 0-18-6-18-18Z" fill="#d93a4d" />
      <path d="M26 72h56v8c0 1 0 2-.2 3H26.200C26 82 26 81 26 80Z" fill="#fff3dc" />
      <path
        d="m28 79 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5"
        stroke="#17694b"
        strokeWidth="1.800"
        strokeLinejoin="round"
      />
      <ellipse cx="54" cy="56" rx="28" ry="8" fill="#fff3dc" />
      <ellipse cx="54" cy="56.500" rx="24.500" ry="6" fill="#6d3320" />
      <path d="m72 58 9-25c2-6 11-3 9 3" stroke="#fff" strokeWidth="5" />
      <path
        d="m72 58 9-25c2-6 11-3 9 3"
        stroke="#d22a42"
        strokeWidth="5"
        strokeDasharray="3.500 5.500"
        strokeLinecap="butt"
      />
      <path d="M36 50h11v7c-3 2-8 2-11 0ZM50 52h10v7c-3 2-7 2-10 0Z" fill="#fff" />
      <path d="M36 50c3-2 8-2 11 0-3 2-8 2-11 0ZM50 52c3-2 7-2 10 0-3 2-7 2-10 0Z" fill="#ffe9ee" />
    </g>
  ),
  disco: (
    <g>
      <path d="M62 72 10 106h30ZM62 72 60 108h30ZM62 72 108 78v24Z" fill="#3a2a6b" />
      <path d="M62 72 0 70v16ZM62 72 108 44v16Z" fill="#33245f" />
      <circle cx="62" cy="70" r="24" fill="#b9b3ea" />
      <path d="M62 46a24 24 0 0 1 0 48c9-6 13-14 13-24s-4-18-13-24Z" fill="#8f85d1" />
      <path d="M62 46a24 24 0 0 0-18 8c6 2 12 3 18 3Z" fill="#efeaff" />
      <path
        d="M38.500 65c15 3 32 3 47 0M38.500 75c15 3 32 3 47 0M43 55.500c12 3 26 3 38 0M43 84.500c12 3 26 3 38 0M62 46v48M62 46c-15 12-15 36 0 48M62 46c15 12 15 36 0 48M62 46c-28 10-28 38 0 48M62 46c28 10 28 38 0 48"
        stroke="#231744"
        strokeWidth=".9"
      />
      <path
        d="M47 66.500c3 .6 4.500.7 6 .8v6.500c-2 0-4-.3-6-.7ZM63 58h6l1 8h-7ZM54 77h7v7h-5Z"
        fill="#fff"
      />
      <path d="M72 77.500l7-.8-2.500 7-5.500.8Z" fill="#ff8fc0" />
      <g fill="#fff">
        <path d="m34 48 1.400 4 4 1.400-4 1.400-1.400 4-1.400-4-4-1.400 4-1.400ZM90 84l1.100 3 3 1.100-3 1.100-1.100 3-1.100-3-3-1.100 3-1.100Z" />
      </g>
      <g strokeWidth="2.600">
        <path d="M14 58l3 3M92 62l3-2" stroke="#ff8fc0" />
        <path d="M22 78l4-1M90 40l2 3" stroke="#ffd76a" />
        <path d="M10 80l1 3M32 68l-2 2" stroke="#7fd6ff" />
      </g>
    </g>
  ),
};
