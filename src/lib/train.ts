// Shared by the train page's server render (Open Graph) and its client board.
// Mirrors RouteDetail / RouteStop from the backend's internal/pkp/types.go.

export interface RouteStop {
  name: string;
  // Sent only by newer backends; without it ?stacja= cannot match a stop.
  stationId?: string;
  plannedTime?: string;
  actualTime?: string;
  delayMin: number;
  // Planned time plus this stop's delay (ISO 8601).
  expectedAt?: string;
  isOrigin: boolean;
  isDestination: boolean;
}

export interface RouteDetail {
  trainNumber?: string;
  trainName?: string;
  carrier?: string;
  stops: RouteStop[];
  // At the last stop with a live (actual or forecast) time.
  delay: number;
  // Only "route" is a PKP report; zero alone does not mean on time.
  delaySource: 'route' | 'board' | 'unknown';
  delayStation?: string;
  // At the last stop actually passed; absent before departure.
  currentDelay?: number;
  currentDelayStop?: string;
  fetchedAt?: string;
  offline?: boolean;
}

export interface TrainHints {
  number?: string;
  direction?: string;
  stationId?: string;
}

export interface DelayReport {
  text: string;
  forecast?: string;
  live: boolean;
  late: boolean;
}

export const unavailableMessage = 'Ten kurs nie jest już dostępny. Link mógł wygasnąć albo jest nieprawidłowy.';

const digits = /^[0-9]{1,12}$/;
const isoDate = /^(\d{4})-(\d{2})-(\d{2})$/;
const numberHint = /^[\p{L}\p{N} .\-\/]{1,24}$/u;
const directionHint = /^[\p{L}\p{N} .,'()\-\/]{1,80}$/u;
const day = 86_400_000;
const maxReportAge = 5 * 60_000;

const warsawTime = new Intl.DateTimeFormat('pl-PL', {
  timeZone: 'Europe/Warsaw',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const warsawDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw' });

export function isTrainId(value: string | undefined): value is string {
  return Boolean(value && digits.test(value));
}

export function isOperatingDate(value: string | undefined): value is string {
  const match = value?.match(isoDate);
  if (!match) return false;
  const [, y, m, d] = match.map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return parsed.getUTCFullYear() === y && parsed.getUTCMonth() === m - 1 && parsed.getUTCDate() === d;
}

// A run from yesterday may still be under way after midnight; older ones are over.
export function isPastRun(date: string, now = new Date()): boolean {
  const today = Date.parse(warsawDay.format(now));
  return Date.parse(date) < today - day;
}

// The API rejects malformed IDs with 400 and unknown runs with 404. A 502 is
// a PKP or network failure, so it stays transient.
export function isMissingRun(status: number): boolean {
  return status === 400 || status === 404;
}

// The hints render on peronka.pl, so only plain train numbers and place names pass.
function readHint(value: string | null, pattern: RegExp): string | undefined {
  const text = value?.trim();
  return text && pattern.test(text) ? text : undefined;
}

export function readHints(params: URLSearchParams): TrainHints {
  const stationId = params.get('stacja') ?? undefined;
  return {
    number: readHint(params.get('nr'), numberHint),
    direction: readHint(params.get('kier'), directionHint),
    stationId: isTrainId(stationId) ? stationId : undefined,
  };
}

export function trainPath(scheduleId: string, orderId: string, date: string, hints: TrainHints = {}): string {
  const params = new URLSearchParams();
  if (hints.stationId) params.set('stacja', hints.stationId);
  if (hints.number) params.set('nr', hints.number);
  if (hints.direction) params.set('kier', hints.direction);
  const query = params.toString();
  return `/pociag/${scheduleId}/${orderId}/${date}/${query ? `?${query}` : ''}`;
}

// Hints stay out of the API request: the API reads the train's details from
// PKP, so the hints only fill gaps on this page.
export function trainApiUrl(apiBase: string, scheduleId: string, orderId: string, date: string): URL {
  return new URL(`${apiBase.replace(/\/+$/, '')}/api/train/${scheduleId}/${orderId}/${date}`);
}

export function isRouteDetail(value: unknown): value is RouteDetail {
  const route = value as RouteDetail | null;
  return Boolean(route && Array.isArray(route.stops) && typeof route.delay === 'number');
}

export function trainLabel(route: RouteDetail | undefined, hints: TrainHints): string | undefined {
  return route?.trainNumber || hints.number;
}

export function trainDetails(route: RouteDetail, hints: TrainHints): string {
  return [
    route.trainName,
    route.carrier,
    relation(route) ?? (hints.direction && `→ ${hints.direction}`),
  ].filter(Boolean).join(' · ');
}

export function relation(route: RouteDetail): string | undefined {
  const first = route.stops[0]?.name;
  const last = route.stops.at(-1)?.name;
  return first && last ? `${first} → ${last}` : undefined;
}

export function highlightedStop(route: RouteDetail, stationId: string | undefined): RouteStop | undefined {
  return stationId ? route.stops.find((stop) => stop.stationId === stationId) : undefined;
}

// "Przyjazd do Kutno: 14:17 (+12 min)" for the recipient's station.
export function stopSummary(route: RouteDetail, stationId: string | undefined): string | undefined {
  const stop = highlightedStop(route, stationId);
  if (!stop?.plannedTime) return undefined;
  const time = stop.delayMin > 0 && stop.actualTime
    ? `${stop.actualTime} (+${stop.delayMin} min)`
    : stop.plannedTime;
  return `${stop.isOrigin ? 'Odjazd z' : 'Przyjazd do'} ${stop.name}: ${time}`;
}

export function checkedAt(route: RouteDetail): string | undefined {
  const fetched = route.fetchedAt ? new Date(route.fetchedAt) : undefined;
  return fetched && !Number.isNaN(+fetched) ? warsawTime.format(fetched) : undefined;
}

// The delay where the train is now, not the forecast for its last reported stop.
function currentDelay(route: RouteDetail): { minutes: number; stop?: string } | undefined {
  return typeof route.currentDelay === 'number'
    ? { minutes: route.currentDelay, stop: route.currentDelayStop }
    : undefined;
}

function delayText(minutes: number): string {
  return minutes > 0 ? `opóźnienie +${minutes} min` : 'zgodnie z rozkładem';
}

// Like the app, a report older than five minutes or rebuilt offline is not live.
export function delayReport(route: RouteDetail, now = new Date()): DelayReport {
  if (route.delaySource === 'board') {
    return { text: `Brak danych na żywo · tablica odjazdów podawała +${route.delay} min`, live: false, late: false };
  }
  if (route.delaySource !== 'route') {
    return { text: 'Brak danych na żywo · rozkład jazdy', live: false, late: false };
  }
  const fetched = route.fetchedAt ? Date.parse(route.fetchedAt) : NaN;
  const live = !route.offline && +now - fetched <= maxReportAge;
  const current = currentDelay(route);
  const forecast = route.delayStation && route.delay !== current?.minutes
    ? `Prognoza przyjazdu do ${route.delayStation}: ${delayText(route.delay)}`
    : undefined;
  if (!current) {
    return { text: live ? 'Pociąg jeszcze nie wyruszył' : 'Brak aktualnych danych o opóźnieniu', forecast, live, late: false };
  }
  const status = `${delayText(current.minutes)}${current.stop ? ` · stan przy ${current.stop}` : ''}`;
  return {
    text: live ? `${status[0].toUpperCase()}${status.slice(1)}` : `Ostatnie znane: ${status}`,
    forecast,
    live,
    late: current.minutes > 0,
  };
}

export function shareTitle(route: RouteDetail | undefined, hints: TrainHints): string {
  const label = trainLabel(route, hints) ?? 'Pociąg';
  const way = route ? relation(route) : hints.direction && `→ ${hints.direction}`;
  return way ? `${label} ${way}` : label;
}

export function shareDescription(route: RouteDetail | undefined, hints: TrainHints): string {
  if (!route) return 'Trasa i opóźnienie tego pociągu na żywo w Peronce.';
  const report = delayReport(route);
  const checked = checkedAt(route);
  return [
    stopSummary(route, hints.stationId),
    report.text,
    report.forecast,
    checked && route.delaySource === 'route' ? `stan na ${checked}` : undefined,
  ].filter(Boolean).join(' · ');
}
