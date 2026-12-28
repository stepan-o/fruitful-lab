import { availability } from "../../../server/shop/handlers.mjs";
export function onRequest({ request, env }) { return availability(request, env); }
