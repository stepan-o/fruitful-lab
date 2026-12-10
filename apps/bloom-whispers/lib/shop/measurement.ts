import { defaultPinterestFields, hasPinRefusal } from "./regional-browser";
import { getChoices, hasGpc } from "./cookies";
import { choiceVersion, permittedField } from "./cookie-policy.mjs";
import { cartCampaign } from "./cart-campaign";
import { checkoutAttribution } from "./browser";

export function shopMeasurementFields() {
  const saved=getChoices();
  const p=saved ? {...saved,pinterest:saved.pinterest && !hasPinRefusal()}:null;
  const regional=!p && defaultPinterestFields();
  if(regional) return {measurementVersion:choiceVersion,...regional};
  const attribution = p && (p.analytics || p.pinterest)
    ? Object.fromEntries(Object.entries(checkoutAttribution(true,cartCampaign(true,Date.now(),p))).filter(([key])=>permittedField(key,p.analytics,p.pinterest))) : {};
  return {measurementVersion:choiceVersion,attribution,...(hasGpc() || hasPinRefusal()?{pinterestDisabled:true}:{})};
}
