import { themeFontVariables } from '@/features/nyc-map/ui/fonts';

export default function OffTheMapLayout({ children }: { children: React.ReactNode }) {
  return <div className={themeFontVariables}>{children}</div>;
}
