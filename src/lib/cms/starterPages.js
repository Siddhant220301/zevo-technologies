import { SECTION_TEMPLATES } from "@/lib/cms/defaults";

function tplContent(type) {
  const found = SECTION_TEMPLATES.find((t) => t.type === type);
  return found ? structuredClone(found.defaultContent) : {};
}

/**
 * Generates initial sections for a newly created page based on `page_type` and `starterKit`.
 */
export function buildStarterSections({ pageId = null, starterKit = "blank", data }) {
  const mk = (section_key, section_type, label, display_order, content, layout_options = {}) => ({
    ...(pageId ? { page_id: pageId } : {}),
    section_key,
    section_type,
    label,
    display_order,
    is_visible: true,
    content,
    layout_options: {
      contentSide: "left",
      dieRail: "right",
      dieFace: data.die_config?.defaultFace ?? null,
      cardStyle: "default",
      animation: "default",
      hoverEffect: "tilt",
      paddingY: "default",
      textAlign: "auto",
      ...layout_options,
    },
    scroll_theme: { mode: "inherit", lightOverride: null, darkOverride: null },
  });

  if (data.page_type === "service_detail") {
    return [
      mk(
        "hero",
        "service_hero",
        "Service Hero",
        0,
        {
          breadcrumbs: [
            { label: "Home", href: "/" },
            { label: "Services", href: "/services" },
            { label: data.title },
          ],
          tag: "// SERVICE",
          titleLead: data.title,
          titleAccent: "built right",
          titleTail: "",
          lead: "Describe how Zevo delivers this service.",
          primaryCta: { label: "START A PROJECT", href: "/#contact", cursor: "START" },
          secondaryCta: { label: "ALL SERVICES", href: "/services", cursor: "ALL" },
          bodyParagraphs: ["Explain the business value and real-world workflows."],
        },
        { contentSide: "left", dieRail: "right", dieFace: data.die_config?.defaultFace ?? 0 }
      ),
      mk("service-cta", "cta_band", "Bottom CTA Band", 1, tplContent("cta_band"), {
        contentSide: "left",
        dieRail: "right",
      }),
    ];
  }

  if (data.page_type === "work_detail") {
    return [
      mk(
        "hero",
        "work_hero",
        "Case Study Hero",
        0,
        {
          breadcrumbs: [
            { label: "Home", href: "/" },
            { label: "Our work", href: "/work" },
            { label: data.title },
          ],
          tag: "// WORK — CASE STUDY",
          titleLead: "Custom software for",
          titleAccent: data.title,
          titleTail: "",
          statusBadge: "CLIENT PROJECT",
          lead: "Summarize the project and outcomes here.",
          primaryCta: { label: "START A SIMILAR PROJECT", href: "/#contact", cursor: "START" },
          secondaryCta: { label: "ALL PROJECTS", href: "/work", cursor: "ALL" },
          shot: null,
        },
        { contentSide: "left", dieRail: "right", dieFace: data.die_config?.defaultFace ?? 0 }
      ),
    ];
  }

  // Custom / Designer Pages
  if (starterKit === "empty") {
    return [];
  }

  if (starterKit === "designer_launch") {
    const face = data.die_config?.defaultFace ?? 1;
    return [
      mk(
        "hero",
        "hero",
        "Designer Hero",
        0,
        {
          ...tplContent("hero"),
          statusPillText: `${data.title.toUpperCase()} // DESIGNED BY ZEVO`,
          headlineLines: [
            { text: data.title, isAccentSerif: false },
            { text: "crafted with precision", isAccentSerif: true },
            { text: "from day one.", isAccentSerif: false },
          ],
        },
        { contentSide: "left", dieRail: "right", dieFace: face, animation: "fade-up", cardStyle: "glass" }
      ),
      mk(
        "ticker",
        "marquee",
        "Capabilities Ticker",
        1,
        tplContent("marquee"),
        { contentSide: "full", dieRail: "none", dieFace: null }
      ),
      mk(
        "split-spotlight",
        "split_media",
        "Photo & Editorial Split",
        2,
        tplContent("split_media"),
        { contentSide: "right", dieRail: "left", dieFace: (face + 1) % 6, animation: "slide-side", hoverEffect: "lift" }
      ),
      mk(
        "bento-grid",
        "bento_showcase",
        "Designer Bento Grid",
        3,
        tplContent("bento_showcase"),
        { contentSide: "left", dieRail: "right", dieFace: (face + 2) % 6, animation: "stagger-pop", hoverEffect: "glow", cardStyle: "glass" }
      ),
      mk(
        "stats-banner",
        "stats_banner",
        "Impact Metrics Strip",
        4,
        tplContent("stats_banner"),
        { contentSide: "right", dieRail: "left", dieFace: (face + 3) % 6, animation: "zoom-blur", cardStyle: "elevated" }
      ),
      mk(
        "testimonials",
        "testimonials",
        "Testimonials",
        5,
        tplContent("testimonials"),
        { contentSide: "left", dieRail: "right", dieFace: (face + 4) % 6, animation: "fade-up", cardStyle: "glass" }
      ),
      mk(
        "faq",
        "faq",
        "FAQ Accordion",
        6,
        tplContent("faq"),
        { contentSide: "right", dieRail: "left", dieFace: (face + 5) % 6 }
      ),
      mk(
        "cta",
        "cta_band",
        "Call-to-Action Band",
        7,
        tplContent("cta_band"),
        { contentSide: "left", dieRail: "right", dieFace: face }
      ),
    ];
  }

  if (starterKit === "designer_portfolio") {
    const face = data.die_config?.defaultFace ?? 3;
    return [
      mk(
        "hero",
        "hero",
        "Visual Hero Showcase",
        0,
        {
          ...tplContent("hero"),
          statusPillText: `${data.title.toUpperCase()} // VISUAL PORTFOLIO`,
          headlineLines: [
            { text: data.title, isAccentSerif: false },
            { text: "in sharp relief.", isAccentSerif: true },
          ],
          heroImage: {
            src: "/work/ips-erp.jpg",
            alt: `${data.title} visual highlight`,
            caption: "",
          },
        },
        { contentSide: "left", dieRail: "right", dieFace: face, animation: "zoom-blur", cardStyle: "glass" }
      ),
      mk(
        "gallery",
        "gallery_grid",
        "Photo Gallery",
        1,
        tplContent("gallery_grid"),
        { contentSide: "right", dieRail: "left", dieFace: (face + 1) % 6, animation: "fade-up", hoverEffect: "lift" }
      ),
      mk(
        "bento",
        "bento_showcase",
        "Designer Bento Grid",
        2,
        tplContent("bento_showcase"),
        { contentSide: "left", dieRail: "right", dieFace: (face + 2) % 6, animation: "stagger-pop", cardStyle: "glass" }
      ),
      mk(
        "process-flow",
        "timeline_steps",
        "Process / Timeline Flow",
        3,
        tplContent("timeline_steps"),
        { contentSide: "right", dieRail: "left", dieFace: (face + 3) % 6 }
      ),
      mk(
        "pricing",
        "pricing",
        "Pricing & Milestones",
        4,
        tplContent("pricing"),
        { contentSide: "left", dieRail: "right", dieFace: (face + 4) % 6, hoverEffect: "glow" }
      ),
      mk(
        "cta",
        "cta_band",
        "Call-to-Action Band",
        5,
        tplContent("cta_band"),
        { contentSide: "left", dieRail: "right", dieFace: face }
      ),
    ];
  }

  // Default "blank" hero + CTA starter
  return [
    mk(
      "hero",
      "hero",
      "Hero Banner",
      0,
      {
        ...tplContent("hero"),
        headlineLines: [
          { text: data.title, isAccentSerif: false },
          { text: "built for you.", isAccentSerif: true },
        ],
      },
      { contentSide: "left", dieRail: "right", dieFace: data.die_config?.defaultFace ?? 0 }
    ),
    mk(
      "cta",
      "cta_band",
      "Call-to-Action Band",
      1,
      tplContent("cta_band"),
      { contentSide: "left", dieRail: "right", dieFace: data.die_config?.defaultFace ?? 0 }
    ),
  ];
}
