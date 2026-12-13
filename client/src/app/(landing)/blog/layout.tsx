import '@fontsource-variable/geist';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import { SiteFooter } from '@/features/landing/ui/site-footer';
import styles from '@/features/blog/ui/journal.module.css';

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.journal}>
      <div className={styles.page}>
        {children}
        <SiteFooter className={styles.footer} />
      </div>
    </div>
  );
}
