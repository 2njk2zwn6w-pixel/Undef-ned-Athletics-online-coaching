import { ImageResponse } from "next/og";
import { createElement } from "react";

export const runtime = "edge";
export function GET() {
 const size = 192;
 const font = Math.round(size * .29);
 const ring = Math.round(size * .69);
 return new ImageResponse(
  createElement("div",{
   style:{width:"100%",height:"100%",display:"flex",alignItems:"center",justifyContent:"center",
     background:"radial-gradient(circle at 36% 18%, #292720 0%, #11151b 56%, #090b10 100%)",
     color:"#e2c184",fontFamily:"Arial, sans-serif",position:"relative"}
  },
   createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"center",
    width:ring,height:ring,borderRadius:"50%",border:`${Math.max(3,Math.round(size*.013))}px solid #c8a45d`,
    boxShadow:"0 0 0 "+Math.round(size*.028)+"px #c8a45d1f",background:"#111419"}},
    createElement("span",{style:{fontSize:font,fontWeight:900,letterSpacing:"-.16em",paddingRight:font*.16,
    background:"linear-gradient(145deg,#fff0c5,#e2c184 52%,#a8793e)",backgroundClip:"text",color:"transparent"}}, "UA")
   )
  ),
  {width:size,height:size}
 );
}
