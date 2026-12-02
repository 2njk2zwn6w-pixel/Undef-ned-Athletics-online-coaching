import { findExtraMovement } from "@/lib/coaching/exercise-catalog-extra";
export const dynamic = "force-static";
export const revalidate = false;

type Point = readonly [number, number];
const GOLD = "#ddbd78";
const escapeXml = (text: string) => text.replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[char] || char));

type Pose = { head: Point; neck: Point; shoulder: Point; elbow: Point; hand: Point; hip: Point; knee: Point; foot: Point; backElbow?: Point; backHand?: Point; otherKnee?: Point; otherFoot?: Point };
const at = (x:number,y:number):Point => [x,y];
function pose(motion:string, end:boolean):Pose {
 const p:Pose={head:at(240,129),neck:at(240,174),shoulder:at(240,207),elbow:at(280,263),hand:at(288,315),hip:at(240,367),knee:at(257,478),foot:at(267,594),backElbow:at(201,263),backHand:at(193,315),otherKnee:at(218,479),otherFoot:at(218,594)};
 switch(motion){
 case "press-flat":case "press-incline":case "press-overhead":
  p.elbow=end?at(275,125):at(313,260);p.hand=end?at(274,56):at(339,198);
  p.backElbow=end?at(204,125):at(168,260);p.backHand=end?at(205,56):at(142,198);
  break;
 case "fly":
  p.elbow=end?at(263,241):at(350,208);p.hand=end?at(254,235):at(405,210);
  p.backElbow=end?at(217,241):at(130,208);p.backHand=end?at(226,235):at(75,210);break;
 case "raise-side":case "raise-rear":case "raise-front":
  p.elbow=end?at(321,218):at(270,280);p.hand=end?at(405,211):at(276,345);
  p.backElbow=end?at(158,218):at(210,280);p.backHand=end?at(75,211):at(203,345);break;
 case "curl":
  p.elbow=at(276,276);p.hand=end?at(290,199):at(291,338);p.backElbow=at(204,276);p.backHand=end?at(190,199):at(189,338);break;
 case "triceps-overhead":
  p.elbow=at(275,125);p.hand=end?at(279,50):at(241,173);
  p.backElbow=at(205,125);p.backHand=end?at(201,50):at(238,173);break;
 case "pushdown":
  p.elbow=at(277,280);p.hand=end?at(285,364):at(283,239);
  p.backElbow=at(203,280);p.backHand=end?at(195,364):at(198,239);break;
 case "row":case "row-cable":case "row-supported":case "face-pull":case "upright-row":
  p.elbow=end?at(320,264):at(310,315);p.hand=end?at(243,282):at(368,357);
  p.backElbow=end?at(160,264):at(170,315);p.backHand=end?at(238,282):at(113,357);break;
 case "pulldown":case "pullup":case "pullover":
  p.elbow=end?at(313,216):at(340,102);p.hand=end?at(305,159):at(373,48);
  p.backElbow=end?at(167,216):at(140,102);p.backHand=end?at(175,159):at(107,48);break;
 case "squat":case "lunge":case "leg-press":case "step-up":
  p.hip=end?at(242,420):at(240,367);p.knee=end?at(320,490):at(257,478);p.foot=end?at(344,594):at(267,594);
  p.otherKnee=end?at(158,485):at(218,479);p.otherFoot=end?at(140,594):at(218,594);break;
 case "hinge":case "back-extension":
  p.shoulder=end?at(338,288):at(240,207);p.neck=end?at(347,266):at(240,174);p.head=end?at(363,227):at(240,129);
  p.elbow=end?at(367,336):at(280,263);p.hand=end?at(377,411):at(288,315);p.backElbow=end?at(313,329):at(201,263);p.backHand=end?at(321,403):at(193,315);break;
 case "leg-curl":case "kickback":case "glute-bridge":
  p.knee=end?at(306,469):at(257,478);p.foot=end?at(334,410):at(267,594);break;
 case "leg-extension":case "leg-raise":
  p.knee=end?at(343,435):at(257,478);p.foot=end?at(416,443):at(267,594);break;
 case "abduction":case "adduction":
  p.knee=end?at(330,461):at(257,478);p.foot=end?at(386,578):at(267,594);
  p.otherKnee=end?at(150,461):at(218,479);p.otherFoot=end?at(94,578):at(218,594);break;
 case "calf":p.foot=end?at(289,582):at(267,594);p.otherFoot=end?at(202,582):at(218,594);break;
 case "crunch":case "twist":
  p.shoulder=end?at(302,241):at(240,207);p.neck=end?at(320,215):at(240,174);p.head=end?at(341,177):at(240,129);break;
 case "pushup":case "plank":case "dips":
  p.shoulder=end?at(315,280):at(240,207);p.neck=end?at(334,263):at(240,174);p.head=end?at(362,236):at(240,129);p.hand=end?at(356,383):at(288,315);break;
 case "shrug":p.shoulder=end?at(240,190):at(240,207);break;
 case "carry":p.hand=end?at(301,332):at(288,315);break;
 }
 return p;
}
const line=(a:Point,b:Point,w:number,color="#b6bfcd") => '<path d="M'+a[0]+' '+a[1]+' L'+b[0]+' '+b[1]+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
const circle=(p:Point,r:number,fill:string)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" fill="'+fill+'"/>';
function figure(motion:string,end:boolean,offset:number) {
 const p=pose(motion,end);
 const core=line(p.neck,p.shoulder,25)+line(p.shoulder,p.hip,39,"#717b8b");
 const limbs=line(p.shoulder,p.elbow,23)+line(p.elbow,p.hand,16)+line(p.shoulder,p.backElbow||p.elbow,23)+line(p.backElbow||p.elbow,p.backHand||p.hand,16)
 +line(p.hip,p.knee,27)+line(p.knee,p.foot,20)+line(p.hip,p.otherKnee||p.knee,27)+line(p.otherKnee||p.knee,p.otherFoot||p.foot,20);
 const joints=[p.shoulder,p.elbow,p.backElbow||p.elbow,p.hip,p.knee,p.otherKnee||p.knee].map(j=>circle(j,12,"#828c9b")).join("");
 const hands=circle(p.hand,13,GOLD)+circle(p.backHand||p.hand,13,GOLD);
 const head=circle(p.head,31,"#a7b0bf")+circle(at(p.head[0]-9,p.head[1]-5),3,"#20252d");
 const floor='<path d="M55 616 H425" stroke="#56606e" stroke-opacity=".55" stroke-width="3"/>';
 const motionCue=end?'<circle cx="402" cy="76" r="24" fill="#a8823b" fill-opacity=".14" stroke="#b79a61"/><path d="m389 76 9 9 17-18" stroke="'+GOLD+'" fill="none" stroke-width="4"/>':'<circle cx="402" cy="76" r="24" fill="#78818c" fill-opacity=".12" stroke="#626d7a"/><text x="402" y="83" font-size="22" text-anchor="middle" font-weight="700" fill="#c0c6d0">1</text>';
 return '<g transform="translate('+offset+' 0)">'+floor+core+limbs+joints+head+hands+motionCue+'</g>';
}
function art(id:string,name:string,category:string,motion:string):string{
 const esc=escapeXml(name),group=escapeXml(category);
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1774" height="887" viewBox="0 0 1774 887" role="img" aria-label="'+esc+' başlangıç ve bitiş pozisyonları">'
 +'<defs><linearGradient id="bg" x2="0.85" y2="1"><stop stop-color="#1b2028"/><stop offset="1" stop-color="#090c12"/></linearGradient><radialGradient id="glow"><stop stop-color="#bc9c6550"/><stop offset="1" stop-color="#13182000"/></radialGradient></defs>'
 +'<rect width="1774" height="887" fill="url(#bg)"/><rect x="2" y="2" width="1770" height="883" rx="26" fill="none" stroke="#b89b6950" stroke-width="3"/>'
 +'<path d="M887 142 V795" stroke="#c2ab7f35" stroke-width="3"/>'
 +'<text x="85" y="89" font-family="Arial,sans-serif" font-weight="700" font-size="29" letter-spacing="4" fill="'+GOLD+'">UNDEFINED ATHLETICS</text>'
 +'<text x="85" y="142" font-family="Arial,sans-serif" font-size="37" font-weight="700" fill="#f0ece5">'+esc+'</text>'
 +'<text x="85" y="179" font-family="Arial,sans-serif" font-size="22" fill="#bfc3cd">'+group+' · ŞEMATİK POZİSYON REHBERİ</text>'
 +'<g transform="translate(170 160) scale(1.35)">'+figure(motion,false,0)+'</g><g transform="translate(1057 160) scale(1.35)">'+figure(motion,true,0)+'</g>'
 +'<rect x="55" y="778" width="808" height="70" rx="15" fill="#222832"/><rect x="911" y="778" width="808" height="70" rx="15" fill="#222832"/>'
 +'<text x="459" y="824" text-anchor="middle" font-family="Arial,sans-serif" font-size="25" font-weight="700" fill="#ddd4c2">01 · BAŞLANGIÇ</text>'
 +'<text x="1315" y="824" text-anchor="middle" font-family="Arial,sans-serif" font-size="25" font-weight="700" fill="'+GOLD+'">02 · BİTİŞ</text></svg>';
}
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!/^[a-z0-9-]{3,90}$/.test(id))return new Response("Not found",{status:404});
 const movement=findExtraMovement(id);
 if(!movement)return new Response("Not found",{status:404});
 return new Response(art(movement.id,movement.name,movement.category,movement.motion),{
 status:200,headers:{"Content-Type":"image/svg+xml; charset=utf-8","Cache-Control":"public, max-age=86400, immutable","X-Content-Type-Options":"nosniff"}
 });
}
