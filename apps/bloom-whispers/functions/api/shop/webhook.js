import { webhook } from "../../../server/shop/handlers.mjs";
export function onRequest({ request, env }) { return webhook(request, env); }
