"use client";

import { useEffect, useState } from "react";
import ZevoLogoReveal from "@/components/ZevoLogoReveal";
import SocialLinks from "@/components/SocialLinks";
import { setMotionMode, useMotionChoice } from "@/lib/motion";
import { DEFAULT_SITE_SETTINGS } from "@/lib/cms/defaults";

export default function Footer({ siteSettings = DEFAULT_SITE_SETTINGS }) {
  const [timeStr, setTimeStr] = useState("00:00:00");
  const motion = useMotionChoice();

  const footerCfg = {
    ...DEFAULT_SITE_SETTINGS.footer_config,
    ...(siteSettings?.footer_config || {}),
  };
  const headerCfg = {
    ...DEFAULT_SITE_SETTINGS.header_config,
    ...(siteSettings?.header_config || {}),
  };

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const str = now.toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour12: false,
      });
      setTimeStr(str);
    };

    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  const columns = Array.isArray(footerCfg.columns) ? footerCfg.columns : [];

  return (
    <footer className="interactive-zone">
      <div className="footer-inner">
        {headerCfg.logoMode === "image" && headerCfg.logoImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={headerCfg.logoImageUrl}
            alt={headerCfg.logoImageAlt || siteSettings?.brand_name}
            className="footer-logo"
            style={{ maxHeight: 72, width: "auto", objectFit: "contain" }}
          />
        ) : (
          <ZevoLogoReveal className="footer-logo" />
        )}

        {columns.length > 0 && (
          <div className="footer-columns">
            {columns.map((col) => (
              <div key={col.title} className="footer-col">
                <strong>{col.title}</strong>
                <ul>
                  {(col.links || []).map((link) => (
                    <li key={`${col.title}-${link.href}`}>
                      <a href={link.href}>{link.label}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        <div className="footer-meta">
          <SocialLinks siteSettings={siteSettings} />
          <div>{footerCfg.copyrightText}</div>
          <div id="utcClock">
            {footerCfg.clockPrefix || "STUDIO TIME //"} {timeStr} {footerCfg.clockSuffix || "IST · BENGALURU & MUMBAI"}
          </div>
          {footerCfg.showMotionToggle !== false && motion && (
            <button
              type="button"
              className="motion-toggle-link"
              aria-pressed={motion === "full"}
              title={motion === "full" ? "Switch to lighter motion" : "Switch to full motion"}
              onClick={() => setMotionMode(motion === "full" ? "calm" : "full")}
            >
              {motion === "full" ? "MOTION: FULL" : "MOTION: LITE"}
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
