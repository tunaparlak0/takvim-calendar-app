import { onboardingResult } from '../onboarding';

test('a club and notifications allowed', () => {
  expect(onboardingResult({ team: 'gs', nationalTeam: false, notificationsGranted: true })).toEqual({
    team: 'gs',
    nationalTeam: false,
    matchesEnabled: true,
    notificationsEnabled: true,
    onboardingDone: true,
  });
});

test('"Şimdi değil" or a denied permission leaves notifications off', () => {
  expect(onboardingResult({ team: 'gs', nationalTeam: false, notificationsGranted: false }).notificationsEnabled).toBe(
    false,
  );
});

test('national team only still turns matches on', () => {
  expect(onboardingResult({ team: null, nationalTeam: true, notificationsGranted: true }).matchesEnabled).toBe(true);
});

test('no team and no national team turns matches off', () => {
  expect(onboardingResult({ team: null, nationalTeam: false, notificationsGranted: true }).matchesEnabled).toBe(false);
});
