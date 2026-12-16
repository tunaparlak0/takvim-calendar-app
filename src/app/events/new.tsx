import { EventForm } from '@/components/EventForm';
import { Screen } from '@/components/Screen';
import { useAppData } from '@/state/AppDataProvider';
import { goBack } from '@/state/navigation';

export default function NewEvent() {
  const { saveEvent } = useAppData();
  return (
    <Screen title="Yeni etkinlik">
      <EventForm
        initial={null}
        onSubmit={async (e) => {
          await saveEvent(e);
          goBack();
        }}
      />
    </Screen>
  );
}
