import type { ClubKey } from '@shared/contract';
import type { Settings } from './types';

export interface OnboardingChoice {
  team: ClubKey | null;
  nationalTeam: boolean;
  /** Whether the system granted notification permission ("Şimdi değil" counts as no). */
  notificationsGranted: boolean;
}

/** The settings saved when the first-launch flow finishes (spec 3.1). */
export function onboardingResult(choice: OnboardingChoice): Partial<Settings> {
  return {
    team: choice.team,
    nationalTeam: choice.nationalTeam,
    matchesEnabled: choice.team !== null || choice.nationalTeam,
    notificationsEnabled: choice.notificationsGranted,
    onboardingDone: true,
  };
}
