export function travelMetrics(totalKm: number | null | undefined, percentage: number) {
  const progress = Math.max(0, Math.min(100, Number.isFinite(percentage) ? percentage : 0));
  if (totalKm == null || !Number.isFinite(totalKm) || totalKm < 0)
    return { progress, travelled: null, remaining: null };
  const travelled = Math.round(totalKm * progress) / 100;
  return { progress, travelled, remaining: Math.round((totalKm - travelled) * 100) / 100 };
}

export function connectingCities(value: string) {
  return value
    .split(/\n|;/)
    .map((city) => city.trim())
    .filter(Boolean)
    .slice(0, 20);
}

export type CityPoint = { lat: number; lng: number; name: string };

export function routePosition(points: CityPoint[], fraction: number): CityPoint | null {
  const first = points[0];
  if (!first) return null;
  if (points.length === 1) return first;
  const lengths = points.slice(1).map((point, i) => {
    const previous = points[i];
    if (!previous) return 0;
    return Math.hypot(
      point.lat - previous.lat,
      (point.lng - previous.lng) * Math.cos(((point.lat + previous.lat) * Math.PI) / 360),
    );
  });
  const total = lengths.reduce((a, b) => a + b, 0);
  let distance = total * Math.max(0, Math.min(1, fraction));
  for (let i = 0; i < lengths.length; i++) {
    const length = lengths[i] ?? 0;
    const start = points[i];
    const end = points[i + 1];
    if (!start || !end) continue;
    if (distance <= length || i === lengths.length - 1) {
      const t = length ? distance / length : 0;
      return {
        name: end.name,
        lat: start.lat + (end.lat - start.lat) * t,
        lng: start.lng + (end.lng - start.lng) * t,
      };
    }
    distance -= length;
  }
  return first;
}
