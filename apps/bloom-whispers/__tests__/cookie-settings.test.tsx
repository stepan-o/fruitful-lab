import { rememberPinChoice } from "@/lib/shop/regional-browser";
import { fireEvent, render, screen } from "@testing-library/react";
import { CookiePreferences } from "@/components/CookiePreferences";
import { shopMeasurementFields } from "@/lib/shop/measurement";
import { getChoices } from "@/lib/shop/cookies";

afterEach(()=>{
  rememberPinChoice(true);
  document.cookie="bw_cookie_choices=; Path=/; Max-Age=0";
  document.cookie="bw_pin_off=; Path=/; Max-Age=0"; localStorage.clear();
  Reflect.deleteProperty(navigator,"globalPrivacyControl");
});
it.each([[true,false],[false,true],[true,true],[false,false]])("keeps saved analytics %s and Pinterest %s separate", (a,p) => {
  history.replaceState(null,"","/shop/?utm_source=qa&epik=pin&gclid=ga");
  const first=render(<CookiePreferences/>);
  fireEvent.click(screen.getByText("Customize"));
  if(a)fireEvent.click(screen.getByLabelText(/Analytics \(Google/));
  if(p)fireEvent.click(screen.getByLabelText(/Advertising \(Pinterest/));
  fireEvent.click(screen.getByText("Save choices"));
  expect(getChoices()).toMatchObject({analytics:a,pinterest:p});
  const attr=shopMeasurementFields().attribution;
  expect(attr.epik).toBe(p?"pin":undefined);expect(attr.gclid).toBe(a?"ga":undefined);
  expect(attr.utm_source).toBe(a||p?"qa":undefined);
  first.unmount();render(<CookiePreferences/>);
  expect(screen.queryByText("Accept all")).toBeNull();
  fireEvent.click(screen.getByRole("button",{name:"Cookie settings"}));
  expect((screen.getByLabelText(/Analytics \(Google/) as HTMLInputElement).checked).toBe(a);
  expect((screen.getByLabelText(/Advertising \(Pinterest/) as HTMLInputElement).checked).toBe(p);
});
it("honors Global Privacy Control on accept all",()=>{
  Object.defineProperty(navigator,"globalPrivacyControl",{value:true,configurable:true});
  render(<CookiePreferences/>);
  fireEvent.click(screen.getByText("Accept all"));
  expect(getChoices()).toMatchObject({analytics:true,pinterest:false});
  fireEvent.click(screen.getByRole("button",{name:"Cookie settings"}));
  expect(screen.getByLabelText(/Advertising \(Pinterest/)).toBeDisabled();
});
