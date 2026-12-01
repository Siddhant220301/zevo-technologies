import WorkPage, { workMetadata } from "@/components/WorkPage";

const SLUG = "restaurant-ordering-billing";

export const metadata = workMetadata(SLUG);

export default function Page() {
  return <WorkPage slug={SLUG} />;
}
