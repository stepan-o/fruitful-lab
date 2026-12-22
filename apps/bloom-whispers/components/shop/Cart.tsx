"use client";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cartCampaign, forgetCartCampaign } from "@/lib/shop/cart-campaign";
import { optedInShopVisit } from "@/lib/shop/pinterest";
import { useChoices } from "@/lib/shop/cookies";
import { shopMeasurementFields } from "@/lib/shop/measurement";
import { campaignQuery } from "@/lib/shop/campaign.mjs";
import { formatPrice } from "@/lib/shop/catalog.mjs";
import listing from "./ProductListing.module.css";
import styles from "./Cart.module.css";
import { CheckoutButton } from "./CheckoutButton";

type Item = {id:string; name:string; slug:string; amount:number};
const storageKey="bw-shop-cart-v1", change="bw-cart-change", pending="bw-cart-pending-v1";
function readIds():string[] {
  try { const value:unknown=JSON.parse(localStorage.getItem(storageKey)||"[]"); return Array.isArray(value)?Array.from(new Set(value.filter((v):v is string=>typeof v==="string"))).slice(0,30):[]; } catch { return []; }
}
let memory:string[]=[];
function ids(){try{if(localStorage.getItem(storageKey)===null)return memory;}catch{return memory;}return readIds();}
function save(value:string[], open=false){if(!value.length)forgetCartCampaign();memory=value;try{localStorage.setItem(storageKey,JSON.stringify(value));}catch{}window.dispatchEvent(new CustomEvent(change,{detail:{open}}));}
export function clearPaidCart(orderId:string,purchased:string[]){
  try{if(sessionStorage.getItem(pending)!==orderId)return;sessionStorage.removeItem(pending);save(ids().filter(id=>!purchased.includes(id)));}catch{}
}
function listenToCart(update: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== storageKey && event.key !== null) return;
    memory = readIds();
    update();
  };
  window.addEventListener(change, update);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(change, update);
    window.removeEventListener("storage", onStorage);
  };
}

// Both controls read the same stable snapshot. The server has no cart or dialog portal.
function useCartIds(): string[] | null {
  const snapshot = useSyncExternalStore(listenToCart, () => JSON.stringify(ids()), () => null);
  return snapshot === null ? null : JSON.parse(snapshot);
}

export function BuySetNow({ id }: { id: string }) {
  const hasOtherItems = useCartIds()?.some(item => item !== id);
  return <div id="single-item-checkout">
    <CheckoutButton productId={id} mode="live" listing secondary
      buyLabel={hasOtherItems ? "Buy this set separately" : "Buy this set now"} />
    {hasOtherItems && <p className={listing.separateNote}>Only this set will be purchased. Your cart stays saved.</p>}
  </div>;
}

export function AddToCart({id, price}:{id:string; price?:string}) {
  return <div className={listing.checkout}><button type="button" className={listing.buy} onClick={()=>save([...new Set([...ids(),id])],true)}>Add to cart{price && <span className={listing.actionPrice}> · {price}</span>}</button></div>;
}

export function ShopCart({catalog,mode}:{catalog:Item[];mode:"test"|"live"}) {
  const selected = useCartIds();
  const mounted = selected !== null;
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[back,setBack]=useState("/shop/");
  const dialog=useRef<HTMLDialogElement>(null),entry=useRef<HTMLElement|null>(null),inFlight=useRef(false);
  const pathname=usePathname();
  const choice=useChoices();
  function show(){
    const node=dialog.current;if(!node||node.open)return;
    entry.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
    const tags=campaignQuery(location.search);setBack("/shop/"+(tags?"?"+tags:""));setError("");
    node.showModal();
  }
  function close(){dialog.current?.close();}
  useEffect(()=>{
    const openCart = (event: Event) => { if ((event as CustomEvent).detail?.open) show(); };
    window.addEventListener(change, openCart);
    return () => window.removeEventListener(change, openCart);
  },[]);
  useEffect(()=>{if(mounted && new URLSearchParams(location.search).get("cart")==="open")show();},[mounted]);
  const items=(selected ?? []).map(id=>catalog.find(x=>x.id===id)).filter((x):x is Item=>!!x);
  useEffect(()=>{
    if(mode!=="live" || !/^\/shop(?:\/|$)/.test(location.pathname) || location.pathname.startsWith("/shop/order")) return;
    const analytics=choice[0]==="1", pinterest=choice[1]==="1";
    if(analytics || pinterest) cartCampaign(true,Date.now(),{analytics,pinterest});
    if(!pinterest) return;
    const path=location.pathname.replace(/\/$/,"");
    if(path==="/shop") optedInShopVisit();
    else {
      const product=catalog.find(p=>path==="/shop/"+p.slug);
      if(product) optedInShopVisit(product.id);
    }
  },[choice,mode,pathname,catalog]);
  async function checkout(){
    if(inFlight.current||!items.length)return;inFlight.current=true;setBusy(true);setError("");
    try{
      const r=await fetch("/api/shop/checkout",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({productIds:items.map(p=>p.id),...shopMeasurementFields()})});
      const d=await r.json();if(!r.ok||!d.ok||d.mode!==mode||new URL(d.url).origin!=="https://checkout.stripe.com")throw Error(d.message||"Checkout is temporarily unavailable. Your cart is saved.");
      try{sessionStorage.setItem(pending,d.orderId);}catch{}location.assign(d.url);
    }catch(err){setError(err instanceof Error?err.message:"Please try again. Your cart is saved.");inFlight.current=false;setBusy(false);}
  }
  return <><button className={styles.trigger} type="button" aria-haspopup="dialog" onClick={show}>
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>
    Cart <span>({items.length})</span></button>
    {mounted && createPortal(<dialog ref={dialog} className={styles.panel} aria-labelledby="bw-cart-title" onClose={()=>{entry.current?.focus({preventScroll:true});}} onClick={e=>{if(e.target===dialog.current){const r=dialog.current.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}}}>
      <div className={styles.wrap}><header className={styles.heading}><div><p>Bloom Whispers</p><h2 id="bw-cart-title">Your cart</h2></div><button autoFocus className={styles.close} type="button" aria-label="Close cart" onClick={close}>×</button></header>
      <div className={styles.body}>{items.length ? <><p className={styles.count}>{items.length} digital {items.length===1?"item":"items"}</p>
      <ul className={styles.items}>{items.map(p=><li key={p.id}>
        {/* The same framed thumbnail used in the shop grid. */}
        <Image unoptimized src={`/assets/shop/grid/${p.slug}-first.webp`} width={80} height={80} alt="" />
        <div><h3>{p.name}</h3><button type="button" disabled={busy} aria-label={`Remove ${p.name}`} onClick={()=>save(ids().filter(id=>id!==p.id))}>Remove</button></div>
        <strong>{formatPrice(p.amount,"usd")}</strong></li>)}</ul></>:
        <div className={styles.empty}><h3>Your cart is empty</h3><p>Choose a print and it will appear here.</p></div>}</div>
      <footer className={styles.footer}>{items.length>0&&<><div className={styles.total}><span>Total</span><strong>{formatPrice(items.reduce((a,p)=>a+p.amount,0),"usd")}</strong></div>
        <p className={styles.note}>Tax included. Download links arrive by email.</p>
        {error&&<div role="alert"><p>{error}</p>{mode==="live"&&<p>You can also buy each item separately. Use the separate purchase option on its product page.</p>}</div>}<button type="button" className={styles.pay} disabled={busy} onClick={checkout}>{busy?"Opening checkout…":"Checkout"} <span aria-hidden="true">→</span></button></>}
        <Link className={styles.continue} href={back} onClick={e=>{close();if(pathname?.replace(/\/$/,"")==="/shop")e.preventDefault();}}>Continue shopping</Link>
        {mode==="test"&&<small className={styles.preview}>Shop preview · No real charge</small>}
      </footer></div>
    </dialog>,document.body)}</>;
}
