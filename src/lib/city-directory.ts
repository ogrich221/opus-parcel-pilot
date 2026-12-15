import cities from "cities.json";
import type { CityPoint } from "./travel";

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
let directory: Map<string, typeof cities> | undefined;
let countries: Map<string, string> | undefined;

export function resolveCity(query: string): CityPoint | null {
  const coordinates = query.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (coordinates) {
    const lat = Number(coordinates[1]),
      lng = Number(coordinates[2]);
    return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng, name: query } : null;
  }
  if (!directory || !countries) {
    directory = new Map();
    countries = new Map([
      ["uk", "GB"],
      ["usa", "US"],
      ["uae", "AE"],
    ]);
    const display = new Intl.DisplayNames(["en"], { type: "region" });
    for (const city of cities) {
      const name = normalize(city.name);
      const existing = directory.get(name) ?? [];
      existing.push(city);
      directory.set(name, existing);
      countries.set(normalize(city.country), city.country);
      countries.set(normalize(display.of(city.country) ?? city.country), city.country);
    }
  }
  const parts = query.split(",").map(normalize);
  const country = parts
    .slice(1)
    .map((part) => countries?.get(part))
    .find(Boolean);
  const name = parts[0] ?? "";
  const candidates = directory.get(name) ?? [];
  const matches = candidates.filter((city) => !country || city.country === country);
  // Ambiguous names must not silently become a different city.
  const unique = matches.filter(
    (city, i) =>
      matches.findIndex((other) => other.lat === city.lat && other.lng === city.lng) === i,
  );
  if (unique.length !== 1) return null;
  const city = unique[0];
  return city ? { name: query, lat: Number(city.lat), lng: Number(city.lng) } : null;
}
