import * as Calendar from 'expo-calendar';

import { parseDateFromText } from '@/lib/calendar/parseDate';

export async function ensureCalendarPermission() {
  const { status } = await Calendar.requestCalendarPermissionsAsync();
  return status === 'granted';
}

async function getWritableCalendarId() {
  const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const writable =
    calendars.find(
      (calendar) =>
        calendar.allowsModifications &&
        calendar.accessLevel === Calendar.CalendarAccessLevel.OWNER,
    ) ?? calendars.find((calendar) => calendar.allowsModifications);

  return writable?.id ?? null;
}

export async function addTaskToCalendar(taskText: string, noteTitle?: string) {
  const parsed = parseDateFromText(taskText);
  if (!parsed) {
    throw new Error('Nie znaleziono daty w zadaniu. Użyj np. 20.07.2026 lub 2026-07-20.');
  }

  const granted = await ensureCalendarPermission();
  if (!granted) {
    throw new Error('Brak dostępu do kalendarza. Zezwól w ustawieniach telefonu.');
  }

  const calendarId = await getWritableCalendarId();
  if (!calendarId) {
    throw new Error('Nie znaleziono kalendarza, do którego można dodać wydarzenie.');
  }

  const eventTitle = parsed.labelText || taskText.trim() || noteTitle || 'Przypomnienie z notatki';
  const startDate = parsed.date;
  const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);

  const eventId = await Calendar.createEventAsync(calendarId, {
    title: noteTitle ? `${eventTitle} · ${noteTitle}` : eventTitle,
    startDate,
    endDate,
    notes: taskText,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });

  return eventId;
}
