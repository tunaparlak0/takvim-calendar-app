const VOWELS = 'aeıioöuü';

// Genitive suffix vowel by the last vowel of the word (Turkish vowel harmony).
const SUFFIX_VOWEL: Record<string, string> = {
  a: 'ı',
  ı: 'ı',
  e: 'i',
  i: 'i',
  o: 'u',
  u: 'u',
  ö: 'ü',
  ü: 'ü',
};

/** Possessive form of a person's name: "Ayşe'nin", "Can'ın". */
export function genitive(name: string): string {
  const trimmed = name.trim();
  const lower = trimmed.toLocaleLowerCase('tr');
  const letters = [...lower];
  const lastVowel = [...letters].reverse().find((ch) => VOWELS.includes(ch)) ?? 'e';
  const endsWithVowel = VOWELS.includes(letters[letters.length - 1] ?? '');
  return `${trimmed}'${endsWithVowel ? 'n' : ''}${SUFFIX_VOWEL[lastVowel]}n`;
}

/** "Bugün", "Yarın" or "16 gün". */
export function countdownLabel(days: number): string {
  if (days === 0) return 'Bugün';
  if (days === 1) return 'Yarın';
  return `${days} gün`;
}
