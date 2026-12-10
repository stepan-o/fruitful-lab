import { fireEvent,render,screen,waitFor } from "@testing-library/react";
import { CookiePreferences } from "@/components/CookiePreferences";
import { shopMeasurementFields } from "@/lib/shop/measurement";
import { rememberPinChoice, suspendRegionalNotice } from "@/lib/shop/regional-browser";
import { noticeVersion } from "@/lib/shop/pinterest-region.mjs";
const realFetch=global.fetch;
beforeEach(()=>{
  rememberPinChoice(true);suspendRegionalNotice();localStorage.clear();document.cookie="bw_cookie_choices=; Path=/; Max-Age=0";
  history.replaceState(null,"","/shop/?epik=test-click&email=exclude");
});
afterEach(()=>{global.fetch=realFetch;Reflect.deleteProperty(navigator,"globalPrivacyControl");});
it.each([["opt-out",false,true],["opt-out",true,false],["opt-in",false,false],["opt-in",true,false]])("applies %s on ignored/essential %s",async(region,decline,expected)=>{
  const mock=jest.fn().mockResolvedValue({ok:true,json:async()=>({mode:region,gpc:false,notice:noticeVersion})});global.fetch=mock;
  render(<CookiePreferences/>);await waitFor(()=>expect(mock).toHaveBeenCalled());
  if(region==="opt-out")await screen.findByText(/If you buy after clicking/);
  if(decline)fireEvent.click(screen.getByRole("button",{name:"Essential only"}));
  const fields=shopMeasurementFields();
  expect(fields.attribution).toEqual(expected?{epik:"test-click"}:{});
  if(expected)expect(fields).toMatchObject({pinterestNotice:noticeVersion});
  expect(document.querySelector("script[src*=pinimg],script[src*=googletagmanager],script[src*=clarity]")).toBeNull();
});
