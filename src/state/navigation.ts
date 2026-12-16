import { type Href, router } from 'expo-router';
import type { Occurrence } from '@/domain/types';

/** Where tapping an occurrence leads. */
export function hrefFor(o: Occurrence): Href {
  switch (o.kind) {
    case 'match':
      return { pathname: '/matches/[id]', params: { id: o.sourceId } };
    case 'birthday':
    case 'special':
      return { pathname: '/events/[id]', params: { id: o.sourceId } };
    case 'holiday':
    case 'wellKnown':
      return { pathname: '/days/[key]', params: { key: o.sourceId, date: o.date } };
  }
}

/** Back when there is history (a deep link on web may have none), home otherwise. */
export function goBack(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
