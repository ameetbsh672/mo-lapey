import { router, usePreventRemove, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { fmt, type Strings } from './i18n';
import { parseMoney, parseNumber } from './pay';

/** Asks before something that cannot be undone. Alert has no web version, so the preview goes straight on. */
export function confirm(t: Strings, title: string, text: string | undefined, action: string, go: () => void) {
  if (process.env.EXPO_OS === 'web') return go();
  Alert.alert(title, text, [
    { text: t.cancel, style: 'cancel' },
    { text: action, style: 'destructive', onPress: go },
  ]);
}

/** Asks before unsaved typing is lost. Returns the way out after saving: back, or on to another screen. */
export function useLeaveGuard(t: Strings, dirty: boolean) {
  const [left, setLeft] = useState<'discarded' | 'saved' | { next: Href } | null>(null);
  usePreventRemove(dirty && left === null, ({ repeat }) =>
    confirm(t, t.discardAsk, undefined, t.discard, () => {
      setLeft('discarded');
      repeat();
    }),
  );
  // After the render that lifts the guard.
  useEffect(() => {
    if (left === 'saved') router.back();
    else if (left && typeof left === 'object') router.replace(left.next);
  }, [left]);
  return (next?: Href) => setLeft(next ? { next } : 'saved');
}

/** Error text for a typed number, or null when it is fine. */
export function numberError(t: Strings, text: string, a: number, b: number, optional = false) {
  if (optional && !text.trim()) return null;
  const n = parseNumber(text);
  return n !== null && n >= a && n <= b ? null : fmt(t.badNumber, { a, b });
}
export function moneyError(t: Strings, text: string, optional = false) {
  if (optional && !text.trim()) return null;
  return parseMoney(text) === null ? t.badMoney : null;
}
