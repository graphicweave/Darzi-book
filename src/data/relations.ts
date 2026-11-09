import type { Relation } from '../types';

export const RELATION_KEYS: Relation[] = [
  'wife', 'husband', 'son', 'daughter', 'father', 'mother', 'brother', 'sister', 'other',
];

export const RELATION_ICONS: Record<Relation, string> = {
  self: '👤',
  wife: '👩', husband: '👨', son: '👦', daughter: '👧',
  father: '👴', mother: '👵', brother: '🧑', sister: '👩', other: '👤',
};
