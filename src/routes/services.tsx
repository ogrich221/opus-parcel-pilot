import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/opus";
import { PageTitle, ServicesSection, StepsSection } from "@/components/opus-sections";
export const Route = createFileRoute("/services")({
  staticData: { sitemap: true },
  head: () =>
    pageHead(
      "Our services",
      "Explore international parcel delivery, domestic courier, air freight, express shipping, cargo and collection services.",
    ),
  component: Services,
});
function Services() {
  return (
    <main className="page-main">
      <PageTitle
        title="Delivery without boundaries."
        text="From everyday parcels to international cargo, find the right logistics service for your next destination."
      />
      <ServicesSection />
      <StepsSection />
    </main>
  );
}
