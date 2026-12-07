import "./globals.css";
import { BRAND } from "@/lib/brand";
import { getSiteUrl, HOME_DESCRIPTION, HOME_TITLE, isPreviewDeployment } from "@/lib/site";
import { getStoreProfile } from "@/lib/storeProfile";
import TrackingProvider from "@/components/seo/TrackingProvider";

export const metadata = {
  metadataBase: new URL(getSiteUrl()),
  applicationName: BRAND.name,
  title: {
    default: HOME_TITLE,
    template: `%s · ${BRAND.name}`,
  },
  description: HOME_DESCRIPTION,
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  robots: isPreviewDeployment()
    ? { index: false, follow: false }
    : {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-video-preview": -1,
          "max-image-preview": "large",
          "max-snippet": -1,
        },
      },
  openGraph: {
    type: "website",
    siteName: BRAND.name,
    locale: "en_IN",
    url: "/",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [
      {
        url: "/og-default.jpg",
        width: 1200,
        height: 630,
        alt: BRAND.title,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: ["/og-default.jpg"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "192x192" },
      { url: BRAND.mark.icon, type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default async function RootLayout({ children }) {
  const profile = await getStoreProfile();

  return (
    <html
      lang="en-IN"
      style={{
        "--theme-primary": profile.themePrimary,
        "--theme-secondary": profile.themeSecondary,
      }}
    >
      <body>
        <TrackingProvider />
        {children}
      </body>
    </html>
  );
}
