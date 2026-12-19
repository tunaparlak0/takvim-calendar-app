import { useLocalSearchParams } from 'expo-router';
import { EventForm } from '@/components/EventForm';
import { Screen } from '@/components/Screen';
import { useAppData } from '@/state/AppDataProvider';
import { isLocalDate } from '@/domain/dates';
import { goBack } from '@/state/navigation';

export default function NewEvent() {
  const { saveEvent } = useAppData();
  // Opened from a day in the calendar: /events/new?date=2026-12-24
  const { date } = useLocalSearchParams<{ date?: string }>();
  return (
    <Screen title="Yeni etkinlik">
      <EventForm
        initial={null}
        initialDate={date && isLocalDate(date) ? date : null}
        onSubmit={async (e) => {
          await saveEvent(e);
          goBack();
        }}
      />
    </Screen>
  );
}
