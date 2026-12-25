import { orderDetails } from "../../../server/shop/handlers.mjs";
export function onRequest({ request, env }) { return orderDetails(request, env); }
