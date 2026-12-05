import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/opus";
import { PageTitle, TrackSection, AssuranceBand } from "@/components/opus-sections";
export const Route = createFileRoute("/track")({
  staticData: { sitemap: true },
  head: () =>
    pageHead(
      "Track your parcel",
      "Track your OPUS EXPRESS DELIVERY shipment and view its latest recorded status, route and estimated delivery.",
    ),
  component: Track,
});
function Track() {
  return (
    <main className="page-main">
      <PageTitle
        title="Your parcel. In perspective."
        text="Stay connected to your delivery with the latest recorded shipment information."
      />
      <TrackSection />
      <AssuranceBand />
    </main>
  );
}
