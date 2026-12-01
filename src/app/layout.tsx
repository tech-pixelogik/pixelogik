import type { Metadata, Viewport } from "next";
import OrientationFix from "@/components/layout/OrientationFix";
import { Inter, Manrope, DM_Sans, Schibsted_Grotesk, Chakra_Petch } from "next/font/google";
import "./globals.css";
import ConditionalHeader from "@/components/layout/ConditionalHeader";
import ConditionalFooter from "@/components/layout/ConditionalFooter";
import WhatsAppButton from "@/components/layout/WhatsAppButton";
import { getGlobalCallToAction } from "@/lib/cms/callToAction";
import { DEFAULT_FAVICON } from "@/types/callToAction";
import { GoogleTagManager } from '@next/third-parties/google';

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
const dmSans = DM_Sans({ subsets: ["latin"], weight: ["300", "400", "500", "700"], variable: "--font-dm-sans" });
const schibstedGrotesk = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted-grotesk" });
const chakraPetch = Chakra_Petch({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700"], variable: "--font-chakra-petch" });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  minimumScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const { favicon } = await getGlobalCallToAction();
  const icon = favicon?.trim() || DEFAULT_FAVICON;
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://pixelogik.ae'),
    title: "Pixelogik | Media Production",
    description: "Photography and Videography company in Abu Dhabi, UAE",
    icons: {
      icon,
      shortcut: icon,
      apple: icon,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cta = await getGlobalCallToAction();

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://vod-adaptive-ak.vimeocdn.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://vod-adaptive.vimeocdn.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://player.vimeo.com" />
        {/* Vimeo CDN hosts that serve the stream playlists and video chunks */}
        <link rel="preconnect" href="https://vod-adaptive-ak.vimeocdn.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://skyfire.vimeocdn.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://f.vimeocdn.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://i.vimeocdn.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://vod-adaptive-ak.vimeocdn.com" />
        <link rel="dns-prefetch" href="https://vod-adaptive.vimeocdn.com" />
        <link rel="dns-prefetch" href="https://player.vimeo.com" />
        <link rel="dns-prefetch" href="https://f.vimeocdn.com" />
        <link rel="dns-prefetch" href="https://i.vimeocdn.com" />
        <link rel="preconnect" href="https://firebasestorage.googleapis.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://firebasestorage.googleapis.com" />
      </head>
      <body className={`${inter.variable} ${manrope.variable} ${dmSans.variable} ${schibstedGrotesk.variable} ${chakraPetch.variable} font-sans`}>
        <GoogleTagManager gtmId="GTM-MHQ5CL58" />
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-MHQ5CL58"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        <OrientationFix />
        <ConditionalHeader />
        {children}
        <ConditionalFooter
          contactAddress={cta.footerAddress}
          contactEmail={cta.footerEmail}
          contactPhone={cta.footerPhone}
        />
        <WhatsAppButton phone={cta.footerPhone} />
      </body>
    </html>
  );
}
