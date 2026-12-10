import { getChoices } from "./cookies";
import { choiceVersion, permittedField } from "./cookie-policy.mjs";
import { cartCampaign } from "./cart-campaign";
import { checkoutAttribution } from "./browser";

export function shopMeasurementFields() {
  const p=getChoices();
  const attribution = p && (p.analytics || p.pinterest)
    ? Object.fromEntries(Object.entries(checkoutAttribution(true,cartCampaign(true,Date.now(),p))).filter(([key])=>permittedField(key,p.analytics,p.pinterest))) : {};
  return {measurementVersion:choiceVersion,attribution};
}
