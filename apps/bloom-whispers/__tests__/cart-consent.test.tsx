import { CookiePreferences } from "@/components/CookiePreferences";
import { saveChoices } from "@/lib/shop/cookies";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ShopCart } from "@/components/shop/Cart";

it("keeps a tagged cart across visits, remembers sitewide choices, and measures only the actual page", async () => {
  const key="bw-shop-cart-campaign-v1", catalog=[{id:"BW-013",name:"Moody Poppies",slug:"moody-vintage-poppies",amount:489}];
  const tag=jest.fn(), oldTag=process.env.NEXT_PUBLIC_PINTEREST_TAG_ID;
  const realFetch=global.fetch, mock=jest.fn().mockResolvedValue({ok:false,json:async()=>({message:"Mock checkout"})});
  const originalShow=Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype,"showModal");
  Object.defineProperty(HTMLDialogElement.prototype,"showModal",{configurable:true,value:function(this:HTMLDialogElement){this.open=true;}});
  try {
    global.fetch=mock;Object.assign(window,{pintrk:tag});process.env.NEXT_PUBLIC_PINTEREST_TAG_ID="1234";
    window.history.replaceState(null,"","/shop/moody-vintage-poppies/?utm_source=pinterest&epik=sample");
    localStorage.setItem("bw-shop-cart-v1",JSON.stringify(["BW-013"]));
    const first=render(<><CookiePreferences/><ShopCart catalog={catalog} mode="live"/></>);
    fireEvent.click(screen.getByRole("button",{name:/^Cart/}));
    expect(localStorage.getItem(key)).toBeNull();expect(tag).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button",{name:"Accept all"}));
    await waitFor(()=>expect(tag).toHaveBeenCalledWith("track","pagevisit",expect.objectContaining({product_id:"BW-013"})));
    expect(localStorage.getItem(key)).toContain("sample");
    first.unmount();window.history.replaceState(null,"","/shop/");
    render(<ShopCart catalog={catalog} mode="live"/>);fireEvent.click(screen.getByRole("button",{name:/^Cart/}));
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(tag).toHaveBeenCalledWith("track","pagevisit");
    fireEvent.click(screen.getByRole("button",{name:/^Checkout/}));await screen.findByRole("alert");
    expect(JSON.parse(mock.mock.calls.find(c=>c[0]==="/api/shop/checkout")![1].body).attribution).toMatchObject({utm_source:"pinterest",epik:"sample"});
    act(()=>{saveChoices(false,false);});expect(localStorage.getItem(key)).toBeNull();
  } finally {
    document.cookie="bw_cookie_choices=; Path=/; Max-Age=0";global.fetch=realFetch;localStorage.clear();delete (window as Window & {pintrk?:unknown}).pintrk;
    if(oldTag===undefined) delete process.env.NEXT_PUBLIC_PINTEREST_TAG_ID;else process.env.NEXT_PUBLIC_PINTEREST_TAG_ID=oldTag;
    if(originalShow)Object.defineProperty(HTMLDialogElement.prototype,"showModal",originalShow);else Reflect.deleteProperty(HTMLDialogElement.prototype,"showModal");
  }
});
