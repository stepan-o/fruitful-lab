import { retryDelivery } from "../../../server/shop/handlers.mjs";
export function onRequest({ request, env }) { return retryDelivery(request, env); }
