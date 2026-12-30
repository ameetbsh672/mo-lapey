import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

import { isPhotoName, newId, type Photos, type State } from './pay';

export const photosSupported = true;
const folder = () => new Directory(Paths.document, 'payslips');
const fileFor = (name: string) => new File(folder(), name);
export const photoUri = (name: string) => fileFor(name).uri;

/** A temporary uri, or null when the user cancels or refuses the camera. */
export async function takePhoto(from: 'camera' | 'library'): Promise<string | null | 'refused'> {
  const options = { mediaTypes: ['images'], quality: 0.5 } satisfies ImagePicker.ImagePickerOptions;
  if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return 'refused';
  const result = await (from === 'camera' ? ImagePicker.launchCameraAsync(options) : ImagePicker.launchImageLibraryAsync(options));
  return result.canceled ? null : result.assets[0].uri;
}

/** Copies a picked photo into the app's own storage and returns its file name. */
export async function keepPhoto(uri: string) {
  folder().create({ intermediates: true, idempotent: true });
  const ext = /\.(png|webp|heic)$/i.exec(uri)?.[1].toLowerCase() ?? 'jpg';
  const name = `${newId()}.${ext}`;
  await new File(uri).copy(fileFor(name));
  return name;
}

export function deletePhoto(name: string | null) {
  if (!name) return;
  const file = fileFor(name);
  if (file.exists) file.delete();
}

/** Removes photos no payslip uses. Run at launch, before anything can be adding one. */
export function prunePhotos(s: State | null) {
  const used = new Set(s?.payslips.map((p) => p.photo));
  if (!folder().exists) return;
  for (const file of folder().list()) if (!used.has(file.name)) file.delete();
}

export async function readPhotos(s: State): Promise<Photos> {
  const photos: Photos = {};
  for (const { photo } of s.payslips) {
    if (photo && fileFor(photo).exists) photos[photo] = await fileFor(photo).base64();
  }
  return photos;
}

export async function writePhotos(photos: Photos) {
  folder().create({ intermediates: true, idempotent: true });
  for (const [name, body] of Object.entries(photos)) {
    if (!isPhotoName(name)) continue;
    const file = fileFor(name);
    file.create({ overwrite: true });
    await file.write(body, { encoding: 'base64' });
  }
}
