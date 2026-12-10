import { pinterestPolicy } from "../../../server/shop/regional-pinterest.mjs";
export function onRequest({request,env}) {return pinterestPolicy(request,env);}
