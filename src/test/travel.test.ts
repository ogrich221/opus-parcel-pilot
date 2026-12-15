import { describe, expect, it } from "vitest";
import { travelMetrics, connectingCities, routePosition } from "@/lib/travel";
import { registerCities, resolveCity } from "@/lib/city-directory";

describe("travel distance and progress", () => {
  it("recalculates kilometres when percentage changes", () => {
    expect(travelMetrics(1000, 25)).toEqual({ progress: 25, travelled: 250, remaining: 750 });
    expect(travelMetrics(1000, 60)).toEqual({ progress: 60, travelled: 600, remaining: 400 });
  });
  it("recalculates kilometres when total distance changes", () => {
    expect(travelMetrics(2000, 25)).toEqual({ progress: 25, travelled: 500, remaining: 1500 });
  });
  it("keeps unavailable distance distinct from zero", () => {
    expect(travelMetrics(null, 50).remaining).toBeNull();
    expect(travelMetrics(0, 50).remaining).toBe(0);
  });
  it("limits progress to zero through one hundred", () => {
    expect(travelMetrics(1000, 120).travelled).toBe(1000);
    expect(travelMetrics(1000, -5).travelled).toBe(0);
  });
  it("retains connecting city order", () => {
    expect(connectingCities("Paris, France\nBerlin, Germany")).toEqual([
      "Paris, France",
      "Berlin, Germany",
    ]);
  });
  it("moves through connecting points to the destination", () => {
    const points = [
      { name: "start", lat: 0, lng: 0 },
      { name: "connection", lat: 0, lng: 1 },
      { name: "destination", lat: 0, lng: 2 },
    ];
    expect(routePosition(points, 0)?.lng).toBe(0);
    expect(routePosition(points, 0.5)?.lng).toBe(1);
    expect(routePosition(points, 1)?.lng).toBe(2);
  });
  it("never invents coordinates for unknown or ambiguous cities", () => {
    registerCities([
      ["London", "GB", 51.50853, -0.12574],
      ["London", "CA", 42.98339, -81.23304],
    ]);
    expect(resolveCity("Unknown Opus Facility")).toBeNull();
    expect(resolveCity("London")).toBeNull();
    expect(resolveCity("London, UK")?.lat).toBeCloseTo(51.5, 1);
    expect(resolveCity("91, 2")).toBeNull();
  });
});
