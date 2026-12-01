import HomeClient from "@/components/HomeClient";
import EnterpriseMarquee from "@/components/EnterpriseMarquee";
import AboutSection from "@/components/AboutSection";
import MissionSection from "@/components/MissionSection";
import JsonLd from "@/components/JsonLd";
import { FAQS } from "@/lib/faq";
import { REEL } from "@/lib/reel";
import { SITE } from "@/lib/site";

export const metadata = {
  alternates: { canonical: "/" },
};

// The questions on this page, for search engines
const faqData = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((faq) => ({
    "@type": "Question",
    name: faq.q,
    acceptedAnswer: { "@type": "Answer", text: faq.a },
  })),
};

// The product films in "Our work", for search engines (Google video results).
// A film is listed once its entry in lib/reel.js has a video and an uploadDate.
const films = REEL.filter((item) => item.video && item.video.desktop && item.uploadDate);
const videoData = films.length
  ? {
      "@context": "https://schema.org",
      "@graph": films.map((item) => ({
        "@type": "VideoObject",
        name: `${item.title}: product film`,
        description: item.caption || item.title,
        thumbnailUrl: `${SITE.url}${item.poster}`,
        uploadDate: item.uploadDate,
        contentUrl: `${SITE.url}${item.video.desktop}`,
        publisher: { "@id": `${SITE.url}/#organization` },
      })),
    }
  : null;

// Server component: the static sections are rendered here and handed to the
// interactive shell, so they ship as HTML without client-side JavaScript.
export default function Home() {
  // True once a mail service key is set for the deployment: the enquiry form
  // then sends by itself. Without it the form hands the finished brief to
  // WhatsApp or to an email app instead (see ContactSection).
  const canSendFromSite = Boolean(process.env.RESEND_API_KEY);

  return (
    <>
      <JsonLd data={faqData} />
      {videoData && <JsonLd data={videoData} />}
      <HomeClient
        canSendFromSite={canSendFromSite}
        marquee={<EnterpriseMarquee />}
        about={<AboutSection />}
        mission={<MissionSection />}
      />
    </>
  );
}
