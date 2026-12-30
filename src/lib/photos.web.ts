// The web preview has no place to keep photos.
import type { Photos, State } from './pay';

export const photosSupported = false;
export const photoUri = (name: string) => name;
export const takePhoto = async (_: 'camera' | 'library'): Promise<string | null | 'refused'> => null;
export const keepPhoto = async (uri: string) => uri;
export const deletePhoto = (_: string | null) => {};
export const prunePhotos = (_: State | null) => {};
export const readPhotos = async (_: State): Promise<Photos> => ({});
export const writePhotos = async (_: Photos) => {};
