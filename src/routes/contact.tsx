import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getSettings } from "@/lib/opus.functions";
import { pageHead } from "@/lib/opus";
import { PageTitle, ContactSection } from "@/components/opus-sections";
const options = queryOptions({
  queryKey: ["company-settings"],
  queryFn: () => getSettings(),
  staleTime: 60000,
});
export const Route = createFileRoute("/contact")({
  staticData: { sitemap: true },
  loader: ({ context }) => context.queryClient.ensureQueryData(options),
  head: () =>
    pageHead(
      "Contact us",
      "Contact OPUS EXPRESS DELIVERY for shipping enquiries, parcel support and professional logistics solutions.",
    ),
  component: Contact,
});
function Contact() {
  const { data } = useSuspenseQuery(options);
  return (
    <main className="page-main">
      <PageTitle
        title="Let's move things forward."
        text="Our team is here for your shipping questions, business needs, and everything in between."
      />
      <ContactSection settings={data} />
    </main>
  );
}
