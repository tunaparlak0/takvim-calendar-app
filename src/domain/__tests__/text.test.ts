import { countdownLabel, genitive } from '../text';

describe('genitive', () => {
  test.each([
    ['Ayşe', "Ayşe'nin"],
    ['Can', "Can'ın"],
    ['Mert', "Mert'in"],
    ['Doğu', "Doğu'nun"],
    ['Gül', "Gül'ün"],
    ['Işık', "Işık'ın"],
    ['İrem', "İrem'in"],
    ['Selin', "Selin'in"],
    ['Burcu', "Burcu'nun"],
    ['Ali Rıza', "Ali Rıza'nın"],
  ])('%s → %s', (name, expected) => {
    expect(genitive(name)).toBe(expected);
  });

  test('trims surrounding spaces', () => {
    expect(genitive('  Ayşe ')).toBe("Ayşe'nin");
  });
});

describe('countdownLabel', () => {
  test('today, tomorrow and later days', () => {
    expect(countdownLabel(0)).toBe('Bugün');
    expect(countdownLabel(1)).toBe('Yarın');
    expect(countdownLabel(16)).toBe('16 gün');
  });
});
