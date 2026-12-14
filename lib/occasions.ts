// Gifting occasions used for reminder notifications.
//
// Hijri dates (Ramadan, both Eids) are APPROXIMATE: they depend on the moon sighting and
// can move by a day. Update this table each year (add the next year's rows, drop old ones).
// Dates are Kuwait calendar days in YYYY-MM-DD form.
export const OCCASION_IDS = ["ramadan_start", "eid_al_fitr", "eid_al_adha", "national_day", "graduation"] as const;
export type OccasionId = (typeof OCCASION_IDS)[number];

export const HIJRI_OCCASION_DATES: ReadonlyArray<{ id: OccasionId; date: string }> = [
  { id: "ramadan_start", date: "2027-02-08" },
  { id: "eid_al_fitr", date: "2027-03-10" },
  { id: "eid_al_adha", date: "2027-05-16" },
  { id: "ramadan_start", date: "2028-01-28" },
  { id: "eid_al_fitr", date: "2028-02-26" },
  { id: "eid_al_adha", date: "2028-05-05" },
];

// Same Gregorian day every year: Kuwait National Day and the start of graduation season.
export const FIXED_OCCASIONS: ReadonlyArray<{ id: OccasionId; monthDay: string }> = [
  { id: "national_day", monthDay: "02-25" },
  { id: "graduation", monthDay: "06-01" },
];

export const REMINDER_DAYS_BEFORE = 7;
const DAY_MS = 86_400_000;
const KUWAIT_OFFSET_MS = 3 * 3_600_000; // Kuwait is UTC+3 all year (no daylight saving).

/** The Kuwait calendar day of `now`, as UTC midnight milliseconds. */
function kuwaitDayStart(now: Date) {
  const local = new Date(now.getTime() + KUWAIT_OFFSET_MS);
  return Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
}

function allOccasionDates(years: number[]) {
  return [
    ...HIJRI_OCCASION_DATES,
    ...years.flatMap(year => FIXED_OCCASIONS.map(occasion => ({ id: occasion.id, date: `${year}-${occasion.monthDay}` }))),
  ];
}

/**
 * Occasions that are between 1 and REMINDER_DAYS_BEFORE days away (Kuwait time).
 * A window rather than an exact day, so a skipped cron run still catches up;
 * the dedupe key (occasion + year) keeps it to one reminder per user.
 */
export function upcomingOccasions(now: Date) {
  const today = kuwaitDayStart(now);
  const year = new Date(today).getUTCFullYear();
  return allOccasionDates([year, year + 1]).flatMap(occasion => {
    const daysUntil = Math.round((Date.parse(`${occasion.date}T00:00:00Z`) - today) / DAY_MS);
    if (daysUntil < 1 || daysUntil > REMINDER_DAYS_BEFORE) return [];
    return [{ id: occasion.id, date: occasion.date, daysUntil, dedupeKey: `occasion:${occasion.id}:${occasion.date.slice(0, 4)}` }];
  });
}
