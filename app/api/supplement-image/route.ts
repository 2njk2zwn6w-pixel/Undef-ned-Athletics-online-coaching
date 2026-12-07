import { NextResponse } from "next/server";

export const revalidate = 86400;
const ORIGIN = "https://drsupplement.com.tr";
const ALLOWED_IMAGE_HOSTS = new Set(["cdn.myikas.com","drsupplement.com.tr","www.drsupplement.com.tr"]);
const safeUrl = (value:string) => {
  try { const url=new URL(value,ORIGIN);return url.protocol==="https:" && ALLOWED_IMAGE_HOSTS.has(url.hostname)?url.toString():null; }
  catch{return null;}
};
function metadata(html:string,property:string):string|null {
  const tags=html.match(/<meta\b[^>]*>/gi)||[];
  for(const tag of tags){
    const attrs=Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1].toLowerCase(),m[2]??m[3]??""]));
    if(attrs.property===property||attrs.name===property)return attrs.content||null;
  }
  return null;
}
export async function GET(request:Request){
  const slug=new URL(request.url).searchParams.get("slug")||"";
  if(!/^\/[a-z0-9-]{3,120}$/.test(slug))return NextResponse.json({image:null},{status:400});
  try{
    const response=await fetch(ORIGIN+slug,{next:{revalidate:86400},headers:{"Accept":"text/html"},signal:AbortSignal.timeout(6500)});
    if(!response.ok || !response.headers.get("content-type")?.includes("text/html"))return NextResponse.json({image:null});
    const finalUrl=new URL(response.url);
    if(!["drsupplement.com.tr","www.drsupplement.com.tr"].includes(finalUrl.hostname))return NextResponse.json({image:null});
    const html=(await response.text()).slice(0,1200000);
    const image=safeUrl(metadata(html,"og:image")||metadata(html,"twitter:image")||"");
    return NextResponse.json({image},{headers:{"Cache-Control":"public, max-age=3600, s-maxage=86400"}});
  }catch{return NextResponse.json({image:null});}
}
