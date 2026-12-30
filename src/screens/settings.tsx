import { router } from 'expo-router';
import { Alert, Linking } from 'react-native';

import { LanguageChoice } from '@/components/language-choice';
import { RatesFooter } from '@/components/notices';
import { Screen } from '@/components/screen';
import { Btn, Card, ListItem, Row, Txt } from '@/components/ui';
import { pickBackup, shareBackup } from '@/lib/files';
import { confirm } from '@/lib/forms';
import { fmt, formatDate, formatMoney } from '@/lib/i18n';
import { emptyState } from '@/lib/pay';
import { deletePhoto, writePhotos } from '@/lib/photos';
import { ACT_URL, MINIMUM_WAGES } from '@/lib/rules';
import { useStore } from '@/lib/store';

const newest = (a: { effectiveDate: string }, b: { effectiveDate: string }) => b.effectiveDate.localeCompare(a.effectiveDate);

export function SettingsScreen() {
  const { state, t, update } = useStore();
  const from = (d: string) => fmt(t.fromDate, { d: formatDate(state.lang, d) });

  const save = () => shareBackup(t, state).catch(() => Alert.alert(t.failed));
  const restore = async () => {
    let next: Awaited<ReturnType<typeof pickBackup>>;
    try {
      next = await pickBackup();
    } catch {
      Alert.alert(t.badBackup);
      return;
    }
    if (!next) return;
    const { state: restored, photos } = next;
    confirm(t, t.restoreAsk, t.restoreAskText, t.replace, () => {
      writePhotos(photos).then(
        () => {
          update(() => restored);
          Alert.alert(t.restored);
        },
        () => Alert.alert(t.failed),
      );
    });
  };
  const erase = () =>
    confirm(t, t.eraseAsk, t.cannotUndo, t.delete, () => {
      state.payslips.forEach((p) => deletePhoto(p.photo));
      update((s) => emptyState(s.lang));
    });

  return (
    <Screen title={t.tabSettings}>
      <Card>
        <Txt kind="heading">{t.jobTitle}</Txt>
        {state.job && (
          <Txt color="muted">{[state.job.employer, from(state.job.startDate)].filter(Boolean).join(' · ')}</Txt>
        )}
        <Btn label={t.edit} icon="edit" onPress={() => router.push('/job')} />
      </Card>
      <Card>
        <Txt kind="heading">{t.payChanges}</Txt>
        {[...state.payRates].sort(newest).map((r) => (
          <ListItem
            key={r.id}
            title={formatMoney(r.basicCents)}
            detail={from(r.effectiveDate)}
            onPress={() => router.push({ pathname: '/rate-form', params: { kind: 'pay', id: r.id } })}
          />
        ))}
        <Btn label={t.addPayChange} icon="add" onPress={() => router.push({ pathname: '/rate-form', params: { kind: 'pay' } })} />
      </Card>
      <Card>
        <Txt kind="heading">{t.wages}</Txt>
        <Txt kind="small" color="muted">{t.wagesHint}</Txt>
        {[...state.wages].sort(newest).map((w) => (
          <ListItem
            key={w.id}
            title={formatMoney(w.cents)}
            detail={[from(w.effectiveDate), w.source].filter(Boolean).join(' · ')}
            onPress={() => router.push({ pathname: '/rate-form', params: { kind: 'wage', id: w.id } })}
          />
        ))}
        {[...MINIMUM_WAGES].sort(newest).map((w) => (
          <Row key={w.id} label={`${from(w.effectiveDate)} · ${w.source}`} value={formatMoney(w.cents)} />
        ))}
        <Btn label={t.addWage} icon="add" onPress={() => router.push({ pathname: '/rate-form', params: { kind: 'wage' } })} />
      </Card>
      <Card>
        <Txt kind="heading">{t.language}</Txt>
        <LanguageChoice />
      </Card>
      <Card>
        <Txt kind="heading">{t.backup}</Txt>
        <Txt color="muted">{t.backupHint}</Txt>
        <Btn label={t.saveBackup} icon="save" onPress={save} />
        <Btn label={t.restore} icon="upload_file" onPress={restore} />
      </Card>
      <Btn kind="danger" label={t.erase} onPress={erase} />
      <Btn label={t.openAct} icon="open_in_new" onPress={() => Linking.openURL(ACT_URL).catch(() => Alert.alert(t.failed))} />
      <Txt kind="small" color="muted">{t.about}</Txt>
      <RatesFooter />
    </Screen>
  );
}
