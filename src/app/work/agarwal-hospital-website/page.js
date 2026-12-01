import WorkPage, { workMetadata } from "@/components/WorkPage";

const SLUG = "agarwal-hospital-website";

export const metadata = workMetadata(SLUG);

export default function Page() {
  return <WorkPage slug={SLUG} />;
}
