/** Original, deliberately schematic exercise demonstrations for movements not in the licensed 3D catalog.
 * A guide never masquerades as a Talktofit clip. No student plan data is changed.
 */
export type Point = readonly [number,number];
export type Pose = readonly Point[];
export type MotionGuide = {name:string; cue:string; frames:readonly Pose[]; equipment:"none"|"wall"|"chair"|"bench"; seconds:number};
const p=(...xy:number[]):Pose=>Array.from({length:xy.length/2},(_,i)=>[xy[i*2],xy[i*2+1]] as const);
// Head, shoulder, hip, left elbow/wrist, right elbow/wrist, left knee/ankle/toe, right knee/ankle/toe.
const stand=p(160,44,160,75,160,143,137,110,135,144,183,110,185,144,143,191,141,239,130,244,177,191,179,239,190,244);
const kneeL=p(160,44,160,75,160,143,139,99,155,80,185,120,185,145,131,132,132,174,145,182,177,191,179,239,190,244);
const kneeR=p(160,44,160,75,160,143,135,120,135,145,181,99,165,80,143,191,141,239,130,244,189,132,188,174,175,182);
const calfTop=p(160,32,160,63,160,131,137,98,135,132,183,98,185,132,143,179,141,226,130,244,177,179,179,226,190,244);
const chairStand=p(152,44,152,75,155,143,183,101,207,108,175,103,202,110,157,191,157,239,178,244,164,191,164,239,183,244);
const chairSit=p(170,88,160,117,120,174,190,138,216,141,183,140,209,144,178,178,164,239,190,244,182,180,170,239,195,244);
const wallStart=p(190,61,180,87,146,149,209,92,237,88,209,95,237,91,116,195,92,239,110,244,122,197,98,239,116,244);
const wallEnd=p(214,61,206,87,163,151,190,113,237,88,195,115,237,91,124,195,92,239,110,244,130,197,98,239,116,244);
const jackL=p(138,44,138,75,138,143,91,55,110,11,184,55,165,11,102,191,79,239,65,244,154,191,167,239,180,244);
const jackR=p(182,44,182,75,182,143,136,55,155,11,229,55,210,11,166,191,153,239,140,244,218,191,241,239,255,244);
const stepL=p(130,48,130,79,130,147,110,111,135,128,151,111,160,128,101,194,78,239,64,244,146,195,158,239,171,244);
const stepR=p(190,48,190,79,190,147,169,111,160,128,210,111,185,128,174,195,162,239,149,244,219,194,242,239,256,244);
const twistL=p(158,50,154,82,160,143,125,57,144,51,144,132,164,88,134,131,132,176,145,182,177,191,179,239,190,244);
const twistR=p(162,50,166,82,160,143,176,132,156,88,195,57,176,51,143,191,141,239,130,244,186,131,188,176,175,182);
const kelsoDown=p(219,56,201,84,141,145,198,130,198,176,209,129,209,174,113,183,92,239,108,244,120,187,100,239,116,244);
const kelsoUp=p(213,51,193,76,141,145,190,122,190,168,201,121,201,166,113,183,92,239,108,244,120,187,100,239,116,244);
const guides:Readonly<Record<string,MotionGuide>>={
 "calf raise":{name:"Calf Raise",cue:"Ayak parmakları yerde; topukları kontrollü yükselt ve indir. Denge için destek al.",frames:[stand,calfTop,stand],equipment:"none",seconds:3},
 "standing calf raise":{name:"Standing Calf Raise",cue:"Ayakta çift bacak topuk kaldırma; ayak bileğini yana devirmeden kontrollü yüksel.",frames:[stand,calfTop,stand],equipment:"none",seconds:3},
 "kelso shrug":{name:"Kelso Shrug",cue:"Göğsünü eğimli sehpaya sabitle; dirsekleri bükmeden kürek kemiklerini birbirine yaklaştır.",frames:[kelsoDown,kelsoUp,kelsoDown],equipment:"bench",seconds:3},
 "chair squat":{name:"Chair Squat",cue:"Sağlam sandalyeye kalçanı kontrollü yaklaştır, hafifçe dokun ve kalk.",frames:[chairStand,chairSit,chairStand],equipment:"chair",seconds:4},
 "wall push up":{name:"Wall Push-Up",cue:"Eller duvarda, gövde düz; dirsekleri bükerek duvara yaklaş ve it.",frames:[wallStart,wallEnd,wallStart],equipment:"wall",seconds:3},
 "standing knee raise":{name:"Standing Knee Raise",cue:"Dizleri sırayla kontrollü kaldır, dengeni ve dik duruşunu koru.",frames:[stand,kneeL,stand,kneeR,stand],equipment:"none",seconds:5},
 "march in place":{name:"March in Place",cue:"Yerinde ritmik yürü; karşı kol ve bacakla, zıplamadan ilerle.",frames:[stand,kneeL,stand,kneeR,stand],equipment:"none",seconds:3},
 "step jack":{name:"Step Jack",cue:"Zıplamadan yana adım atarken iki kolu kaldır, başlangıca dön ve taraf değiştir.",frames:[stand,jackL,stand,jackR,stand],equipment:"none",seconds:4},
 "standing alternating knee to elbow":{name:"Standing Alternating Knee to Elbow",cue:"Karşı diz ve dirseği kontrollü yaklaştır; gövdeyi zorlamadan taraf değiştir.",frames:[stand,twistL,stand,twistR,stand],equipment:"none",seconds:5},
 "standing side step":{name:"Standing Side Step",cue:"Dizler hafif bükülü, sağa ve sola kontrollü adım at; ayakları birleştir.",frames:[stand,stepL,stand,stepR,stand],equipment:"none",seconds:4}
};
export const normalizeLegacyMotion=(name:string)=>name.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[-–—_]/g," ").replace(/\s+/g," ").trim();
export const findLegacyMotionGuide=(name:string):MotionGuide|undefined=>guides[normalizeLegacyMotion(name)];
export function motionPose(guide:MotionGuide,elapsed:number):Pose {
 const phase=((elapsed%guide.seconds+guide.seconds)%guide.seconds)/guide.seconds*(guide.frames.length-1);
 const index=Math.floor(phase), a=guide.frames[index]!, b=guide.frames[Math.min(index+1,guide.frames.length-1)]!;
 const f=phase-index, t=f*f*(3-2*f);return a.map(([x,y],i)=>[x+(b[i]![0]-x)*t,y+(b[i]![1]-y)*t] as const);
}
export function drawMotion(ctx:CanvasRenderingContext2D,guide:MotionGuide,elapsed:number) {
 const pts=motionPose(guide,elapsed);
 ctx.clearRect(0,0,320,266);ctx.fillStyle="#11151b";ctx.fillRect(0,0,320,266);
 const line=(a:Point,b:Point,color:string,width:number)=>{ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";ctx.stroke();};
 line([28,246],[292,246],"#505963",2);
 if(guide.equipment==="wall")line([240,32],[240,246],"#858f99",5);
 if(guide.equipment==="chair"){line([94,175],[155,175],"#858f99",9);line([101,176],[101,244],"#858f99",4);line([147,176],[147,244],"#858f99",4);line([94,175],[94,119],"#858f99",5);}
 if(guide.equipment==="bench"){line([128,151],[201,88],"#858f99",9);line([164,120],[164,244],"#858f99",5);}
 const seg=(i:number,j:number,c:string,w:number)=>line(pts[i]!,pts[j]!,c,w);
 for(const [i,j] of [[1,5],[5,6],[2,10],[10,11],[11,12]])seg(i!,j!,"#9198a1",9);
 seg(1,2,"#e3c58f",18);seg(0,1,"#e3c58f",8);
 for(const [i,j] of [[1,3],[3,4],[2,7],[7,8],[8,9]])seg(i!,j!,"#f0d6a3",10);
 ctx.beginPath();ctx.arc(pts[0]![0],pts[0]![1],15,0,2*Math.PI);ctx.fillStyle="#e3c58f";ctx.fill();
 for(const i of [3,5,7,10]){ctx.beginPath();ctx.arc(pts[i]![0],pts[i]![1],4,0,2*Math.PI);ctx.fillStyle="#b78c56";ctx.fill();}
 if(guide.equipment==="bench"){for(const i of [4,6]){const [x,y]=pts[i]!;line([x-10,y],[x+10,y],"#a0a8b1",7);}}
}
