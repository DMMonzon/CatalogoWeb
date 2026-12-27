import { DayKey, DaySchedule, WeeklySchedule } from '../types';

export interface OrderedDayMeta {
  key: DayKey;
  label: string;
  short: string;
}

export const ORDERED_DAYS: OrderedDayMeta[] = [
  { key: 1, label: 'Lunes', short: 'Lun' },
  { key: 2, label: 'Martes', short: 'Mar' },
  { key: 3, label: 'Miércoles', short: 'Mié' },
  { key: 4, label: 'Jueves', short: 'Jue' },
  { key: 5, label: 'Viernes', short: 'Vie' },
  { key: 6, label: 'Sábado', short: 'Sáb' },
  { key: 0, label: 'Domingo', short: 'Dom' },
];

export const DEFAULT_WEEKLY_SCHEDULE: WeeklySchedule = {
  1: { enabled: true, open: '09:00', close: '19:00' },
  2: { enabled: true, open: '09:00', close: '19:00' },
  3: { enabled: true, open: '09:00', close: '19:00' },
  4: { enabled: true, open: '09:00', close: '19:00' },
  5: { enabled: true, open: '09:00', close: '19:00' },
  6: { enabled: true, open: '09:30', close: '13:30' },
  0: { enabled: false, open: '10:00', close: '14:00' },
};

function parseMinutes(hhmm?: string): number | null {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function getDayIntervals(day: DaySchedule): Array<{ start: number; end: number; closeStr: string; openStr: string }> {
  if (!day.enabled) return [];
  const intervals: Array<{ start: number; end: number; closeStr: string; openStr: string }> = [];

  const s1 = parseMinutes(day.open);
  const e1 = parseMinutes(day.close);
  if (s1 !== null && e1 !== null && e1 !== s1) {
    intervals.push({
      start: s1,
      end: e1 > s1 ? e1 : e1 + 24 * 60,
      openStr: day.open,
      closeStr: day.close,
    });
  }

  if (day.secondShift) {
    const s2 = parseMinutes(day.open2);
    const e2 = parseMinutes(day.close2);
    if (s2 !== null && e2 !== null && e2 !== s2) {
      intervals.push({
        start: s2,
        end: e2 > s2 ? e2 : e2 + 24 * 60,
        openStr: day.open2 ?? '',
        closeStr: day.close2 ?? '',
      });
    }
  }

  return intervals.sort((a, b) => a.start - b.start);
}

export interface ComputedOpenStatus {
  isOpen: boolean;
  label: string;
  detail: string;
}

export function getStoreOpenStatus(
  schedule: WeeklySchedule | undefined,
  now: Date = new Date()
): ComputedOpenStatus {
  const safeSchedule = schedule ?? DEFAULT_WEEKLY_SCHEDULE;
  const todayKey = now.getDay() as DayKey;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  // Check if still open from yesterday's overnight shift
  const yesterdayKey = ((todayKey + 6) % 7) as DayKey;
  const yesterdayIntervals = getDayIntervals(safeSchedule[yesterdayKey]);
  for (const interval of yesterdayIntervals) {
    if (interval.end > 24 * 60 && nowMinutes + 24 * 60 < interval.end) {
      return {
        isOpen: true,
        label: 'Abierto ahora',
        detail: `Cierra a las ${interval.closeStr} hs`,
      };
    }
  }

  // Check today's intervals
  const todayIntervals = getDayIntervals(safeSchedule[todayKey]);
  for (const interval of todayIntervals) {
    if (nowMinutes >= interval.start && nowMinutes < interval.end) {
      return {
        isOpen: true,
        label: 'Abierto ahora',
        detail: `Cierra a las ${interval.closeStr} hs`,
      };
    }
  }

  // Not open right now — find next opening slot (later today or upcoming days)
  const upcomingToday = todayIntervals.find((i) => i.start > nowMinutes);
  if (upcomingToday) {
    return {
      isOpen: false,
      label: 'Cerrado',
      detail: `Abre hoy ${upcomingToday.openStr} hs`,
    };
  }

  for (let offset = 1; offset <= 7; offset += 1) {
    const checkKey = ((todayKey + offset) % 7) as DayKey;
    const intervals = getDayIntervals(safeSchedule[checkKey]);
    if (intervals.length > 0) {
      const dayMeta = ORDERED_DAYS.find((d) => d.key === checkKey);
      const dayPrefix = offset === 1 ? 'mañana' : dayMeta?.short ?? '';
      return {
        isOpen: false,
        label: 'Cerrado',
        detail: `Abre ${dayPrefix} ${intervals[0].openStr} hs`,
      };
    }
  }

  return {
    isOpen: false,
    label: 'Cerrado',
    detail: 'Sin horarios activos',
  };
}

function formatHourShort(hhmm: string): string {
  const [h, m] = hhmm.split(':');
  const hourNum = parseInt(h, 10);
  if (Number.isNaN(hourNum)) return hhmm;
  return m === '00' ? `${hourNum}` : `${hourNum}:${m}`;
}

function describeDayHours(day: DaySchedule): string {
  const base = `${formatHourShort(day.open)} a ${formatHourShort(day.close)}`;
  if (day.secondShift && day.open2 && day.close2) {
    return `${base} y ${formatHourShort(day.open2)} a ${formatHourShort(day.close2)}`;
  }
  return base;
}

/**
 * Generates a compact human-readable summary for the storefront banner
 * e.g. "Lun a Vie 8 a 18 hs · Sáb 9 a 13 hs"
 */
export function formatScheduleSummary(schedule: WeeklySchedule | undefined): string {
  const safe = schedule ?? DEFAULT_WEEKLY_SCHEDULE;
  const groups: Array<{ days: string[]; signature: string }> = [];

  for (const dayMeta of ORDERED_DAYS) {
    const day = safe[dayMeta.key];
    if (!day?.enabled) continue;
    const signature = describeDayHours(day);
    const last = groups[groups.length - 1];
    if (last && last.signature === signature) {
      last.days.push(dayMeta.short);
    } else {
      groups.push({ days: [dayMeta.short], signature });
    }
  }

  if (groups.length === 0) return 'Horarios a confirmar';

  return groups
    .slice(0, 2)
    .map((group) => {
      const dayRange =
        group.days.length >= 3
          ? `${group.days[0]} a ${group.days[group.days.length - 1]}`
          : group.days.join(' y ');
      return `${dayRange} ${group.signature} hs`;
    })
    .join(' · ');
}
