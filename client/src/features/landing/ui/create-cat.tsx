'use client';

import { useEffect, useRef, type Ref, type RefObject } from 'react';
import { CAT_MOUTH } from '@/features/portal/lib/cat-paths';
import type { CatProp } from '@/features/poster/model/posters';
import { CAT_BODY, CAT_INK, CAT_PROPS } from '@/features/poster/ui/cat-art';

/** The logo's eyes with the pupils taken out, so the pupils can move. */
const EYES =
  'M211 449C158 452 131 488 133 540C137 622 215 694 310 699L402 700C425 697 432 680 426 655C418 620 400 575 385 549C383 545 381 544 380 549C376 480 290 440 211 449ZM856 459C886 468 900 495 900 530C897 620 815 695 690 701L640 701C612 700 600 682 605 655C615 610 640 560 657 532C660 527 662 530 661 540C670 470 780 440 856 459Z';

/** After this long without the visitor doing anything, the cat watches the friends instead. */
const IDLE_MS = 2500;

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The cat that looks over the top of the form. It looks at the field being filled in, or else
 * at the pointer, or else at whoever is on the way.
 */
export function CreateCat({
  catRef,
  prop,
  dropIn,
  walkerRef,
}: {
  /** Its box is the logo's, so the opening transition can start from it. */
  catRef: Ref<SVGSVGElement>;
  prop: CatProp;
  /** Let the prop fall into place instead of being there already. */
  dropIn: boolean;
  walkerRef: RefObject<SVGGElement | null>;
}) {
  const headRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const head = headRef.current!;
    const svg = head.ownerSVGElement!;
    let lastActive = performance.now();
    const busy = () => document.activeElement?.matches('.create input, [role="dialog"] *');

    const lookAt = (x: number, y: number) => {
      const box = svg.getBoundingClientRect();
      const dx = x - (box.left + box.width / 2);
      const dy = y - (box.top + box.height * 0.65);
      const distance = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, distance / 260) / distance;
      head.style.setProperty('--look-x', `${dx * reach * 26}px`);
      head.style.setProperty('--look-y', `${dy * reach * (dy < 0 ? 10 : 20)}px`);
    };
    const lookAtElement = (element: Element) => {
      const box = element.getBoundingClientRect();
      lookAt(box.left + box.width / 2, box.top + box.height / 2);
    };

    const onFocus = (event: FocusEvent) => {
      lastActive = performance.now();
      if (event.target instanceof Element) lookAtElement(event.target);
    };
    const onPointer = (event: PointerEvent) => {
      lastActive = performance.now();
      if (event.pointerType === 'mouse' && !busy()) lookAt(event.clientX, event.clientY);
    };
    window.addEventListener('focusin', onFocus);
    window.addEventListener('pointermove', onPointer);
    const watch = window.setInterval(() => {
      if (walkerRef.current?.isConnected && !busy() && performance.now() - lastActive > IDLE_MS) {
        lookAtElement(walkerRef.current);
      }
    }, 500);

    let blink = 0;
    const scheduleBlink = () => {
      blink = window.setTimeout(
        () => {
          for (const lid of head.querySelectorAll('.create-lid')) {
            lid.animate({ transform: ['scaleY(0)', 'scaleY(1)', 'scaleY(0)'] }, 240);
          }
          scheduleBlink();
        },
        2500 + Math.random() * 4500
      );
    };
    if (!prefersStill()) scheduleBlink();

    return () => {
      window.removeEventListener('focusin', onFocus);
      window.removeEventListener('pointermove', onPointer);
      window.clearInterval(watch);
      window.clearTimeout(blink);
    };
  }, [walkerRef]);

  return (
    <div className="create-cat" data-leave="0" aria-hidden="true">
      <svg ref={catRef} className="portal-logo" viewBox="0 0 1024 840" fill="none">
        <path d={CAT_BODY} fill={CAT_INK} />
        <path d={EYES} fill="#fff" />
        <g ref={headRef} fill={CAT_INK}>
          <ellipse className="create-pupil" cx="288" cy="545" rx="95" ry="122" />
          <ellipse className="create-pupil" cx="762" cy="540" rx="101" ry="126" />
          <path className="create-lid" d="M120 430H440V710H120Z" />
          <path className="create-lid" d="M590 430H910V710H590Z" />
        </g>
        <path d={CAT_MOUTH} fill="#fff" />
        <g
          key={prop}
          className="create-prop"
          data-drop={dropIn || undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {CAT_PROPS[prop]}
        </g>
      </svg>
    </div>
  );
}

/** The paws that hold the card's top edge. They take turns patting it while someone types. */
export function CreatePaws() {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (prefersStill()) return;
    let turn = 0;
    const pat = () => {
      turn = 1 - turn;
      ref.current!.children[turn].animate(
        { transform: ['none', 'translateY(-62px)', 'none'] },
        { duration: 200, easing: 'ease-out' }
      );
    };
    window.addEventListener('input', pat);
    return () => window.removeEventListener('input', pat);
  }, []);

  return (
    <svg ref={ref} className="create-paws" viewBox="0 0 1024 150" aria-hidden="true">
      {[120, 704].map((x) => (
        <g key={x}>
          <path d={`M${x} -70h200V62c0 60-40 84-100 84S${x} 122 ${x} 62Z`} fill={CAT_INK} />
          <path
            d={`M${x + 68} 78v46M${x + 132} 78v46`}
            stroke="#fff"
            strokeWidth="11"
            strokeLinecap="round"
          />
        </g>
      ))}
    </svg>
  );
}
