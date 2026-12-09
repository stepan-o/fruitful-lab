"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
const clarityProjectId = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID?.trim();

function hasValue(value: string | undefined) {
  return Boolean(value && value.length > 0);
}

export function DirectTracking() {
  const pathname = usePathname();
  // Private receipt links and order identifiers must not reach page/session trackers.
  if (pathname?.startsWith("/shop/order")) return null;
  return (
    <>
      {hasValue(gaMeasurementId) ? (
        <>
          <Script
            id="bloom-ga-loader"
            src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
            strategy="afterInteractive"
          />
          <Script
            id="bloom-ga-config"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', ${JSON.stringify(gaMeasurementId)});
              `,
            }}
          />
        </>
      ) : null}

      {hasValue(clarityProjectId) ? (
        <Script
          id="bloom-clarity"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(c,l,a,r,i,t,y){
                c[a] = c[a] || function(){ (c[a].q = c[a].q || []).push(arguments); };
                t = l.createElement(r);
                t.async = 1;
                t.src = "https://www.clarity.ms/tag/" + i;
                y = l.getElementsByTagName(r)[0];
                y.parentNode.insertBefore(t, y);
              })(window, document, "clarity", "script", ${JSON.stringify(clarityProjectId)});
            `,
          }}
        />
      ) : null}
    </>
  );
}
