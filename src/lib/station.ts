// The station's name from the API, or undefined when the station is unknown or
// the API doesn't answer in time.
export async function fetchStationName(apiBase: string, stationId: string): Promise<string | undefined> {
  try {
    const response = await fetch(`${apiBase.replace(/\/+$/, '')}/api/stations/${stationId}`, {
      signal: AbortSignal.timeout(3_000),
    });
    if (!response.ok) return undefined;
    const station = (await response.json()) as { name?: unknown } | null;
    return typeof station?.name === 'string' && station.name ? station.name : undefined;
  } catch {
    return undefined;
  }
}
