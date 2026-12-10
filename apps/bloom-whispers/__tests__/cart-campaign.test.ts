import { cartCampaign, cartCheckoutAttribution, forgetCartCampaign } from "@/lib/shop/cart-campaign";
import { optedInShopVisit } from "@/lib/shop/pinterest";

const route = (p:string) => window.history.replaceState(null,"",p);
const key="bw-shop-cart-campaign-v1";
afterEach(()=>{localStorage.clear();jest.restoreAllMocks();delete (window as Window & {pintrk?:unknown}).pintrk;});

it("persists only allowlisted fields after consent and reuses them for an opted-in return",()=>{
  const now=Date.now();
  route("/shop/print/?utm_campaign=flowers&epik=example&email=private&gclid=click&unknown=no");
  expect(cartCheckoutAttribution(false)).toEqual({});
  expect(localStorage.getItem(key)).toBeNull();
  expect(cartCampaign(true,now)).toContain("utm_campaign=flowers");
  expect(localStorage.getItem(key)).not.toMatch(/private|email|unknown/);
  route("/shop/");
  expect(cartCheckoutAttribution(false)).toEqual({});
  expect(cartCheckoutAttribution(true)).toMatchObject({utm_campaign:"flowers",epik:"example",gclid:"click"});
  expect(cartCampaign(true,now+7*24*3600000)).toBe("");
  expect(localStorage.getItem(key)).toBeNull();
});
it("replaces a campaign as a whole, excludes private URLs, and forgets it on withdrawal",()=>{
  route("/shop/?utm_campaign=one&epik=one");cartCampaign(true);
  route("/shop/new-print/?utm_campaign=two&gclid=two");expect(cartCampaign(true)).toBe("utm_campaign=two&gclid=two");
  route("/shop/order/?utm_campaign=receipt&access=private");expect(cartCampaign(true)).toBe("utm_campaign=two&gclid=two");
  forgetCartCampaign();route("/shop/");expect(cartCampaign(true)).toBe("");expect(localStorage.getItem(key)).toBeNull();
});
it("ignores malformed state and supports current-visit attribution if storage is unavailable",()=>{
  route("/shop/");localStorage.setItem(key,"{broken");expect(cartCampaign(true)).toBe("");expect(localStorage.getItem(key)).toBeNull();
  jest.spyOn(Storage.prototype,"getItem").mockImplementation(()=>{throw new Error("storage blocked");});
  route("/shop/?utm_campaign=current");expect(cartCheckoutAttribution(true)).toMatchObject({utm_campaign:"current"});
});
it("records a grid and a real product visit once each, never cart contents or a payment",()=>{
  const tag=jest.fn();Object.assign(window,{pintrk:tag});
  route("/shop/");optedInShopVisit("BW-fake","1234");expect(tag).not.toHaveBeenCalled();
  optedInShopVisit(undefined,"1234");optedInShopVisit(undefined,"1234");
  route("/shop/test-flower/");optedInShopVisit("BW-013","1234");optedInShopVisit("BW-013","1234");
  route("/shop/order/");optedInShopVisit(undefined,"1234");optedInShopVisit("BW-013","1234");
  route("/contact/");optedInShopVisit(undefined,"1234");
  expect(tag.mock.calls.filter(call=>call[0]==="track")).toEqual([["track","pagevisit"],["track","pagevisit",{product_id:"BW-013",line_items:[{product_id:"BW-013"}]}]]);
});
