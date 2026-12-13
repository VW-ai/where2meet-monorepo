import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { planHref, type PlanSeed } from '@/features/landing/model/plan-seed';
import { CAT_HEAD, CAT_EYES } from '@/features/portal/lib/cat-paths';
import styles from './journal.module.css';

export function JournalHeader({ seed = {} }: { seed?: PlanSeed }) {
  return (
    <header className={styles.header}>
      <Link href="/" aria-label="Where2Meet home" className={styles.brand}>
        <svg aria-hidden="true" viewBox="0 0 100 100" width="28" height="28">
          <path fillRule="evenodd" fill="currentColor" d={CAT_HEAD + CAT_EYES} />
        </svg>
        where2meet
      </Link>
      <Link href={planHref(seed)} className={styles.start}>
        Start a plan <ArrowUpRight aria-hidden size={16} />
      </Link>
    </header>
  );
}

export function PlanCta({ heading, seed = {} }: { heading: string; seed?: PlanSeed }) {
  return (
    <aside className={styles.cta}>
      <h2>{heading}</h2>
      <Link href={planHref(seed)} className={styles.start}>
        Start a plan <ArrowUpRight aria-hidden size={17} />
      </Link>
    </aside>
  );
}

export function PlanLink({ label, seed }: { label: string; seed: PlanSeed }) {
  return (
    <Link href={planHref(seed)} className={styles.planLink}>
      <span>{label}</span>
      <ArrowUpRight size={17} aria-hidden />
    </Link>
  );
}
