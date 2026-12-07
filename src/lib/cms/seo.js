// Auto-SEO engine: dynamic metadata, Schema.org JSON-LD synthesis, and real-time SEO auditing.

function stripTags(str) {
  return typeof str === "string" ? str.trim() : "";
}

export function extractPrimaryHeadingAndLead(sections = []) {
  let heading = "";
  let lead = "";

  for (const sec of sections) {
    if (sec.is_visible === false) continue;
    const c = sec.content || {};

    if (!heading) {
      if (Array.isArray(c.headlineLines) && c.headlineLines.length > 0) {
        heading = c.headlineLines.map((l) => l.text).join(" ");
      } else if (c.titleLead || c.titleAccent) {
        heading = `${c.titleLead || ""} ${c.titleAccent || ""} ${c.titleTail || ""}`.replace(/\s+/g, " ").trim();
      }
    }

    if (!lead) {
      lead = stripTags(c.subheadline || c.lead || c.subtext || (Array.isArray(c.paragraphs) ? c.paragraphs[0] : ""));
    }
  }

  return { heading, lead };
}

// Small, stable text fingerprint (FNV-1a), e.g. "1x7k2p"
function fingerprint(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

export function buildPageMetadata({ page, siteSettings }) {
  // No published page at this address: the not-found page shows, so say so in
  // the tab title and keep it out of search results
  if (!page) return { title: "Page not found", robots: { index: false, follow: false } };
  const seo = page.seo || {};
  const visibleSections = (page.sections || []).filter((s) => s.is_visible !== false);
  const { heading, lead } = extractPrimaryHeadingAndLead(visibleSections);

  const isHome = page.slug === "/";
  const rawTitle = stripTags(seo.metaTitle) || (isHome ? "" : page.title || heading);
  const description =
    stripTags(seo.metaDescription) || lead || siteSettings.default_meta_description;
  const canonical = stripTags(seo.canonicalUrl) || page.slug || "/";

  const fullTitle = rawTitle
    ? `${rawTitle} | ${siteSettings.brand_name}`
    : siteSettings.default_meta_title;

  // The generated share image is cached by its address, so the address carries a
  // short fingerprint of the text on it: new text, new address, fresh image
  const ogImageUrl =
    seo.ogMode === "custom" && stripTags(seo.ogImageUrl)
      ? stripTags(seo.ogImageUrl)
      : `/api/og?slug=${encodeURIComponent(page.slug || "/")}&v=${fingerprint(`${fullTitle}|${description}`)}`;

  return {
    ...(rawTitle ? { title: rawTitle } : {}),
    description,
    alternates: { canonical },
    ...(seo.noIndex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: page.page_type === "work_detail" || page.page_type === "custom" ? "article" : "website",
      url: canonical,
      siteName: siteSettings.brand_name,
      title: fullTitle,
      description,
      locale: "en_IN",
      images: [{ url: ogImageUrl, width: 1200, height: 630, alt: fullTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [ogImageUrl],
    },
  };
}

export function buildPageStructuredData({
  page,
  sections = [],
  siteSettings,
  servicesCatalog = [],
  workProjects = [],
}) {
  const baseUrl = siteSettings.site_url || "https://www.zevotechnologies.com";
  const pageUrl = page.slug === "/" ? baseUrl : `${baseUrl}${page.slug}`;
  const graph = [];

  // 1. BreadcrumbList for all non-home pages
  if (page.slug !== "/") {
    const items = [{ "@type": "ListItem", position: 1, name: "Home", item: baseUrl }];
    if (page.page_type === "service_detail") {
      items.push({ "@type": "ListItem", position: 2, name: "Services", item: `${baseUrl}/services` });
      items.push({ "@type": "ListItem", position: 3, name: page.title, item: pageUrl });
    } else if (page.page_type === "work_detail") {
      items.push({ "@type": "ListItem", position: 2, name: "Our work", item: `${baseUrl}/work` });
      items.push({ "@type": "ListItem", position: 3, name: page.title, item: pageUrl });
    } else {
      items.push({ "@type": "ListItem", position: 2, name: page.title, item: pageUrl });
    }
    graph.push({ "@type": "BreadcrumbList", itemListElement: items });
  }

  // 2. Page-specific primary entity
  if (page.page_type === "services_index") {
    graph.push({
      "@type": "ItemList",
      itemListElement: servicesCatalog.map((service, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: service.name,
        url: `${baseUrl}/services/${service.slug}`,
      })),
    });
  } else if (page.page_type === "work_index") {
    graph.push({
      "@type": "ItemList",
      itemListElement: workProjects.map((project, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: project.cardTitle,
        url: `${baseUrl}/work/${project.slug}`,
      })),
    });
  } else if (page.page_type === "service_detail") {
    const slug = page.entity_meta?.slug || page.slug.replace(/^\/services\//, "");
    const proof = workProjects.filter((w) => Array.isArray(w.services) && w.services.includes(slug));
    graph.push({
      "@type": "Service",
      "@id": `${pageUrl}#service`,
      name: page.entity_meta?.name || page.title,
      serviceType: page.entity_meta?.name || page.title,
      description: page.seo?.metaDescription || page.entity_meta?.lead || siteSettings.default_meta_description,
      url: pageUrl,
      provider: { "@id": `${baseUrl}/#organization` },
      areaServed: { "@type": "Country", name: "India" },
      ...(proof.length
        ? {
            subjectOf: proof.map((project) => ({
              "@type": "CreativeWork",
              name: project.cardTitle,
              url: `${baseUrl}/work/${project.slug}`,
            })),
          }
        : {}),
    });
  } else if (page.page_type === "work_detail") {
    const shotSrc = page.entity_meta?.shot?.src || "/og/home.jpg";
    graph.push({
      "@type": "CreativeWork",
      "@id": `${pageUrl}#work`,
      name: page.entity_meta?.cardTitle || page.title,
      headline: page.seo?.metaTitle || page.title,
      description: page.seo?.metaDescription || page.entity_meta?.summary || "",
      url: pageUrl,
      image: shotSrc.startsWith("http") ? shotSrc : `${baseUrl}${shotSrc}`,
      genre: page.entity_meta?.kind || "Software",
      about: { "@type": "Thing", name: page.entity_meta?.industry || "Technology" },
      creator: { "@id": `${baseUrl}/#organization` },
      dateModified: page.entity_meta?.updatedAt || (page.updated_at ? page.updated_at.slice(0, 10) : "2026-11-29"),
      inLanguage: "en-IN",
    });
  } else if (page.page_type === "custom") {
    const { heading, lead } = extractPrimaryHeadingAndLead(sections);
    graph.push({
      "@type": "Article",
      headline: page.seo?.metaTitle || heading || page.title,
      description: page.seo?.metaDescription || lead || siteSettings.default_meta_description,
      url: pageUrl,
      publisher: { "@id": `${baseUrl}/#organization` },
      inLanguage: "en-IN",
    });
  }

  // 3. FAQPage schema whenever any visible FAQ section exists on the page
  const faqItems = sections
    .filter((s) => s.is_visible !== false && s.section_type === "faq")
    .flatMap((s) => (Array.isArray(s.content?.items) ? s.content.items : []))
    .filter((item) => item?.q && item?.a);

  if (faqItems.length > 0) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: faqItems.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    });
  }

  // 4. VideoObject schema on pages containing WorkShowcase with uploaded films
  if (sections.some((s) => s.is_visible !== false && s.section_type === "work_showcase")) {
    const films = workProjects.filter((w) => w.reel?.video?.desktop && w.reel?.uploadDate);
    films.forEach((project) => {
      graph.push({
        "@type": "VideoObject",
        name: `${project.reel.title || project.name}: product film`,
        description: project.reel.caption || project.name,
        thumbnailUrl: `${baseUrl}${project.reel.poster || project.shot?.src || "/og/home.jpg"}`,
        uploadDate: project.reel.uploadDate,
        contentUrl: `${baseUrl}${project.reel.video.desktop}`,
        publisher: { "@id": `${baseUrl}/#organization` },
      });
    });
  }

  if (graph.length === 0) return null;
  if (graph.length === 1) return { "@context": "https://schema.org", ...graph[0] };
  return { "@context": "https://schema.org", "@graph": graph };
}

// Live SEO Audit for the Admin Page Editor
export function auditPageSeo({ page, sections = [], siteSettings }) {
  const issues = [];
  const passes = [];
  const visible = sections.filter((s) => s.is_visible !== false);

  // 1. Check H1 count (hero, service_hero, work_hero, services_index_list, work_index_deck render H1; features/rich_text with headingTag==='h1' render H1)
  const H1_TYPES = new Set(["hero", "service_hero", "work_hero", "services_index_list", "work_index_deck"]);
  let h1Count = 0;
  visible.forEach((sec) => {
    if (H1_TYPES.has(sec.section_type) || sec.layout_options?.headingTag === "h1") {
      h1Count += 1;
    }
  });

  if (h1Count === 0) {
    issues.push({ level: "error", message: "Missing H1 heading — add a Hero section or set a heading to H1." });
  } else if (h1Count > 1) {
    issues.push({ level: "warning", message: `Found ${h1Count} H1 headings — best practice is exactly 1 H1 per page.` });
  } else {
    passes.push("Exactly 1 H1 heading present.");
  }

  // 2. Meta Title length
  const rawTitle = stripTags(page?.seo?.metaTitle) || page?.title || "";
  const renderedTitle = page?.slug === "/" && !stripTags(page?.seo?.metaTitle)
    ? siteSettings?.default_meta_title || ""
    : `${rawTitle} | ${siteSettings?.brand_name || "Zevo Technologies"}`;
  if (renderedTitle.length < 25) {
    issues.push({ level: "warning", message: `Title is short (${renderedTitle.length} chars). Aim for 30–60 chars.` });
  } else if (renderedTitle.length > 68) {
    issues.push({ level: "warning", message: `Title may truncate in Google (${renderedTitle.length} chars). Aim for under 65 chars.` });
  } else {
    passes.push(`Title length looks great (${renderedTitle.length} chars).`);
  }

  // 3. Meta Description length
  const { lead } = extractPrimaryHeadingAndLead(visible);
  const desc = stripTags(page?.seo?.metaDescription) || lead || "";
  if (desc.length < 70) {
    issues.push({ level: "warning", message: `Meta description is short (${desc.length} chars). Aim for 110–160 chars.` });
  } else if (desc.length > 165) {
    issues.push({ level: "warning", message: `Meta description may truncate (${desc.length} chars). Aim for 110–160 chars.` });
  } else {
    passes.push(`Meta description length optimal (${desc.length} chars).`);
  }

  // 4. Image Alt tags inside sections
  let missingAlt = 0;
  let checkedImages = 0;
  visible.forEach((sec) => {
    const c = sec.content || {};
    if (c.heroImage?.src) {
      checkedImages += 1;
      if (!stripTags(c.heroImage.alt)) missingAlt += 1;
    }
    if (c.teamPhoto?.src) {
      checkedImages += 1;
      if (!stripTags(c.teamPhoto.alt)) missingAlt += 1;
    }
    if (c.shot?.src) {
      checkedImages += 1;
      if (!stripTags(c.shot.alt)) missingAlt += 1;
    }
    if (c.image?.src) {
      checkedImages += 1;
      if (!stripTags(c.image.alt)) missingAlt += 1;
    }
    if (c.beforeImage?.src) {
      checkedImages += 1;
      if (!stripTags(c.beforeImage.alt)) missingAlt += 1;
    }
    if (c.afterImage?.src) {
      checkedImages += 1;
      if (!stripTags(c.afterImage.alt)) missingAlt += 1;
    }
    if (Array.isArray(c.tabs)) {
      c.tabs.forEach((tab) => {
        if (tab?.image?.src) {
          checkedImages += 1;
          if (!stripTags(tab.image.alt)) missingAlt += 1;
        }
      });
    }
    if (Array.isArray(c.items)) {
      c.items.forEach((item) => {
        if (item?.image?.src) {
          checkedImages += 1;
          if (!stripTags(item.image.alt)) missingAlt += 1;
        }
      });
    }
  });

  if (missingAlt > 0) {
    issues.push({ level: "error", message: `${missingAlt} image(s) missing alt text.` });
  } else if (checkedImages > 0) {
    passes.push(`All ${checkedImages} section image(s) have alt text.`);
  } else {
    passes.push("No images missing alt text.");
  }

  const score = Math.max(
    40,
    100 - issues.filter((i) => i.level === "error").length * 20 - issues.filter((i) => i.level === "warning").length * 10
  );

  return { score, issues, passes };
}
