import { createContext, useContext } from 'react';
import type { Language } from '../engine/types';
import type { Params, StringKey } from './strings';

export interface I18n {
  lang: Language;
  t: (key: StringKey, params?: Params) => string;
}

export const I18nContext = createContext<I18n | null>(null);

export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n needs an I18nContext provider');
  return value;
}
