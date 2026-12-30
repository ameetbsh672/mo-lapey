import { fmt, formatDate } from '@/lib/i18n';
import { mayHaveBetterTerms } from '@/lib/pay';
import { CHECKED_ON } from '@/lib/rules';
import { useStore } from '@/lib/store';
import { Card, Txt } from './ui';

/** Says when the general minimum may not be the whole story. */
export function Coverage() {
  const { state, t } = useStore();
  const { job } = state;
  if (!job) return null;
  const text = job.employerType === 'public' ? t.publicNotice : mayHaveBetterTerms(job) ? t.betterTerms : null;
  return text ? (
    <Card tone="accentSoft">
      <Txt>{text}</Txt>
    </Card>
  ) : null;
}

/** Goes under every result that uses a rate. */
export function RatesFooter() {
  const { state, t } = useStore();
  return (
    <Txt kind="small" color="muted">
      {`${fmt(t.ratesChecked, { d: formatDate(state.lang, CHECKED_ON) })}. ${t.ministry}`}
    </Txt>
  );
}
