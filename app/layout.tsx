import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "@fontsource-variable/roboto";
import { PRODUCT_CONFIG } from "@/lib/config/product";
import { PwaInstallProvider } from "./pwa/PwaInstallProvider";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const origin = new URL(`${protocol}://${host}`);
  const socialImage = new URL(PRODUCT_CONFIG.socialImage.src, origin).toString();
  return {
    metadataBase: origin,
    title: PRODUCT_CONFIG.name,
    description: "Transparent, precise car financing estimates, comparisons, and amortization schedules.",
    applicationName: PRODUCT_CONFIG.name,
    manifest: "/site.webmanifest",
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/favicon.svg", type: "image/svg+xml" },
        { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
        { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      ],
      shortcut: "/favicon.ico",
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
      other: [{ rel: "mask-icon", url: "/safari-pinned-tab.svg", color: "#0165E1" }],
    },
    appleWebApp: { capable: true, title: PRODUCT_CONFIG.shortName, statusBarStyle: "default" },
    openGraph: {
      title: PRODUCT_CONFIG.name,
      description: "Know the real cost before you commit.",
      type: "website",
      images: [{
        url: socialImage,
        width: PRODUCT_CONFIG.socialImage.width,
        height: PRODUCT_CONFIG.socialImage.height,
        alt: PRODUCT_CONFIG.socialImage.alt,
      }],
    },
    twitter: {
      card: "summary_large_image",
      title: PRODUCT_CONFIG.name,
      description: "Know the real cost before you commit.",
      images: [socialImage],
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0165E1" },
    { media: "(prefers-color-scheme: dark)", color: "#17A9FD" },
  ],
  colorScheme: "light dark",
};

/**
 * Runs before first paint so the stored choice (or the OS preference) is already on the
 * document when it renders. Applying the theme from an effect instead produces a light flash
 * on every load and every navigation between the calculator and the policy pages.
 */
const THEME_BOOTSTRAP = `(()=>{try{var k="kotse-car-loan:theme",s=localStorage.getItem(k);if(s!=="light"&&s!=="dark"){for(var i=0;i<localStorage.length;i++){var c=localStorage.key(i);if(c&&c!==k&&c.endsWith("-car-loan:theme")){var v=localStorage.getItem(c);if(v==="light"||v==="dark"){s=v;break}}}}if(s!=="light"&&s!=="dark"){s=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=s}catch(e){}})()`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The bootstrap script below stamps data-theme before React hydrates, which React would
    // otherwise report as an attribute mismatch on this element.
    <html lang="en" dir="ltr" suppressHydrationWarning>
      {/* Declared as the first thing in the body rather than inside an explicit <head>: the App
          Router owns the document head, and adding one there breaks the router's own script
          wiring. This still runs before any content is painted. */}
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
        <PwaInstallProvider>{children}</PwaInstallProvider>
      </body>
    </html>
  );
}
