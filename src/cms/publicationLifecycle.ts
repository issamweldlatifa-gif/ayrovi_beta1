/** Extracted verbatim from the legacy Admin; shared, unchanged lifecycle/date rules. */
export function normalizeTimestamp(value: unknown, field: string): string {
  if (typeof value !== 'string') throw new Error(`Date invalide pour ${field}.`);
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})?$/.exec(value);
  if (!match) throw new Error(`Date invalide pour ${field}. Utilisez une date et une heure ISO 8601.`);

  const [, yearText, monthText, dayText, hourText, minuteText, secondText = '0', , timezone] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const timezoneValid = !timezone || timezone === 'Z' || (() => {
    const [offsetHour, offsetMinute] = timezone.slice(1).split(':').map(Number);
    return offsetHour <= 23 && offsetMinute <= 59;
  })();

  if (month < 1 || month > 12 || day < 1 || day > daysInMonth[month - 1]
      || hour > 23 || minute > 59 || second > 59 || !timezoneValid) {
    throw new Error(`Date invalide pour ${field}.`);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error(`Date invalide pour ${field}.`);
  return date.toISOString();
}

export function normalizePublicationLifecycle(resource: string, payload: Record<string, any>, existing?: Record<string, any>) {
  if (resource !== 'news') return;
  const status = String(payload.status ?? existing?.status ?? '');
  const publication = String(payload.published_at ?? existing?.published_at ?? '');
  const publicationTime = new Date(publication).getTime();
  const now = Date.now();
  if (status === 'SCHEDULED' && (!Number.isFinite(publicationTime) || publicationTime <= now)) {
    throw new Error('Pour programmer la publication, choisissez une date future. Pour publier immédiatement, utilisez le statut PUBLISHED.');
  }
  // PUBLISHED signifie explicitement «publier maintenant». Une date future avec ce statut
  // produisait auparavant une fausse pastille «Publié» tout en restant invisible au public.
  if (status === 'PUBLISHED' && Number.isFinite(publicationTime) && publicationTime > now) {
    payload.published_at = new Date(now).toISOString();
  }
}

