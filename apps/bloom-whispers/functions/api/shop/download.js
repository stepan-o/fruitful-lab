import { download } from "../../../server/shop/handlers.mjs";
export function onRequest({ request, env }) { return download(request, env); }
