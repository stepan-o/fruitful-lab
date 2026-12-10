"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { getChoices, hasGpc, saveChoices, useChoices } from "@/lib/shop/cookies";
import styles from "./CookiePreferences.module.css";

export function CookiePreferences() {
  const flags=useChoices(), path=usePathname();
  const [ready,setReady]=useState(false),[mode,setMode]=useState<"auto"|"edit"|"closed">("auto");
  const [analytics,setAnalytics]=useState(false),[ads,setAds]=useState(false),[message,setMessage]=useState("");
  const launch=useRef<HTMLButtonElement>(null), title=useRef<HTMLHeadingElement>(null);
  useEffect(()=>setReady(true),[]);
  useEffect(()=>{if(mode==="edit") title.current?.focus({preventScroll:true});},[mode]);
  if(path?.startsWith("/shop/order") || path?.startsWith("/content-hq")) return null;
  const visible=ready && (mode==="edit" || (!flags && mode==="auto"));
  const edit=()=>{const p=getChoices();setAnalytics(!!p?.analytics);setAds(!!p?.pinterest);setMessage("");setMode("edit");};
  const finish=(a:boolean,p:boolean)=>{
    const ok=saveChoices(a,p);
    if(!ok && (a||p||getChoices())){setMessage("Your browser could not save these choices. Check your browser’s cookie settings and try again.");return;}
    setMode("closed"); if(mode==="edit" && launch.current) launch.current.focus({preventScroll:true});
  };
  return <><button type="button" className={styles.launch} ref={launch} aria-expanded={visible} onClick={edit}>Cookie settings</button>
    {visible && createPortal(<section className={styles.panel} aria-labelledby="bw-cookie-title">
      <h2 id="bw-cookie-title" ref={title} tabIndex={-1}>{mode==="edit"?"Cookie settings":"Your cookie choices"}</h2>
      <p>Essential cookies keep your cart working. With your permission, Google Analytics and Microsoft Clarity help us understand visits, and Pinterest measures which ads lead to sales. <a href="/privacy/#purchase-measurement">Privacy details</a></p>
      {mode==="edit" && <div className={styles.choices}>
        <label><input type="checkbox" checked={analytics} onChange={e=>setAnalytics(e.target.checked)}/> Analytics (Google Analytics and Clarity)</label>
        <label><input type="checkbox" checked={ads && !hasGpc()} disabled={hasGpc()} onChange={e=>setAds(e.target.checked)}/> Advertising (Pinterest)</label>
      </div>}
      {hasGpc() && <p>Pinterest advertising is off because your browser sends Global Privacy Control.</p>}
      {message && <p role="status">{message}</p>}
      <div className={styles.buttons}>{mode==="edit"?<button type="button" onClick={()=>finish(analytics,ads)}>Save choices</button>:<>
        <button type="button" onClick={()=>finish(true,true)}>Accept all</button><button type="button" onClick={()=>finish(false,false)}>Essential only</button><button type="button" onClick={edit}>Customize</button></>}</div>
    </section>,document.body)}</>;
}
