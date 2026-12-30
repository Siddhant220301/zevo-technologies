import { z } from "zod";
import { DEFAULT_ROTATION, FORMATION_IDS, normalizeRotation } from "../formation.js";

// Colours and gradients end up inside the page's CSS, so only the characters a
// colour can contain are allowed (no ; { } < > quotes or backslashes)
const CSS_VALUE = /^[A-Za-z0-9#%(),.\s/+-]+$/;
const CSS_VALUE_MESSAGE = "Use a colour like #1E3AFF or rgba(30, 58, 255, 0.5).";
const colorString = z.string().trim().min(3).max(80).regex(CSS_VALUE, CSS_VALUE_MESSAGE);
const optionalColor = colorString.optional().nullable();

export const LocationSchema = z.object({
  city: z.string().trim().min(1).max(80),
  region: z.string().trim().min(1).max(80),
});

export const NavChildSchema = z.object({
  label: z.string().trim().min(1).max(60),
  href: z.string().trim().min(1).max(200),
});

export const NavLinkSchema = z.object({
  id: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(60),
  href: z.string().trim().max(200).optional().default(""),
  cursor: z.string().trim().max(30).optional().default(""),
  visible: z.boolean().optional().default(true),
  children: z.array(NavChildSchema).optional().default([]),
});

export const FooterColumnSchema = z.object({
  title: z.string().trim().min(1).max(60),
  links: z.array(
    z.object({
      label: z.string().trim().min(1).max(60),
      href: z.string().trim().min(1).max(200),
    })
  ),
});

export const SiteSettingsSchema = z.object({
  brand_name: z.string().trim().min(1).max(100),
  // Stored without a trailing slash, so links built from it never get "//"
  site_url: z
    .string()
    .trim()
    .url("Enter the full site address, e.g. https://www.zevotechnologies.com")
    .refine((v) => /^https?:\/\//i.test(v), "The site address must start with https://")
    .transform((v) => v.replace(/\/+$/, "")),
  email: z.string().trim().email(),
  whatsapp: z.string().trim().max(20).default(""),
  default_meta_title: z.string().trim().min(1).max(160),
  meta_title_template: z.string().trim().min(1).max(160),
  default_meta_description: z.string().trim().min(1).max(320),
  google_verification: z.string().trim().max(200).default(""),
  locations: z.array(LocationSchema).default([]),
  social_links: z
    .object({
      facebook: z.string().trim().default(""),
      instagram: z.string().trim().default(""),
      x: z.string().trim().default(""),
      linkedin: z.string().trim().default(""),
      pinterest: z.string().trim().default(""),
    })
    .default({}),
  other_profiles: z.array(z.string().trim().url()).default([]),
  nav_links: z.array(NavLinkSchema).default([]),
  header_config: z
    .object({
      showRollDie: z.boolean().default(true),
      rollDieLabel: z.string().trim().default("ROLL DIE"),
      ctaLabel: z.string().trim().default("CONTACT //"),
      ctaHref: z.string().trim().default("#contact"),
      logoTitle: z.string().trim().default("Zevo Technologies"),
      logoMode: z.enum(["vector", "image"]).default("vector"),
      logoImageUrl: z.string().trim().default(""),
      logoImageAlt: z.string().trim().default("Zevo Technologies"),
      announcement: z
        .object({
          enabled: z.boolean().default(false),
          badge: z.string().trim().max(30).default("NEW"),
          text: z.string().trim().max(180).default(""),
          linkLabel: z.string().trim().max(60).default(""),
          linkHref: z.string().trim().max(300).default("/#contact"),
        })
        .optional()
        .default({}),
    })
    .default({}),
  footer_config: z
    .object({
      copyrightText: z.string().trim().default("© 2026 ZEVO TECHNOLOGIES · CUSTOM SOFTWARE STUDIO"),
      clockPrefix: z.string().trim().default("STUDIO TIME //"),
      clockSuffix: z.string().trim().default("IST · BENGALURU & MUMBAI"),
      showMotionToggle: z.boolean().default(true),
      columns: z.array(FooterColumnSchema).default([]),
    })
    .default({}),
  enquiry_config: z
    .object({
      services: z
        .array(
          z.object({
            id: z.string().trim().min(1),
            label: z.string().trim().min(1),
            face: z.number().int().min(0).max(5),
          })
        )
        .default([]),
    })
    .default({}),
  lead_capture: z
    .object({
      enabled: z.boolean().default(true),
      pillLabel: z.string().trim().max(40).default("FREE TECH AUDIT"),
      heading: z.string().trim().max(140).default("Need software built or an honest quote?"),
      subtext: z.string().trim().max(260).default(""),
      requireWhatsAppPreCapture: z.boolean().default(true),
      estimatorEnabled: z.boolean().default(true),
    })
    .optional()
    .default({}),
});

export const ThemeTokenMapSchema = z.object({
  bgPrimary: colorString,
  bgSecondary: colorString,
  bgTertiary: colorString,
  surfaceCard: colorString,
  surfaceGlass: colorString,
  bgElevated: colorString,
  bgGlass: colorString,
  bgGlassHeavy: colorString,
  bgGlassSubtle: colorString,
  inkPrimary: colorString,
  inkSecondary: colorString,
  inkMuted: colorString,
  inkLight: colorString,
  inkSubtle: colorString,
  borderSubtle: colorString,
  borderHeavy: colorString,
  cardBorder: colorString,
  cardBorderHover: colorString,
  accentPrimary: colorString,
  accentPrimaryLight: colorString,
  accentPrimaryDark: colorString,
  accentSecondary: colorString,
  accentSecondaryLight: colorString,
  accentHighlight: colorString,
  accentHighlightLight: colorString,
  accentSuccess: colorString,
  accentSuccessBright: colorString,
  accentInfo: colorString,
  gradStart: colorString,
  gradMid: colorString,
  gradEnd: colorString,
  underlayGradient: z.string().trim().min(3).max(240).regex(CSS_VALUE, CSS_VALUE_MESSAGE),
  logoInk: colorString,
  logoAccent: colorString,
  logoSub: colorString,
  particleColor: colorString,
  shadowTint: colorString,
});

export const DieFaceColorSchema = z.object({
  id: z.string().trim().min(1).max(10),
  title: z.string().trim().min(1).max(30),
  sub: z.string().trim().min(1).max(40),
  pips: z.number().int().min(1).max(6),
  bg1: colorString,
  bg2: colorString,
  accent: colorString,
  line: colorString,
  textColor: colorString,
  readoutLabel: z.string().trim().min(1).max(40),
});

export const SmallCubePaletteItemSchema = z.object({
  id: z.string().trim().min(1).max(32),
  name: z.string().trim().min(1).max(40),
  labelText: z.string().trim().max(12).optional().default(""),
  color: colorString,
  emissive: colorString,
  finish: z.enum(["glass", "ceramic", "chrome", "matte"]).default("ceramic"),
  opacity: z.number().min(0.15).max(1).default(1),
});

export const CubeConfigSchema = z
  .object({
    bigCube: z
      .object({
        visible: z.boolean().default(true),
        movement: z
          .enum([
            "auto",
            "tumble",
            "click",
            "spindle",
            "planet",
            "float",
            "static-face",
            "bounce",
            "orbit-tilt",
          ])
          .default("auto"),
        speed: z.number().min(0).max(4).default(1),
        scrollFollowSpeed: z.number().min(0.1).max(3).default(1),
        scale: z.number().min(0.5).max(1.6).default(1),
        holdMs: z.number().int().min(400).max(8000).default(2600),
        interactive: z.boolean().default(true),
        cageColor: colorString.default("#1E3AFF"),
        cageOpacity: z.number().min(0).max(1).default(0.55),
        signatureText: z.string().trim().max(60).default("ZEVO.TECH // DIGITAL STUDIO"),
        facePrefix: z.string().trim().max(24).default("FACE //"),
        showPips: z.boolean().default(true),
        showLiveBars: z.boolean().default(true),
      })
      .default({}),
    smallCubes: z
      .object({
        visible: z.boolean().default(true),
        count: z.number().int().min(0).max(50).default(26),
        formation: z.enum(["auto", ...FORMATION_IDS]).default("auto"),
        // Animations in the per-visit rotation (used when formation is "auto")
        rotation: z
          .array(z.string().trim().max(32))
          .max(24)
          .default([...DEFAULT_ROTATION])
          .transform(normalizeRotation),
        // Optional cube count per animation, e.g. { saturn: 50, helix: 20 }
        counts: z
          .record(z.string().trim().max(32), z.number().int().min(0).max(50))
          .default({})
          .transform((map) => Object.fromEntries(Object.entries(map).filter(([id]) => FORMATION_IDS.includes(id)))),
        speed: z.number().min(0).max(4).default(1),
        spinSpeed: z.number().min(0).max(4).default(1),
        floatIntensity: z.number().min(0).max(2.5).default(1),
        scale: z.number().min(0.4).max(1.8).default(1),
        glowIntensity: z.number().min(0).max(1).default(0.06),
        showTextOnCubes: z.boolean().default(false),
        palette: z.array(SmallCubePaletteItemSchema).min(1).max(6).default([]),
      })
      .default({}),
    // Page spacing (Admin → Theme → Spacing); empty = the site's built-in spacing
    layout: z
      .object({
        sidePadding: z.number().int().min(0).max(240).nullable().optional(),
        sidePaddingMobile: z.number().int().min(8).max(48).nullable().optional(),
        maxWidth: z.number().int().min(960).max(2400).nullable().optional(),
        sectionSpace: z.number().int().min(24).max(240).nullable().optional(),
        sectionSpaceMobile: z.number().int().min(24).max(160).nullable().optional(),
      })
      .default({}),
    performance: z
      .object({
        qualityPreset: z.enum(["auto", "ultra", "balanced", "eco"]).default("auto"),
        maxParticles: z.number().int().min(0).max(300).default(300),
        pauseOffscreen: z.boolean().default(true),
      })
      .default({}),
    // The 3D phone stage (Admin → Theme → Phone)
    phone: z
      .object({
        devices: z.array(z.enum(["phone", "tablet", "laptop"])).min(1).max(3).default(["phone"]),
        deviceSeconds: z.number().int().min(0).max(30).default(7),
        finish: z.enum(["auto", "black", "natural"]).default("auto"),
        hoverLean: z.enum(["off", "gentle", "normal"]).default("gentle"),
        float: z.boolean().default(true),
        contactDock: z.boolean().default(true),
        showSwitcher: z.boolean().default(true),
        cueText: z.string().trim().max(40).default("LIVE DEMO · TAP TO TRY"),
        sectionApps: z.record(z.string().trim().max(40), z.number().int().min(0).max(5)).default({}),
        appLabels: z.array(z.string().trim().max(10)).max(6).default([]),
      })
      .default({}),
  })
  .optional();

export const ThemeConfigSchema = z.object({
  active_mode: z.enum(["light", "dark", "auto-chapter"]).default("auto-chapter"),
  light_tokens: ThemeTokenMapSchema,
  dark_tokens: ThemeTokenMapSchema,
  die_face_colors: z.array(DieFaceColorSchema).length(6),
  cube_config: CubeConfigSchema,
});

export const ScrollThemeOverrideTokensSchema = z
  .object({
    bgPrimary: optionalColor,
    bgSecondary: optionalColor,
    surfaceCard: optionalColor,
    surfaceGlass: optionalColor,
    inkPrimary: optionalColor,
    inkSecondary: optionalColor,
    inkMuted: optionalColor,
    cardBorder: optionalColor,
    accentPrimary: optionalColor,
    accentSecondary: optionalColor,
    accentHighlight: optionalColor,
    gradStart: optionalColor,
    gradMid: optionalColor,
    gradEnd: optionalColor,
    logoInk: optionalColor,
    logoAccent: optionalColor,
    particleColor: optionalColor,
  })
  .nullable()
  .optional();

export const ScrollThemeSchema = z.object({
  mode: z.enum(["inherit", "dark-chapter", "custom"]).default("inherit"),
  lightOverride: ScrollThemeOverrideTokensSchema,
  darkOverride: ScrollThemeOverrideTokensSchema,
});

export const LayoutOptionsSchema = z.object({
  contentSide: z.enum(["left", "right", "full"]).default("left"),
  dieRail: z.enum(["left", "right", "auto", "none"]).default("auto"),
  dieFace: z.number().int().min(0).max(5).nullable().optional(),
  headingTag: z.enum(["h1", "h2", "h3", "h4", "h5", "h6"]).optional(),
  cardStyle: z.enum(["default", "glass", "elevated", "bordered", "minimal"]).optional().default("default"),
  animation: z.enum(["default", "fade-up", "slide-side", "zoom-blur", "stagger-pop", "none"]).optional().default("default"),
  hoverEffect: z.enum(["tilt", "lift", "glow", "none"]).optional().default("tilt"),
  paddingY: z.enum(["compact", "default", "spacious"]).optional().default("default"),
  textAlign: z.enum(["auto", "left", "center"]).optional().default("auto"),
  bgPattern: z.enum(["none", "dots", "grid", "glow"]).optional().default("none"),
  headlineScale: z.enum(["compact", "default", "display"]).optional().default("default"),
});

// Section Content Schemas
const CtaLinkSchema = z.object({
  label: z.string().trim().min(1).max(80),
  href: z.string().trim().min(1).max(300),
  cursor: z.string().trim().max(30).optional().default(""),
});

const ImageRefSchema = z.object({
  src: z.string().trim().min(1),
  alt: z.string().trim().min(1, "Image alt text is required for accessibility & SEO."),
  caption: z.string().trim().optional().default(""),
});

export const SectionContentSchemas = {
  hero: z.object({
    statusPillText: z.string().trim().default(""),
    headlineLines: z
      .array(
        z.object({
          text: z.string().trim().min(1),
          isAccentSerif: z.boolean().default(false),
        })
      )
      .min(1),
    subheadline: z.string().trim().default(""),
    manifestoText: z.string().trim().default(""),
    primaryCta: CtaLinkSchema.optional().nullable(),
    secondaryCta: CtaLinkSchema.optional().nullable(),
    heroImage: ImageRefSchema.nullable().optional(),
    metrics: z
      .array(
        z.object({
          prefix: z.string().trim().default(""),
          value: z.string().trim().min(1),
          suffix: z.string().trim().default(""),
          label: z.string().trim().min(1),
          animateCount: z.boolean().default(false),
          animateFrom: z.number().optional().default(0),
          animateTo: z.number().optional().default(0),
        })
      )
      .default([]),
  }),
  marquee: z.object({
    items: z.array(z.string().trim().min(1)).default([]),
    separator: z.string().trim().default("///"),
  }),
  about: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    teamPhoto: ImageRefSchema.nullable().optional(),
    cards: z
      .array(
        z.object({
          badge: z.string().trim().default(""),
          title: z.string().trim().min(1),
          description: z.string().trim().min(1),
          icon: z.string().trim().optional().default(""),
        })
      )
      .default([]),
    industryStrip: z
      .array(
        z.object({
          title: z.string().trim().min(1),
          subtitle: z.string().trim().min(1),
        })
      )
      .default([]),
  }),
  mission_process: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    topCards: z
      .array(
        z.object({
          badge: z.string().trim().default(""),
          title: z.string().trim().min(1),
          description: z.string().trim().min(1),
        })
      )
      .default([]),
    dividerLabel: z.string().trim().default("// HOW A PROJECT RUNS"),
    steps: z
      .array(
        z.object({
          code: z.string().trim().min(1),
          title: z.string().trim().min(1),
          text: z.string().trim().min(1),
        })
      )
      .default([]),
  }),
  capabilities: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    items: z
      .array(
        z.object({
          face: z.number().int().min(0).max(5).default(0),
          slug: z.string().trim().min(1),
          code: z.string().trim().min(1),
          title: z.string().trim().min(1),
          desc: z.string().trim().min(1),
          cursor: z.string().trim().default("OPEN"),
        })
      )
      .default([]),
  }),
  erp_comparison: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    cards: z
      .array(
        z.object({
          pillBadge: z.string().trim().min(1),
          title: z.string().trim().min(1),
          variant: z.enum(["legacy", "zevo"]).default("legacy"),
          points: z.array(z.string().trim().min(1)).default([]),
        })
      )
      .default([]),
    cta: CtaLinkSchema.nullable().optional(),
  }),
  work_showcase: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    source: z.enum(["published_work", "custom"]).default("published_work"),
    customSlugs: z.array(z.string().trim()).default([]),
  }),
  faq: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    defaultOpenIndex: z.number().int().min(-1).default(0),
    items: z
      .array(
        z.object({
          q: z.string().trim().min(1),
          a: z.string().trim().min(1),
        })
      )
      .default([]),
  }),
  contact: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    locationsHeading: z.string().trim().default("STUDIO LOCATIONS:"),
    emailLabel: z.string().trim().default("DIRECT EMAIL:"),
    whatsappBtnLabel: z.string().trim().default("QUICK CHAT ON WHATSAPP"),
    form: z
      .object({
        servicesLegend: z.string().trim().default("01 // WHAT DO YOU NEED?"),
        nameLabel: z.string().trim().default("02 // YOUR NAME & COMPANY *"),
        namePlaceholder: z.string().trim().default("Rohan Sharma — Founder / Operations"),
        contactLabel: z.string().trim().default("03 // WORK EMAIL OR PHONE *"),
        contactPlaceholder: z.string().trim().default("rohan@company.com or +91 98200 ..."),
        briefLabel: z.string().trim().default("04 // WHAT SHOULD IT DO? (OPTIONAL)"),
        briefPlaceholder: z
          .string()
          .trim()
          .default("For example: track stock across our three branches and send GST invoices from one place."),
        submitLabel: z.string().trim().default("SEND ENQUIRY"),
        whatsappSubmitLabel: z.string().trim().default("SEND ON WHATSAPP"),
        emailSubmitLabel: z.string().trim().default("SEND BY EMAIL"),
        successMessage: z.string().trim().default("Your enquiry is with us. We will reply within 24 hours."),
      })
      .default({}),
  }),
  service_hero: z.object({
    breadcrumbs: z.array(z.object({ label: z.string().trim().min(1), href: z.string().trim().optional() })).default([]),
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    lead: z.string().trim().default(""),
    primaryCta: CtaLinkSchema.nullable().optional(),
    secondaryCta: CtaLinkSchema.nullable().optional(),
    bodyParagraphs: z.array(z.string().trim().min(1)).default([]),
  }),
  work_hero: z.object({
    breadcrumbs: z.array(z.object({ label: z.string().trim().min(1), href: z.string().trim().optional() })).default([]),
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    statusBadge: z.string().trim().default(""),
    lead: z.string().trim().default(""),
    primaryCta: CtaLinkSchema.nullable().optional(),
    secondaryCta: CtaLinkSchema.nullable().optional(),
    shot: ImageRefSchema.nullable().optional(),
  }),
  cards_grid: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    cards: z
      .array(
        z.object({
          code: z.string().trim().default(""),
          title: z.string().trim().min(1),
          text: z.string().trim().min(1),
        })
      )
      .default([]),
    fitHeading: z.string().trim().default(""),
    fitPoints: z.array(z.string().trim().min(1)).default([]),
  }),
  proof_work: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    serviceSlug: z.string().trim().default(""),
    proofLink: CtaLinkSchema.nullable().optional(),
  }),
  work_stats: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    facts: z.array(z.object({ value: z.string().trim().min(1), label: z.string().trim().min(1) })).default([]),
    builtHeading: z.string().trim().default("HOW IT IS BUILT"),
    builtPoints: z.array(z.string().trim().min(1)).default([]),
  }),
  linked_list: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    source: z.enum(["other_services", "other_work", "project_services", "custom"]).default("custom"),
    excludeSlug: z.string().trim().default(""),
    serviceSlugs: z.array(z.string().trim()).default([]),
    items: z
      .array(
        z.object({
          code: z.string().trim().default(""),
          label: z.string().trim().min(1),
          sublabel: z.string().trim().default(""),
          href: z.string().trim().min(1),
        })
      )
      .default([]),
  }),
  services_index_list: z.object({
    breadcrumbs: z.array(z.object({ label: z.string().trim().min(1), href: z.string().trim().optional() })).default([]),
    tag: z.string().trim().default("// SERVICES"),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    lead: z.string().trim().default(""),
    primaryCta: CtaLinkSchema.nullable().optional(),
  }),
  work_index_deck: z.object({
    breadcrumbs: z.array(z.object({ label: z.string().trim().min(1), href: z.string().trim().optional() })).default([]),
    tag: z.string().trim().default("// OUR WORK"),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    lead: z.string().trim().default(""),
  }),
  cta_band: z.object({
    heading: z.string().trim().min(1),
    text: z.string().trim().default(""),
    cta: CtaLinkSchema,
    image: ImageRefSchema.nullable().optional(),
  }),
  features: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    items: z
      .array(
        z.object({
          badge: z.string().trim().default(""),
          icon: z.string().trim().default(""),
          title: z.string().trim().min(1),
          description: z.string().trim().min(1),
          image: ImageRefSchema.nullable().optional(),
        })
      )
      .default([]),
  }),
  testimonials: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    items: z
      .array(
        z.object({
          quote: z.string().trim().min(1),
          author: z.string().trim().min(1),
          role: z.string().trim().default(""),
          company: z.string().trim().default(""),
        })
      )
      .default([]),
  }),
  pricing: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    tiers: z
      .array(
        z.object({
          badge: z.string().trim().default(""),
          name: z.string().trim().min(1),
          price: z.string().trim().min(1),
          period: z.string().trim().default(""),
          description: z.string().trim().default(""),
          highlighted: z.boolean().default(false),
          features: z.array(z.string().trim().min(1)).default([]),
          cta: CtaLinkSchema.nullable().optional(),
        })
      )
      .default([]),
  }),
  rich_text: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    paragraphs: z.array(z.string().trim().min(1)).default([]),
    bullets: z.array(z.string().trim().min(1)).default([]),
    image: ImageRefSchema.nullable().optional(),
    cta: CtaLinkSchema.nullable().optional(),
  }),
  split_media: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    lead: z.string().trim().default(""),
    paragraphs: z.array(z.string().trim().min(1)).default([]),
    highlights: z.array(z.string().trim().min(1)).default([]),
    image: ImageRefSchema.nullable().optional(),
    mediaSide: z.enum(["left", "right"]).default("right"),
    mediaBadge: z.string().trim().default(""),
    primaryCta: CtaLinkSchema.nullable().optional(),
    secondaryCta: CtaLinkSchema.nullable().optional(),
  }),
  bento_showcase: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    items: z
      .array(
        z.object({
          span: z.enum(["normal", "wide", "tall"]).default("normal"),
          badge: z.string().trim().default(""),
          title: z.string().trim().min(1),
          description: z.string().trim().default(""),
          statValue: z.string().trim().default(""),
          statLabel: z.string().trim().default(""),
          image: ImageRefSchema.nullable().optional(),
          cta: CtaLinkSchema.nullable().optional(),
        })
      )
      .default([]),
  }),
  stats_banner: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    stats: z
      .array(
        z.object({
          prefix: z.string().trim().default(""),
          value: z.string().trim().min(1),
          suffix: z.string().trim().default(""),
          label: z.string().trim().min(1),
          note: z.string().trim().default(""),
          animateCount: z.boolean().default(true),
        })
      )
      .default([]),
  }),
  gallery_grid: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    columns: z.union([z.literal(2), z.literal(3)]).default(2),
    items: z
      .array(
        z.object({
          badge: z.string().trim().default(""),
          title: z.string().trim().min(1),
          caption: z.string().trim().default(""),
          href: z.string().trim().default(""),
          image: ImageRefSchema.nullable().optional(),
        })
      )
      .default([]),
  }),
  timeline_steps: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    dividerLabel: z.string().trim().default(""),
    steps: z
      .array(
        z.object({
          code: z.string().trim().min(1),
          title: z.string().trim().min(1),
          text: z.string().trim().min(1),
        })
      )
      .default([]),
    cta: CtaLinkSchema.nullable().optional(),
  }),
  video_showcase: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    badge: z.string().trim().default(""),
    videoUrl: z.string().trim().min(1),
    posterUrl: z.string().trim().default(""),
    caption: z.string().trim().default(""),
    autoplayMuted: z.boolean().default(false),
    cta: CtaLinkSchema.nullable().optional(),
  }),
  comparison_slider: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    beforeLabel: z.string().trim().default("BEFORE"),
    afterLabel: z.string().trim().default("AFTER"),
    beforeImage: ImageRefSchema.nullable().optional(),
    afterImage: ImageRefSchema.nullable().optional(),
    cta: CtaLinkSchema.nullable().optional(),
  }),
  tabs_showcase: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
    tabs: z
      .array(
        z.object({
          id: z.string().trim().min(1),
          tabLabel: z.string().trim().min(1),
          badge: z.string().trim().default(""),
          title: z.string().trim().min(1),
          description: z.string().trim().default(""),
          bullets: z.array(z.string().trim().min(1)).default([]),
          image: ImageRefSchema.nullable().optional(),
          dieFace: z.number().int().min(0).max(5).nullable().optional(),
        })
      )
      .default([]),
  }),
  cost_estimator: z.object({
    tag: z.string().trim().default(""),
    titleLead: z.string().trim().default(""),
    titleAccent: z.string().trim().default(""),
    titleTail: z.string().trim().default(""),
    subtext: z.string().trim().default(""),
  }),
};

export const SectionTypeEnum = z.enum([
  "hero",
  "marquee",
  "about",
  "mission_process",
  "capabilities",
  "erp_comparison",
  "work_showcase",
  "faq",
  "contact",
  "service_hero",
  "work_hero",
  "cards_grid",
  "fit_checklist",
  "proof_work",
  "linked_list",
  "cta_band",
  "work_stats",
  "features",
  "testimonials",
  "pricing",
  "rich_text",
  "services_index_list",
  "work_index_deck",
  "split_media",
  "bento_showcase",
  "stats_banner",
  "gallery_grid",
  "timeline_steps",
  "video_showcase",
  "comparison_slider",
  "tabs_showcase",
  "cost_estimator",
]);

export const PageSeoSchema = z.object({
  metaTitle: z.string().trim().max(160).optional().default(""),
  metaDescription: z.string().trim().max(320).optional().default(""),
  canonicalUrl: z.string().trim().max(300).optional().default(""),
  ogMode: z.enum(["auto", "custom"]).default("auto"),
  ogImageUrl: z.string().trim().max(500).optional().default(""),
  noIndex: z.boolean().default(false),
  schemaTypes: z.array(z.string()).default([]),
});

export const PageInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .refine((val) => val.startsWith("/"), "Slug must start with /")
    .refine((val) => !val.startsWith("/admin") && !val.startsWith("/api"), "Reserved prefix"),
  title: z.string().trim().min(1).max(160),
  page_type: z.enum(["home", "services_index", "service_detail", "work_index", "work_detail", "custom"]),
  status: z.enum(["draft", "published"]).default("draft"),
  die_config: z
    .object({
      layout: z.enum(["home", "article"]).default("article"),
      defaultFace: z.number().int().min(0).max(5).default(0),
    })
    .default({ layout: "article", defaultFace: 0 }),
  entity_meta: z.record(z.string(), z.any()).optional().default({}),
  seo: PageSeoSchema.default({}),
});

export const SectionUpdateSchema = z.object({
  id: z.string().uuid(),
  page_id: z.string().uuid(),
  section_key: z.string().trim().min(1).max(80),
  section_type: SectionTypeEnum,
  label: z.string().trim().min(1).max(80),
  is_visible: z.boolean(),
  content: z.record(z.string(), z.any()),
  layout_options: LayoutOptionsSchema,
  scroll_theme: ScrollThemeSchema,
});

export function validateSectionContent(sectionType, content) {
  const schema = SectionContentSchemas[sectionType];
  if (!schema) return { success: true, data: content };
  return schema.safeParse(content);
}

export const MediaAssetCreateSchema = z.object({
  storage_path: z.string().trim().min(1),
  public_url: z.string().trim().min(1),
  filename: z.string().trim().min(1).max(200),
  mime_type: z.string().trim().min(1).max(120),
  media_kind: z.enum(["image", "video"]),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
  size_bytes: z.number().int().nonnegative().nullable().optional(),
  alt_text: z.string().trim().min(2, "Alt text is required for every image or video.").max(300),
  caption: z.string().trim().max(300).optional().default(""),
});

// "/old-page/" and "/old-page" are the same address to visitors: keep one form
// (no repeated or trailing slashes), the form the redirect check looks up
export function normalizeRedirectPath(value) {
  let path = String(value || "").trim().replace(/\/{2,}/g, "/");
  if (path.length > 1) path = path.replace(/\/+$/, "");
  return path || "/";
}

export const RedirectInputSchema = z
  .object({
    source_path: z
      .string()
      .trim()
      .min(1, "Enter the old address, e.g. /old-page")
      .max(240)
      .refine((v) => v.startsWith("/"), "The old address must start with /, e.g. /old-page")
      .refine((v) => !/[?#\s]/.test(v), "Use just the path, without ? or # parts or spaces, e.g. /old-page")
      .transform(normalizeRedirectPath)
      .refine((v) => v !== "/", "The home page can't be redirected.")
      .refine(
        (v) => !/^\/(admin|api|preview|_next)(\/|$)/.test(v),
        "Admin, preview and system addresses can't be redirected."
      ),
    destination_path: z
      .string()
      .trim()
      .min(1, "Enter the new address, e.g. /services")
      .max(500)
      .refine(
        (v) => v.startsWith("/") || /^https?:\/\/[^\s]+$/i.test(v),
        "The new address must start with / (this site) or https:// (another site)"
      ),
    status_code: z.union([z.literal(301), z.literal(302), z.literal(307), z.literal(308)]).default(301),
    is_active: z.boolean().default(true),
  })
  .refine(
    (d) => !d.destination_path.startsWith("/") || normalizeRedirectPath(d.destination_path.split(/[?#]/)[0]) !== d.source_path,
    { message: "The new address is the same as the old one, so visitors would go round in circles.", path: ["destination_path"] }
  );

export const EnquiryStatusEnum = z.enum(["new", "contacted", "qualified", "won", "archived"]);
export const EnquiryPriorityEnum = z.enum(["normal", "high", "urgent"]);

export const EnquiryUpdateSchema = z.object({
  status: EnquiryStatusEnum.optional(),
  priority: EnquiryPriorityEnum.optional(),
  estimated_value: z.string().trim().max(60).optional(),
  follow_up_date: z.string().trim().max(40).optional(),
  admin_notes: z.string().max(4000).optional(),
});

export const ManualEnquirySchema = z.object({
  name: z.string().trim().min(2, "Lead name is required.").max(120),
  contact: z.string().trim().min(3, "Phone or email is required.").max(160),
  brief: z.string().trim().max(4000).optional().default(""),
  services: z.array(z.string().trim()).optional().default([]),
  priority: EnquiryPriorityEnum.optional().default("normal"),
  estimated_value: z.string().trim().max(60).optional().default(""),
  follow_up_date: z.string().trim().max(40).optional().default(""),
});

export const VisitorEventSchema = z.object({
  session_id: z.string().trim().min(4).max(80),
  event_type: z.enum(["page_view", "cube_spin", "cta_click", "lead_submit"]),
  path: z.string().trim().min(1).max(240),
  referrer: z.string().trim().max(400).optional().default(""),
  utm_source: z.string().trim().max(120).optional().default(""),
  device: z.enum(["desktop", "mobile", "tablet"]).optional().default("desktop"),
  meta: z.record(z.string(), z.any()).optional().default({}),
});
