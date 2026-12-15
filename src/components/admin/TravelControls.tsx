import { travelMetrics } from "@/lib/travel";

export function TravelControls({
  percentage,
  distance,
  cities,
  onPercentage,
  onDistance,
  onCities,
}: {
  percentage: number;
  distance: string;
  cities: string;
  onPercentage: (value: number) => void;
  onDistance: (value: string) => void;
  onCities: (value: string) => void;
}) {
  const metrics = travelMetrics(distance.trim() ? Number(distance) : null, percentage);
  return (
    <section className="adm-travel-controls" aria-label="Travel progress">
      <div className="adm-travel-heading">
        <strong>Journey progress</strong>
        <output>{metrics.progress}%</output>
      </div>
      <label className="adm-field">
        <span>Travel percentage</span>
        <div className="adm-travel-inputs">
          <input
            aria-label="Travel percentage slider"
            type="range"
            min="0"
            max="100"
            step="0.1"
            value={metrics.progress}
            onChange={(e) => onPercentage(Number(e.target.value))}
          />
          <input
            aria-label="Travel percentage"
            type="number"
            min="0"
            max="100"
            step="0.1"
            required
            value={percentage}
            onChange={(e) => onPercentage(Number(e.target.value))}
          />
        </div>
      </label>
      <label className="adm-field">
        <span>Total journey distance (km)</span>
        <input
          type="number"
          min="0"
          max="1000000"
          step="0.01"
          placeholder="Total planned distance"
          value={distance}
          onChange={(e) => onDistance(e.target.value)}
        />
      </label>
      <dl className="adm-travel-metrics" aria-live="polite">
        <div>
          <dt>Travelled</dt>
          <dd>{metrics.travelled == null ? "—" : `${metrics.travelled.toLocaleString()} km`}</dd>
        </div>
        <div>
          <dt>Remaining</dt>
          <dd>{metrics.remaining == null ? "—" : `${metrics.remaining.toLocaleString()} km`}</dd>
        </div>
      </dl>
      <label className="adm-field">
        <span>Connecting cities ahead (one city, country per line)</span>
        <textarea
          aria-label="Connecting cities ahead (one city, country per line)"
          rows={3}
          placeholder={"Paris, France\nBerlin, Germany"}
          value={cities}
          maxLength={3000}
          onChange={(e) => onCities(e.target.value)}
        />
      </label>
    </section>
  );
}
