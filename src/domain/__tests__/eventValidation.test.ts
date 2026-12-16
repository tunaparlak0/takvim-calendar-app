import { makeEvent } from '@/test-utils/factories';
import { validateUserEvent } from '../eventValidation';

const YEAR = 2026;

describe('validateUserEvent', () => {
  test('a normal birthday is valid', () => {
    expect(validateUserEvent(makeEvent(), YEAR)).toBeNull();
  });

  test('name or title is required', () => {
    expect(validateUserEvent(makeEvent({ title: '  ' }), YEAR)).toBe('İsim gerekli.');
    expect(validateUserEvent(makeEvent({ kind: 'special', title: '' }), YEAR)).toBe('Başlık gerekli.');
  });

  test('31 April is not a date', () => {
    expect(validateUserEvent(makeEvent({ month: 4, day: 31 }), YEAR)).toBe('Bu tarih geçerli değil.');
  });

  test('29 February needs a leap birth year', () => {
    expect(validateUserEvent(makeEvent({ month: 2, day: 29, year: 2001 }), YEAR)).toBe('Bu tarih geçerli değil.');
    expect(validateUserEvent(makeEvent({ month: 2, day: 29, year: 2000 }), YEAR)).toBeNull();
    expect(validateUserEvent(makeEvent({ month: 2, day: 29, year: null }), YEAR)).toBeNull();
  });

  test('birth year cannot be in the future', () => {
    expect(validateUserEvent(makeEvent({ year: 2027 }), YEAR)).toBe('Doğum yılı gelecekte olamaz.');
    expect(validateUserEvent(makeEvent({ year: 1850 }), YEAR)).toBe('Doğum yılı geçerli değil.');
  });

  test('a one-time special day needs its year', () => {
    const once = makeEvent({ kind: 'special', title: 'Mezuniyet', repeat: 'once', year: null });
    expect(validateUserEvent(once, YEAR)).toBe('Bir kezlik gün için yıl gerekli.');
    expect(validateUserEvent({ ...once, year: 2027 }, YEAR)).toBeNull();
  });

  test('month and day must be in range', () => {
    expect(validateUserEvent(makeEvent({ month: 13 }), YEAR)).toBe('Bu tarih geçerli değil.');
    expect(validateUserEvent(makeEvent({ day: 0 }), YEAR)).toBe('Bu tarih geçerli değil.');
  });
});
