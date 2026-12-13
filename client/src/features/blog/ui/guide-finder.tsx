'use client';

import { useId, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { findGuides, type Guide } from '../lib/guide-search';
import styles from './journal.module.css';

// A plain list of real links stays accessible to keyboards without a custom combobox.
export function GuideFinder({ guides }: { guides: Guide[] }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const results = findGuides(guides, query);
  function clear() {
    setQuery('');
    input.current?.focus();
  }

  return (
    <search
      className={styles.finder}
      aria-label="City guides"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && query) {
          e.preventDefault();
          clear();
        }
      }}
    >
      <div className={styles.field}>
        <Search size={18} aria-hidden />
        <input
          type="search"
          aria-label="Search guides and places"
          aria-controls={id}
          ref={input}
          placeholder="Search guides and places"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button type="button" onClick={clear} aria-label="Clear search">
            <X aria-hidden size={16} />
          </button>
        )}
      </div>
      <div id={id} className={styles.results}>
        <span role="status">
          {query.trim() &&
            (results.length
              ? `${results.length} ${results.length === 1 ? 'guide' : 'guides'}`
              : 'No matches. Try a city or an activity.')}
        </span>
        {results.length > 0 && (
          <ul>
            {results.map(({ href, title, area }) => (
              <li key={href}>
                <Link href={href} prefetch={false}>
                  <span>
                    {area && <small>{area}</small>}
                    {title}
                  </span>
                  <ArrowUpRight size={17} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </search>
  );
}
