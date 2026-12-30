import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import type { Strings } from './i18n';
import { makeBackup, readBackup, toKey, type State } from './pay';
import { readPhotos } from './photos';
import { reportHtml } from './report';

export async function shareReport(t: Strings, s: State) {
  // A4, in points.
  const { uri } = await Print.printToFileAsync({ html: reportHtml(t, s), width: 595, height: 842 });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: t.exportPdf });
}

export async function shareBackup(t: Strings, s: State) {
  const file = new File(Paths.cache, `mo-lapey-${toKey(new Date())}.json`);
  file.create({ overwrite: true });
  await file.write(makeBackup(s, await readPhotos(s)));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: t.saveBackup });
}

/** null when the user closes the picker. Throws when the file is not a valid backup. */
export async function pickBackup() {
  const picked = await File.pickFileAsync({ mimeTypes: ['*/*'] });
  return picked.canceled ? null : readBackup(await picked.result.text());
}
