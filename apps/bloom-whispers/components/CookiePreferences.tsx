"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { getChoices, hasGpc, saveChoices, useChoices } from "@/lib/shop/cookies";
import { noticeVersion } from "@/lib/shop/pinterest-region.mjs";
import { clearRegionalVisit, hasPinRefusal, noteRegionalNotice, suspendRegionalNotice, withdrawPendingPinterest } from "@/lib/shop/regional-browser";
import styles from "./CookiePreferences.module.css";

export function CookiePreferences() {
  const flags=useChoices(), path=usePathname();
  const [ready,setReady]=useState(false),[mode,setMode]=useState<"auto"|"edit"|"closed">("auto");
  const [reportedOff,setReportedOff]=useState(false);
  const [analytics,setAnalytics]=useState(false),[ads,setAds]=useState(false),[message,setMessage]=useState("");
  const launch=useRef<HTMLButtonElement>(null), title=useRef<HTMLHeadingElement>(null);
  useEffect(()=>setReady(true),[]);
  useEffect(()=>{if(mode==="edit") title.current?.focus({preventScroll:true});},[mode]);
  const privatePage=path?.startsWith("/shop/order") || path?.startsWith("/content-hq");
  const [policy,setPolicy]=useState<{path:string|null;regional:boolean;gpc:boolean}|null>(null);
  const regional=!!policy && policy.path===path && policy.regional && !hasGpc() && !hasPinRefusal();
  const gpc=hasGpc() || (!!policy && policy.path===path && policy.gpc);
  const visible=ready && (mode==="edit" || (!flags && !hasPinRefusal() && mode==="auto"));
  useEffect(()=>{
    if(privatePage || typeof fetch!=="function")return;
    let active=true;
    const controller=new AbortController();
    const refresh=async()=>{
      try{
        const r=await fetch("/api/shop/pinterest-region",{credentials:"same-origin",cache:"no-store",signal:controller.signal});
        if(!r.ok || !active)return;
        const d=await r.json();if(!active)return;
        const regional=d.mode==="opt-out" && d.notice===noticeVersion && !d.gpc && !hasGpc() && !hasPinRefusal();
        if(!regional)clearRegionalVisit();
        if(d.gpc || hasGpc() || hasPinRefusal())withdrawPendingPinterest();
        setPolicy({path,regional,gpc:d.gpc===true});
      }catch{if(active){suspendRegionalNotice();setPolicy(null);}}
    };
    void refresh();window.addEventListener("pageshow",refresh);
    return ()=>{active=false;controller.abort();suspendRegionalNotice();window.removeEventListener("pageshow",refresh);};
  },[path,privatePage]);
  useEffect(()=>{
    if(!privatePage && regional && visible && !flags){
      noteRegionalNotice();
      document.addEventListener("visibilitychange",noteRegionalNotice);
      return ()=>{suspendRegionalNotice();document.removeEventListener("visibilitychange",noteRegionalNotice);};
    }
    suspendRegionalNotice();
  },[path,privatePage,regional,visible,flags]);
  if(privatePage)return null;
  const edit=()=>{const p=getChoices();setAnalytics(!!p?.analytics);setAds(!!p?.pinterest);setMessage("");setMode("edit");};
  const finish=(a:boolean,p:boolean)=>{
    const ok=saveChoices(a,p && !gpc);
    setReportedOff(ok && !p);
    if(!ok && (a||p||getChoices())){setMessage("Your browser could not save these choices. Check your browser’s cookie settings and try again.");return;}
    setMode("closed"); if(mode==="edit" && launch.current) launch.current.focus({preventScroll:true});
  };
  return <><button type="button" className={styles.launch} ref={launch} aria-expanded={visible} onClick={edit}>Cookie settings</button> <span aria-hidden="true">·</span> <button type="button" className={styles.launch} onClick={()=>finish(!!getChoices()?.analytics,false)}>Do Not Sell or Share My Personal Information</button>{reportedOff && <span role="status"> Pinterest sharing is off for this browser.</span>}
    {visible && createPortal(<section className={styles.panel} aria-labelledby="bw-cookie-title">
      <h2 id="bw-cookie-title" ref={title} tabIndex={-1}>{mode==="edit"?"Cookie settings":"Your cookie choices"}</h2>
      {regional && !flags ? <p data-pin-notice="regional">If you buy after clicking a Pinterest ad, we share the purchase amount, a coded version of your email and available click information with Pinterest to measure and target ads. Choose <strong>Essential only</strong> to turn this off. Google Analytics, Microsoft Clarity and optional browsing tags stay off unless you allow them. <a href="/privacy/#purchase-measurement">Privacy details</a></p>
      : <p>Essential cookies keep your cart working. You can allow Google Analytics and Microsoft Clarity to measure visits, and Pinterest to measure purchases and target ads. <a href="/privacy/#purchase-measurement">Privacy details</a></p>}
      {mode==="edit" && <div className={styles.choices}>
        <label><input type="checkbox" checked={analytics} onChange={e=>setAnalytics(e.target.checked)}/> Analytics (Google Analytics and Clarity)</label>
        <label><input type="checkbox" checked={ads && !gpc} disabled={gpc} onChange={e=>setAds(e.target.checked)}/> Advertising (Pinterest)</label>
      </div>}
      {gpc && <p>Pinterest advertising is off because your browser sends Global Privacy Control.</p>}
      {message && <p role="status">{message}</p>}
      <div className={styles.buttons}>{mode==="edit"?<button type="button" onClick={()=>finish(analytics,ads)}>Save choices</button>:<>
        <button type="button" onClick={()=>finish(true,true)}>Accept all</button><button type="button" onClick={()=>finish(false,false)}>Essential only</button><button type="button" onClick={edit}>Customize</button></>}</div>
    </section>,document.body)}</>;
}
