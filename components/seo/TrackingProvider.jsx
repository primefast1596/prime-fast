'use client';

import { Suspense, useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import Script from 'next/script';

const UTM_STORAGE_KEY = 'pfev_utm';
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'fbclid', 'gclid'];

function TrackingInner({ pixelId }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Persist UTM & click IDs in sessionStorage whenever present in URL
  useEffect(() => {
    if (typeof window === 'undefined' || !searchParams) return;
    const found = {};
    let hasAny = false;
    UTM_KEYS.forEach((key) => {
      const value = searchParams.get(key);
      if (value) {
        found[key] = value;
        hasAny = true;
      }
    });
    if (!hasAny) return;
    try {
      const existingRaw = window.sessionStorage.getItem(UTM_STORAGE_KEY);
      const existing = existingRaw ? JSON.parse(existingRaw) : {};
      window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify({ ...existing, ...found }));
    } catch {
      /* ignore storage errors */
    }
  }, [searchParams]);

  // Fire Meta Pixel PageView on client-side route navigation
  useEffect(() => {
    if (!pixelId || typeof window === 'undefined') return;
    if (typeof window.fbq === 'function') {
      window.fbq('track', 'PageView');
    }
  }, [pathname, pixelId]);

  return null;
}

export default function TrackingProvider() {
  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID;

  return (
    <>
      {pixelId ? (
        <>
          <Script id="meta-pixel-init" strategy="afterInteractive">
            {`
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '${pixelId}');
              fbq('track', 'PageView');
            `}
          </Script>
          <noscript>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              height="1"
              width="1"
              style={{ display: 'none' }}
              alt=""
              src={`https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`}
            />
          </noscript>
        </>
      ) : null}
      <Suspense fallback={null}>
        <TrackingInner pixelId={pixelId} />
      </Suspense>
    </>
  );
}
