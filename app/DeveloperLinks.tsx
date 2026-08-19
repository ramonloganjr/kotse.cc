import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  ArrowUpRight01Icon,
  Github01Icon,
  Globe02Icon,
  Linkedin01Icon,
} from "@hugeicons/core-free-icons";
import {
  DEVELOPER_LINKS,
  type DeveloperLinkId,
} from "@/lib/config/product";

const developerIcons: Readonly<Record<DeveloperLinkId, IconSvgElement>> = {
  linkedin: Linkedin01Icon,
  website: Globe02Icon,
  github: Github01Icon,
};

export function DeveloperLinks({
  presentation = "compact",
}: {
  readonly presentation?: "compact" | "detailed";
}) {
  return (
    <nav className={`developer-links developer-links-${presentation}`} aria-label="Developer links">
      <ul>
        {DEVELOPER_LINKS.map((link) => (
          <li key={link.id}>
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={link.accessibleLabel}
              title={`${link.label}, opens in a new tab`}
            >
              <span className="developer-link-icon" aria-hidden="true">
                <HugeiconsIcon
                  className="app-icon"
                  icon={developerIcons[link.id]}
                  size={presentation === "compact" ? 20 : 22}
                  strokeWidth={1.8}
                  focusable="false"
                />
              </span>
              {presentation === "detailed" && (
                <span className="developer-link-copy">
                  <strong>{link.label}</strong>
                  <small>{link.description}</small>
                </span>
              )}
              {presentation === "detailed" && (
                <HugeiconsIcon
                  className="app-icon developer-link-external"
                  icon={ArrowUpRight01Icon}
                  size={17}
                  strokeWidth={1.8}
                  aria-hidden="true"
                  focusable="false"
                />
              )}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
