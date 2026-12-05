import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/opus";
import { PageTitle, AboutSection, WhySection, StepsSection } from "@/components/opus-sections";
export const Route = createFileRoute("/about")({
  staticData: { sitemap: true },
  head: () =>
    pageHead(
      "About us",
      "Meet OPUS EXPRESS DELIVERY, connecting people and businesses with careful parcel delivery and professional logistics.",
    ),
  component: About,
});
function About() {
  return (
    <main className="page-main">
      <PageTitle
        title="A promise in every parcel."
        text="Professional logistics. Personal commitment. Connecting your world, one delivery at a time."
      />
      <AboutSection />
      <WhySection />
      <StepsSection />
    </main>
  );
}
