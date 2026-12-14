// Demo journey for the Live Activity card on the landing page: EIP 5402 from
// Warszawa Centralna to Gdańsk Główny, followed by someone boarding at
// Działdowo. Shared by the server render and the in-browser animation, so
// both place the train the same way.
import { toMinutes } from './departures';

export interface Stop {
  /** Label under the route line. */
  label: string;
  /** Planned time at the stop, in minutes after midnight. */
  time: number;
}

// The five dots of the app's route line: origin, a stop half-way, your
// station, a stop half-way, destination.
export const stops: Stop[] = [
  { label: 'Warszawa C.', time: toMinutes('08:05') },
  { label: 'Ciechanów', time: toMinutes('09:01') },
  { label: 'Działdowo', time: toMinutes('09:34') },
  { label: 'Iława Gł.', time: toMinutes('10:02') },
  { label: 'Gdańsk Główny', time: toMinutes('11:42') },
];

/** Index of your station in [stops]. */
export const USER_STOP = 2;

// Six minutes before Działdowo, as in the design.
export const JOURNEY_START = toMinutes('09:36');
export const JOURNEY_DELAY = 8;

/** Minutes after the train pulls in before the demo starts over. */
export const JOURNEY_HOLD = 4;

export function journey(now: number, delay: number, en: boolean) {
  const last = stops.length - 1;
  const at = stops.map((s) => s.time + delay);

  // Fractional stop index: 2.5 is half-way between stops 2 and 3. The demo
  // ends with the train standing at your station.
  let index = 0;
  for (let i = 0; i < USER_STOP; i++) {
    if (now >= at[i]) index = i + Math.min(1, (now - at[i]) / (at[i + 1] - at[i]));
  }

  const left = at[USER_STOP] - now;
  const arriving = left <= 1;
  return {
    position: index / last, // 0…1 along the route line
    arriving,
    countdown: arriving ? (en ? 'Arriving' : 'Wjeżdża') : `${en ? 'in' : 'za'} ${left} min`,
    done: left <= -JOURNEY_HOLD,
  };
}
