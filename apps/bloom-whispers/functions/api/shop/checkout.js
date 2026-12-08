import { checkout } from "../../../server/shop/handlers.mjs";
export function onRequest({ request, env }) { return checkout(request, env); }
