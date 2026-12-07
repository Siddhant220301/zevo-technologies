/**
 * Computes consistent section layout, 3D die rail, design surface, animation,
 * hover, spacing, and alignment attributes from a section's `layout_options`.
 * Emits extra style data-attributes only when customized so default seeded sections
 * keep zero DOM diff.
 */
export function sectionLayoutProps(sectionKey, layoutOptions = {}, defaultSide = "left") {
  const contentSide = layoutOptions.contentSide || defaultSide;
  const dieRail =
    layoutOptions.dieRail && layoutOptions.dieRail !== "auto"
      ? layoutOptions.dieRail
      : contentSide === "right"
        ? "left"
        : contentSide === "full"
          ? "none"
          : "right";

  const attrs = {
    id: sectionKey,
    "data-section-id": sectionKey,
    "data-die-stop": dieRail === "none" ? undefined : "true",
    "data-die-rail": dieRail,
    "data-content-side": contentSide,
  };

  if (typeof layoutOptions.dieFace === "number" && layoutOptions.dieFace >= 0 && layoutOptions.dieFace <= 5) {
    attrs["data-die-face"] = String(layoutOptions.dieFace);
  }
  if (layoutOptions.cardStyle && layoutOptions.cardStyle !== "default") {
    attrs["data-card-style"] = layoutOptions.cardStyle;
  }
  if (layoutOptions.animation && layoutOptions.animation !== "default") {
    attrs["data-anim"] = layoutOptions.animation;
  }
  if (layoutOptions.hoverEffect && layoutOptions.hoverEffect !== "tilt") {
    attrs["data-hover"] = layoutOptions.hoverEffect;
  }
  if (layoutOptions.paddingY && layoutOptions.paddingY !== "default") {
    attrs["data-pad-y"] = layoutOptions.paddingY;
  }
  if (layoutOptions.textAlign && layoutOptions.textAlign !== "auto") {
    attrs["data-text-align"] = layoutOptions.textAlign;
  }
  if (layoutOptions.bgPattern && layoutOptions.bgPattern !== "none") {
    attrs["data-bg-pattern"] = layoutOptions.bgPattern;
  }
  if (layoutOptions.headlineScale && layoutOptions.headlineScale !== "default") {
    attrs["data-headline-scale"] = layoutOptions.headlineScale;
  }

  return {
    attrs,
    contentSide,
    dieRail,
    headerClass: contentSide === "right" ? "section-header-right" : "section-header-left",
  };
}
