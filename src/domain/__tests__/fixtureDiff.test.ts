import { makeMatch } from '@/test-utils/factories';
import { badgeLabel, diffFixtures, isBadgeActive } from '../fixtureDiff';

const now = new Date('2026-12-16T07:00:00Z');

describe('diffFixtures', () => {
  test('changed kickoff', () => {
    const before = makeMatch({ id: '1', kickoff: '2026-12-19T16:00:00.000Z' });
    const after = { ...before, kickoff: '2026-12-19T17:00:00.000Z' };
    expect(diffFixtures([before], [after], now)).toEqual([
      { matchId: '1', kind: 'timeChanged', previousKickoff: '2026-12-19T16:00:00.000Z', kickoff: '2026-12-19T17:00:00.000Z' },
    ]);
  });

  test('confirmed time', () => {
    const before = makeMatch({ id: '1', kickoff: '2027-02-07T20:00:00.000Z', timeConfirmed: false });
    const after = { ...before, kickoff: '2027-02-07T17:00:00.000Z', timeConfirmed: true };
    expect(diffFixtures([before], [after], now)).toEqual([
      { matchId: '1', kind: 'timeConfirmed', previousKickoff: '2027-02-07T20:00:00.000Z', kickoff: '2027-02-07T17:00:00.000Z' },
    ]);
  });

  test('a placeholder time moving on the same day is not a change', () => {
    const before = makeMatch({ id: '1', kickoff: '2027-02-07T20:00:00.000Z', timeConfirmed: false });
    const after = { ...before, kickoff: '2027-02-07T17:00:00.000Z' };
    expect(diffFixtures([before], [after], now)).toEqual([]);
  });

  test('an unconfirmed match moving to another day is a change', () => {
    const before = makeMatch({ id: '1', kickoff: '2027-02-07T20:00:00.000Z', timeConfirmed: false });
    const after = { ...before, kickoff: '2027-02-08T20:00:00.000Z' };
    expect(diffFixtures([before], [after], now)).toEqual([
      { matchId: '1', kind: 'timeChanged', previousKickoff: '2027-02-07T20:00:00.000Z', kickoff: '2027-02-08T20:00:00.000Z' },
    ]);
  });

  test('unchanged matches give nothing', () => {
    const m = makeMatch({ id: '1' });
    expect(diffFixtures([m], [{ ...m }], now)).toEqual([]);
  });

  test('new and past matches ignored', () => {
    const fresh = makeMatch({ id: 'new' });
    const past = makeMatch({ id: 'past', kickoff: '2026-12-12T16:00:00.000Z' });
    expect(diffFixtures([past], [fresh, { ...past, kickoff: '2026-12-12T17:00:00.000Z' }], now)).toEqual([]);
  });
});

describe('badges', () => {
  test('badge lasts three days', () => {
    const changedAt = '2026-12-16T07:00:00.000Z';
    expect(isBadgeActive(changedAt, new Date('2026-12-18T07:00:00Z'))).toBe(true);
    expect(isBadgeActive(changedAt, new Date('2026-12-20T07:00:00Z'))).toBe(false);
  });

  test('labels', () => {
    expect(badgeLabel('timeChanged')).toBe('Saat değişti');
    expect(badgeLabel('timeConfirmed')).toBe('Saat belli oldu');
  });
});
