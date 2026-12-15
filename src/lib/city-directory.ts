import type { CityPoint } from "./travel";
type City = [name: string, country: string, lat: number, lng: number];
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const aliases: Record<string, string> = { "new york": "new york city" };
const cityName = (query: string) => {
  const name = normalize(query.split(",")[0] ?? "");
  return aliases[name] ?? name;
};
const prefix = (query: string) =>
  Array.from(cityName(query).slice(0, 2))
    .map((char) => char.charCodeAt(0).toString(16))
    .join("-");
const countryCodes = [
  "AD",
  "AE",
  "AF",
  "AG",
  "AI",
  "AL",
  "AM",
  "AO",
  "AR",
  "AS",
  "AT",
  "AU",
  "AW",
  "AX",
  "AZ",
  "BA",
  "BB",
  "BD",
  "BE",
  "BF",
  "BG",
  "BH",
  "BI",
  "BJ",
  "BL",
  "BM",
  "BN",
  "BO",
  "BQ",
  "BR",
  "BS",
  "BT",
  "BW",
  "BY",
  "BZ",
  "CA",
  "CC",
  "CD",
  "CF",
  "CG",
  "CH",
  "CI",
  "CK",
  "CL",
  "CM",
  "CN",
  "CO",
  "CR",
  "CU",
  "CV",
  "CW",
  "CX",
  "CY",
  "CZ",
  "DE",
  "DJ",
  "DK",
  "DM",
  "DO",
  "DZ",
  "EC",
  "EE",
  "EG",
  "EH",
  "ER",
  "ES",
  "ET",
  "FI",
  "FJ",
  "FK",
  "FM",
  "FO",
  "FR",
  "GA",
  "GB",
  "GD",
  "GE",
  "GF",
  "GG",
  "GH",
  "GI",
  "GL",
  "GM",
  "GN",
  "GP",
  "GQ",
  "GR",
  "GS",
  "GT",
  "GU",
  "GW",
  "GY",
  "HK",
  "HN",
  "HR",
  "HT",
  "HU",
  "ID",
  "IE",
  "IL",
  "IM",
  "IN",
  "IO",
  "IQ",
  "IR",
  "IS",
  "IT",
  "JE",
  "JM",
  "JO",
  "JP",
  "KE",
  "KG",
  "KH",
  "KI",
  "KM",
  "KN",
  "KP",
  "KR",
  "KW",
  "KY",
  "KZ",
  "LA",
  "LB",
  "LC",
  "LI",
  "LK",
  "LR",
  "LS",
  "LT",
  "LU",
  "LV",
  "LY",
  "MA",
  "MC",
  "MD",
  "ME",
  "MF",
  "MG",
  "MH",
  "MK",
  "ML",
  "MM",
  "MN",
  "MO",
  "MP",
  "MQ",
  "MR",
  "MS",
  "MT",
  "MU",
  "MV",
  "MW",
  "MX",
  "MY",
  "MZ",
  "NA",
  "NC",
  "NE",
  "NF",
  "NG",
  "NI",
  "NL",
  "NO",
  "NP",
  "NR",
  "NU",
  "NZ",
  "OM",
  "PA",
  "PE",
  "PF",
  "PG",
  "PH",
  "PK",
  "PL",
  "PM",
  "PN",
  "PR",
  "PS",
  "PT",
  "PW",
  "PY",
  "QA",
  "RE",
  "RO",
  "RS",
  "RU",
  "RW",
  "SA",
  "SB",
  "SC",
  "SD",
  "SE",
  "SG",
  "SH",
  "SI",
  "SJ",
  "SK",
  "SL",
  "SM",
  "SN",
  "SO",
  "SR",
  "SS",
  "ST",
  "SV",
  "SX",
  "SY",
  "SZ",
  "TC",
  "TD",
  "TF",
  "TG",
  "TH",
  "TJ",
  "TK",
  "TL",
  "TM",
  "TN",
  "TO",
  "TR",
  "TT",
  "TV",
  "TW",
  "TZ",
  "UA",
  "UG",
  "US",
  "UY",
  "UZ",
  "VA",
  "VC",
  "VE",
  "VG",
  "VI",
  "VN",
  "VU",
  "WF",
  "WS",
  "XK",
  "YE",
  "YT",
  "ZA",
  "ZM",
  "ZW",
];
let directory: Map<string, City[]> | undefined;
let countries: Map<string, string> | undefined;
const loads = new Map<string, Promise<void>>();

export function registerCities(rows: City[]) {
  if (!directory) directory = new Map();
  for (const city of rows) {
    const name = normalize(city[0]);
    const existing = directory.get(name) ?? [];
    existing.push(city);
    directory.set(name, existing);
  }
}

export async function loadCityDirectory(queries: string[]) {
  await Promise.all(
    [...new Set(queries.map(prefix).filter(Boolean))].map((key) => {
      let pending = loads.get(key);
      if (!pending) {
        pending = fetch(`/city-data/${key}.json`)
          .then(async (response) => {
            if (!response.ok) {
              if (response.status === 404) return;
              throw new Error("City directory unavailable");
            }
            registerCities((await response.json()) as City[]);
          })
          .catch((error: unknown) => {
            loads.delete(key);
            throw error;
          });
        loads.set(key, pending);
      }
      return pending;
    }),
  );
}

export function resolveCity(query: string): CityPoint | null {
  const coordinates = query.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (coordinates) {
    const lat = Number(coordinates[1]),
      lng = Number(coordinates[2]);
    return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng, name: query } : null;
  }
  if (!countries) {
    countries = new Map([
      ["uk", "GB"],
      ["usa", "US"],
      ["uae", "AE"],
    ]);
    const display = new Intl.DisplayNames(["en"], { type: "region" });
    for (const code of countryCodes) {
      countries.set(normalize(code), code);
      countries.set(normalize(display.of(code) ?? code), code);
    }
  }
  const parts = query.split(",").map(normalize);
  const country = parts
    .slice(1)
    .map((part) => countries?.get(part))
    .find(Boolean);
  const matches = (directory?.get(cityName(query)) ?? []).filter(
    (city) => !country || city[1] === country,
  );
  const unique = matches.filter(
    (city, i) => matches.findIndex((other) => other[2] === city[2] && other[3] === city[3]) === i,
  );
  if (unique.length !== 1) return null;
  const city = unique[0];
  return city ? { name: query, lat: city[2], lng: city[3] } : null;
}
