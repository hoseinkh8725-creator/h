import type { CalendarEvent, FreeSlot } from '../types';
import { addDays, diffDays, parseJalaliKey } from './jalali';

export function eventOccursOnDate(event: CalendarEvent, dateKey: string): boolean {
  if (event.date === dateKey) return true;
  if (event.recurrence === 'none') return false;

  const daysApart = diffDays(event.date, dateKey);
  if (daysApart < 0) return false;

  if (event.recurrence === 'daily') return true;
  if (event.recurrence === 'weekly') return daysApart % 7 === 0;
  if (event.recurrence === 'monthly') {
    const start = parseJalaliKey(event.date);
    const target = parseJalaliKey(dateKey);
    return start.jd === target.jd;
  }
  return false;
}

export function getEventsForDate(events: CalendarEvent[], dateKey: string): CalendarEvent[] {
  return events
    .filter((ev) => eventOccursOnDate(ev, dateKey))
    .sort((a, b) => a.startMinutes - b.startMinutes || a.endMinutes - b.endMinutes);
}

export function findConflicts(
  events: CalendarEvent[],
  dateKey: string,
  startMinutes: number,
  endMinutes: number,
  excludeEventId?: string
): CalendarEvent[] {
  return getEventsForDate(events, dateKey).filter((ev) => {
    if (excludeEventId && ev.id === excludeEventId) return false;
    return startMinutes < ev.endMinutes && endMinutes > ev.startMinutes;
  });
}

export function findFreeSlotsForDate(
  events: CalendarEvent[],
  dateKey: string,
  workStartMinutes: number,
  workEndMinutes: number,
  minDurationMinutes: number,
  excludeEventId?: string
): FreeSlot[] {
  const dayEvents = getEventsForDate(events, dateKey).filter(
    (ev) => !excludeEventId || ev.id !== excludeEventId
  );

  // Merge overlapping busy intervals clipped to [workStartMinutes, workEndMinutes]
  const busy: Array<{ start: number; end: number }> = [];
  for (const ev of dayEvents) {
    const s = Math.max(workStartMinutes, ev.startMinutes);
    const e = Math.min(workEndMinutes, ev.endMinutes);
    if (e <= s) continue;
    if (busy.length === 0 || s > busy[busy.length - 1].end) {
      busy.push({ start: s, end: e });
    } else {
      busy[busy.length - 1].end = Math.max(busy[busy.length - 1].end, e);
    }
  }

  const slots: FreeSlot[] = [];
  let cursor = workStartMinutes;

  for (const block of busy) {
    if (block.start - cursor >= minDurationMinutes) {
      slots.push({
        date: dateKey,
        startMinutes: cursor,
        endMinutes: block.start,
        durationMinutes: block.start - cursor,
      });
    }
    cursor = Math.max(cursor, block.end);
  }

  if (workEndMinutes - cursor >= minDurationMinutes) {
    slots.push({
      date: dateKey,
      startMinutes: cursor,
      endMinutes: workEndMinutes,
      durationMinutes: workEndMinutes - cursor,
    });
  }

  return slots;
}

export function suggestAlternativeSlots(
  events: CalendarEvent[],
  dateKey: string,
  preferredStart: number,
  durationMinutes: number,
  workStartMinutes: number,
  workEndMinutes: number,
  excludeEventId?: string
): FreeSlot[] {
  const rawSlots = findFreeSlotsForDate(
    events,
    dateKey,
    workStartMinutes,
    workEndMinutes,
    Math.max(30, durationMinutes),
    excludeEventId
  );

  const candidates: FreeSlot[] = [];
  for (const slot of rawSlots) {
    // Offer right before conflict if room exists
    if (slot.endMinutes <= preferredStart && slot.endMinutes - durationMinutes >= slot.startMinutes) {
      const s = slot.endMinutes - durationMinutes;
      candidates.push({
        date: dateKey,
        startMinutes: s,
        endMinutes: slot.endMinutes,
        durationMinutes,
      });
    }
    // Offer right after conflict if room exists
    if (slot.startMinutes >= preferredStart && slot.startMinutes + durationMinutes <= slot.endMinutes) {
      candidates.push({
        date: dateKey,
        startMinutes: slot.startMinutes,
        endMinutes: slot.startMinutes + durationMinutes,
        durationMinutes,
      });
    }
    // Otherwise offer start of slot
    if (
      candidates.every((c) => c.startMinutes !== slot.startMinutes) &&
      slot.startMinutes + durationMinutes <= slot.endMinutes
    ) {
      candidates.push({
        date: dateKey,
        startMinutes: slot.startMinutes,
        endMinutes: slot.startMinutes + durationMinutes,
        durationMinutes,
      });
    }
  }

  return candidates
    .sort(
      (a, b) =>
        Math.abs(a.startMinutes - preferredStart) -
        Math.abs(b.startMinutes - preferredStart)
    )
    .slice(0, 2);
}

export function getEventsInRange(
  events: CalendarEvent[],
  startKey: string,
  endKey: string
): Array<CalendarEvent & { instanceDate: string }> {
  const totalDays = Math.max(0, Math.min(365, diffDays(startKey, endKey)));
  const rows: Array<CalendarEvent & { instanceDate: string }> = [];

  for (let i = 0; i <= totalDays; i++) {
    const key = addDays(startKey, i);
    const dayEvents = getEventsForDate(events, key);
    for (const ev of dayEvents) {
      rows.push({ ...ev, instanceDate: key });
    }
  }
  return rows;
}
