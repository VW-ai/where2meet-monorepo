'use client';

import '@fontsource-variable/geist';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleHelp,
  Heart,
  Link2,
  Pencil,
  Plus,
  Route,
  UsersRound,
  X,
} from 'lucide-react';
import catLogo from '@/components/cat/logo.svg';
import { useAuthStore } from '@/features/auth/model/auth-store';
import { UserMenu } from '@/features/auth/ui/user-menu';
import { CAT_HEAD, CAT_EYES } from '@/features/portal/lib/cat-paths';
import { LANGUAGE_TAGS, defineMessages, useLocale, useMessages } from '@/shared/lib/i18n';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { invitationPath } from '@/shared/lib/meeting-link';
import {
  SCENES,
  TITLES,
  sceneDrafts,
  sceneForTitle,
  sceneTitle,
  type Scene,
  type SceneDraft,
} from '../lib/scenes';
import { TITLE_MAX, type PlanSeed } from '../model/plan-seed';
import { pickLabel } from '../model/suggested-place';
import { PlanTime } from './plan-time';
import styles from './planner.module.css';

const messages = defineMessages({
  en: {
    purpose: 'Compare travel times and vote on where to meet.',
    how: 'How it works',
    invite: 'Invite friends',
    compare: 'Compare travel times',
    vote: 'Vote on a place',
    signIn: 'Sign in',
    start: 'Start a plan',
    creating: 'Creating…',
    title: 'Plan name',
    done: 'Finish editing',
    placeholder: 'What’s the plan?',
    occasion: 'Choose an occasion',
    custom: 'Custom plan',
    missing: 'Give your plan a name.',
    past: 'Pick a time in the future.',
    pick: '+1 vote for your pick',
    seeded: 'Your first vote goes to the place you picked.',
    remove: 'Remove suggested place',
    open: 'Open an invitation',
    paste: 'Paste an invitation link',
    go: 'Open',
    invalid: 'Paste the full invitation link or code.',
  },
  zh: {
    purpose: '看看每个人的路程，投票决定在哪儿见。',
    how: '怎么用',
    invite: '邀请朋友',
    compare: '比较路程用时',
    vote: '投票选地点',
    signIn: '登录',
    start: '发起计划',
    creating: '创建中…',
    title: '计划名称',
    done: '完成编辑',
    placeholder: '这次想做什么？',
    occasion: '选择活动',
    custom: '自定义活动',
    missing: '给这次见面起个名字。',
    past: '请选择一个还没到的时间。',
    pick: '已选地点 +1 票',
    seeded: '发起计划时，会给你选的地点投一票。',
    remove: '移除已选地点',
    open: '打开邀请',
    paste: '粘贴邀请链接',
    go: '打开',
    invalid: '请粘贴完整的邀请链接或邀请码。',
  },
});

function HowItWorks() {
  const t = useMessages(messages);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className={styles.help} aria-label={t.how} title={t.how}>
          <CircleHelp size={22} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className={[styles.popover, styles.steps].join(' ')}
        align="end"
        sideOffset={10}
        collisionPadding={12}
        aria-label={t.how}
      >
        <ol>
          <li>
            <UsersRound aria-hidden="true" />
            {t.invite}
          </li>
          <li>
            <Route aria-hidden="true" />
            {t.compare}
          </li>
          <li>
            <Heart aria-hidden="true" />
            {t.vote}
          </li>
        </ol>
      </PopoverContent>
    </Popover>
  );
}

export function OpenInvitation() {
  const router = useRouter();
  const t = useMessages(messages);
  const [invalid, setInvalid] = useState(false);
  return (
    <details className={styles.invitation}>
      <summary>
        <Link2 size={17} aria-hidden="true" />
        {t.open}
        <ChevronDown size={15} aria-hidden="true" />
      </summary>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const path = invitationPath(String(new FormData(event.currentTarget).get('link')));
          setInvalid(!path);
          if (path) router.push(path);
        }}
      >
        <input
          name="link"
          type="text"
          required
          placeholder={t.paste}
          aria-label={t.paste}
          aria-invalid={invalid}
          onChange={() => setInvalid(false)}
        />
        <button type="submit">{t.go}</button>
      </form>
      {invalid && <p role="alert">{t.invalid}</p>}
    </details>
  );
}

function Poster({ scene, title }: { scene: Scene; title: string }) {
  const locale = useLocale();
  const [first, plain, accent] = TITLES[locale][title ? scene : 'custom'];
  const custom = title && title !== sceneTitle(scene, locale);
  const cjk =
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(title) ||
    (!title && locale === 'zh');
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const fit = () => {
      box.style.removeProperty('font-size');
      const text = box.firstElementChild as HTMLElement;
      const fits = () =>
        text.scrollWidth <= box.clientWidth + 1 && text.offsetHeight <= box.clientHeight + 1;
      if (fits()) return;
      let lo = 12,
        hi = parseFloat(getComputedStyle(box).fontSize);
      for (let i = 0; i < 9; i++) {
        const mid = (lo + hi) / 2;
        box.style.fontSize = mid + 'px';
        if (fits()) lo = mid;
        else hi = mid;
      }
      box.style.fontSize = lo + 'px';
    };
    fit();
    const resize = new ResizeObserver(fit);
    resize.observe(box);
    document.fonts.addEventListener('loadingdone', fit);
    return () => {
      resize.disconnect();
      document.fonts.removeEventListener('loadingdone', fit);
    };
  }, [scene, title, locale]);

  return (
    <span
      ref={ref}
      className={styles.poster}
      data-custom={!!custom}
      data-cjk={cjk}
      aria-hidden="true"
    >
      <span dir="auto">
        {custom ? (
          title
        ) : (
          <>
            {first}
            <br />
            {plain}
            <em>{accent}</em>
            {locale === 'zh' ? (title ? '' : '？') : title ? '.' : '?'}
          </>
        )}
        <span className={styles.pen}>
          <Pencil aria-hidden="true" />
        </span>
      </span>
    </span>
  );
}

interface ComposerProps {
  now: Date | null;
  seed: PlanSeed;
  logoRef: RefObject<HTMLImageElement | null>;
  onCreate: (plan: { title: string; when: Date; placeId?: string }) => void;
  busy: boolean;
  error: string | null;
  onDismissError: () => void;
}

export function PlanComposer({
  now,
  seed,
  logoRef,
  onCreate,
  busy,
  error,
  onDismissError,
}: ComposerProps) {
  const locale = useLocale();
  const t = useMessages(messages);
  const signedIn = useAuthStore((state) => state.isAuthenticated);
  const [placeLabel] = useState(() => pickLabel(seed.placeId));
  const [drafts, setDrafts] = useState(() => sceneDrafts(locale, seed, now));
  const [photo, setPhoto] = useState(() => sceneForTitle(seed.title ?? ''));
  const [scene, setScene] = useState<Scene>(photo);
  const { title, when, placeId } = drafts[scene];
  const [editing, setEditing] = useState(false);
  const [issue, setIssue] = useState('');
  const input = useRef<HTMLTextAreaElement>(null);
  const previous = useRef('');
  const startX = useRef<{ x: number; y: number } | null>(null);
  const customFocus = useRef(false);

  const clearErrors = () => {
    setIssue('');
    if (error) onDismissError();
  };

  const change = (update: Partial<SceneDraft>) => {
    clearErrors();
    setDrafts((last) => ({ ...last, [scene]: { ...last[scene], ...update } }));
  };

  useLayoutEffect(() => {
    if (customFocus.current) {
      customFocus.current = false;
      input.current?.focus({ preventScroll: true });
    }
  }, [scene]);

  useEffect(() => {
    if (!editing) return;
    const viewport = window.visualViewport;
    if (!viewport) return;
    let shown = false;
    const resize = () => {
      if (window.innerHeight - viewport.height > 120) shown = true;
      else if (shown) input.current?.blur();
    };
    viewport.addEventListener('resize', resize);
    return () => viewport.removeEventListener('resize', resize);
  }, [editing]);

  const select = (next: Scene) => {
    if (busy) return;
    clearErrors();
    if (next === 'custom') {
      if (scene === next) input.current?.focus();
      else customFocus.current = true;
    } else setPhoto(next);
    setScene(next);
  };

  const submit = () => {
    if (!title.trim()) {
      setIssue(t.missing);
      input.current?.focus();
      return;
    }
    if (!when || when <= new Date()) {
      setIssue(t.past);
      return;
    }
    onCreate({ title: title.trim(), when, placeId });
  };

  return (
    <section
      className={styles.hero}
      lang={LANGUAGE_TAGS[locale]}
      data-editing={editing}
      onTouchStart={(event) => {
        const first = event.touches[0];
        startX.current =
          event.touches.length === 1 && !(event.target as Element).closest('button,textarea,a')
            ? { x: first.clientX, y: first.clientY }
            : null;
      }}
      onTouchCancel={() => {
        startX.current = null;
      }}
      onTouchEnd={(event) => {
        if (!startX.current) return;
        const dx = event.changedTouches[0].clientX - startX.current.x;
        const dy = event.changedTouches[0].clientY - startX.current.y;
        startX.current = null;
        if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4)
          select(SCENES[(SCENES.indexOf(photo) + (dx < 0 ? 1 : 2)) % 3]);
      }}
    >
      <div className={styles.backdrop} aria-hidden="true">
        {SCENES.map(
          (key) =>
            key !== 'custom' && <span key={key} data-shot={key} data-active={photo === key} />
        )}
      </div>
      <header className={styles.top}>
        <div className={styles.wordmark} data-leave="60">
          <Image
            src={catLogo}
            ref={logoRef}
            alt=""
            width={44}
            height={44}
            className="portal-logo"
            priority
          />
          where2meet
        </div>
        <div className={styles.accountTools} data-leave="120">
          <HowItWorks />
          {signedIn ? (
            <UserMenu />
          ) : (
            <Link className={styles.signIn} href="/auth/signin">
              {t.signIn}
            </Link>
          )}
        </div>
      </header>
      <div className={styles.composer} data-leave="40">
        <div className={styles.subject}>
          <Poster scene={scene} title={title.trim()} />
          <textarea
            ref={input}
            rows={2}
            aria-label={t.title}
            placeholder={t.placeholder}
            value={title}
            maxLength={TITLE_MAX}
            enterKeyHint="done"
            disabled={busy}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={issue === t.missing}
            onFocus={(event) => {
              previous.current = title;
              setEditing(true);
              if (title === sceneTitle(scene, locale)) event.currentTarget.select();
            }}
            onChange={(event) =>
              change({ title: event.currentTarget.value.replace(/[\r\n]+/g, ' ') })
            }
            onBlur={() => setEditing(false)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || event.keyCode === 229) return;
              if (event.key === 'Escape') {
                event.preventDefault();
                change({ title: previous.current });
                event.currentTarget.blur();
              } else if (event.key === 'Enter') {
                event.preventDefault();
                if (!title.trim()) setIssue(t.missing);
                else event.currentTarget.blur();
              }
            }}
          />
          {editing && (
            <button
              type="button"
              aria-label={t.done}
              className={styles.done}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => input.current?.blur()}
            >
              <Check size={19} />
            </button>
          )}
        </div>
        <h1 className={styles.visuallyHidden}>{t.purpose}</h1>
        <div className={styles.tray}>
          <PlanTime when={when} disabled={busy} onChange={(next) => change({ when: next })} />
          <button type="button" className={styles.create} disabled={!when || busy} onClick={submit}>
            {busy ? t.creating : t.start}
            <ArrowUpRight aria-hidden="true" />
          </button>
        </div>
        {issue || error ? (
          <p role="alert" className={styles.note}>
            {issue || error}
          </p>
        ) : (
          placeId && (
            <div className={styles.note}>
              <Heart size={15} fill="currentColor" aria-hidden="true" />
              {placeLabel ? (
                <>
                  <span aria-hidden="true">+1</span>
                  <span className={styles.pickLabel} title={placeLabel}>
                    {placeLabel}
                  </span>
                </>
              ) : (
                <span aria-hidden="true">{t.pick}</span>
              )}
              <span className={styles.visuallyHidden}>{t.seeded}</span>
              <button
                type="button"
                aria-label={t.remove}
                onClick={() => change({ placeId: undefined })}
              >
                <X size={14} />
              </button>
            </div>
          )
        )}
      </div>
      <div className={styles.selector} data-leave="0" role="group" aria-label={t.occasion}>
        <svg
          className={styles.cat}
          aria-hidden="true"
          viewBox="-6 -6 112 112"
          style={{ left: `${SCENES.indexOf(scene) * 25}%` }}
        >
          <path
            d={CAT_HEAD}
            fill="#141311"
            stroke="#fffdf5"
            strokeWidth={10}
            paintOrder="stroke fill"
          />
          <path d={CAT_EYES} fill="#fffdf5" />
        </svg>
        {SCENES.map((key, index) => {
          const label = sceneTitle(key, locale) || t.custom;
          return (
            <button
              key={key}
              type="button"
              disabled={busy}
              aria-label={label}
              title={label}
              aria-pressed={scene === key}
              onClick={() => select(key)}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                e.preventDefault();
                const next =
                  (index + (e.key === 'ArrowRight' ? 1 : -1) + SCENES.length) % SCENES.length;
                e.currentTarget.parentElement!.querySelectorAll('button')[next].focus();
                select(SCENES[next]);
              }}
            >
              {key === 'custom' ? <Plus aria-hidden="true" /> : <span data-shot={key} />}
            </button>
          );
        })}
      </div>
    </section>
  );
}
