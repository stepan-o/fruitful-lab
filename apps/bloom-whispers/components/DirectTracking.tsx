"use client";
import Script from "next/script";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useChoices } from "@/lib/shop/cookies";

const ga=process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
const clarity=process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID?.trim();
export function DirectTracking() {
  const path=usePathname(), flags=useChoices(), prior=useRef("");
  const privatePage=path?.startsWith("/shop/order") || path?.startsWith("/content-hq");
  useEffect(()=>{
    const old=prior.current; prior.current=flags;
    const stopAnalytics=old[0]==="1" && (flags[0]!=="1" || privatePage);
    const stopAds=old[1]==="1" && (flags[1]!=="1" || privatePage);
    if(stopAnalytics || stopAds) {
      const w=window as Window & {gtag?:(...p:unknown[])=>void;clarity?:(...p:unknown[])=>void};
      if(stopAnalytics) {
        if(ga) Reflect.set(w,"ga-disable-"+ga,true);
        w.gtag?.("consent","update",{analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
        w.clarity?.("consentv2",{ad_Storage:"denied",analytics_Storage:"denied"});
      }
      // Unload already-running third-party scripts, including in another open tab.
      location.reload();
    }
  },[flags,privatePage]);
  if(privatePage || flags[0]!=="1") return null;
  return <>
    {ga && <><Script id="bloom-ga-config" strategy="afterInteractive">{`
      window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments)};
      gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
      gtag('js',new Date());gtag('config',${JSON.stringify(ga)},{allow_google_signals:false,allow_ad_personalization_signals:false});`}</Script>
      <Script id="bloom-ga-loader" strategy="afterInteractive" src={"https://www.googletagmanager.com/gtag/js?id="+ga}/></>}
    {clarity && <Script id="bloom-clarity" strategy="afterInteractive">{`
      (function(w,d,i){w.clarity=w.clarity||function(){(w.clarity.q=w.clarity.q||[]).push(arguments)};
      w.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'granted'});
      var s=d.createElement('script');s.async=true;s.src='https://www.clarity.ms/tag/'+i;d.head.appendChild(s)})(window,document,${JSON.stringify(clarity)});`}</Script>}
  </>;
}
