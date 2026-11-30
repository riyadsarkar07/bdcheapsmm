import { unstable_cache } from "next/cache";
import { publicRefillButtons } from "./public-refill-catalog";

export const listingUrl = "https://my.smmfollowom.com/services";
export const readListing = unstable_cache(async () => {
  const response = await fetch(listingUrl, {cache:"no-store",signal:AbortSignal.timeout(18000)});
  if (!response.ok || !response.body) throw Error("Catalog unavailable");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let html = "", bytes = 0;
  while (true) {
    const {done,value} = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 12_000_000) {await reader.cancel();throw Error("Catalog too large");}
    html += decoder.decode(value,{stream:true});
  }
  const buttons = publicRefillButtons(html + decoder.decode());
  if (!Object.keys(buttons).length) throw Error("No explicit refill labels");
  return {buttons, checkedAt:new Date().toISOString()};
},["smmfollowom-public-refill-buttons-v1"],{revalidate:3600});

