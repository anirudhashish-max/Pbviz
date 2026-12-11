import powerbi from "powerbi-visuals-api";
import IVisual = powerbi.extensibility.visual.IVisual;
import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
const periods=["Day","Week","Month","Quarter","Year"];
export class Visual implements IVisual {
 private root:HTMLElement; private period="Month"; private rows:{d:Date,v:number}[]=[]; private w=600; private h=350;
 constructor(options?:VisualConstructorOptions){if(!options)throw new Error('Missing visual options');this.root=options.element;this.root.classList.add("timeline");}
 public update(options:VisualUpdateOptions):void {
 this.w=options.viewport.width; this.h=options.viewport.height;
 const c=options.dataViews?.[0]?.categorical; const dates=c?.categories?.[0]?.values||[]; const vals=c?.values?.[0]?.values||[];
 this.rows=[]; dates.forEach((x,i)=>{if(x==null||vals[i]==null)return; const d=new Date(x as any); const v=Number(vals[i]); if(isFinite(d.getTime())&&isFinite(v))this.rows.push({d,v});}); this.render();
 }
 private start(d:Date):Date {const y=d.getUTCFullYear(),m=d.getUTCMonth(),n=d.getUTCDate(); return new Date(Date.UTC(y,this.period==="Year"?0:this.period==="Quarter"?Math.floor(m/3)*3:m,this.period==="Day"?n:this.period==="Week"?n-(d.getUTCDay()+6)%7:1));}
 private next(d:Date):Date {const y=d.getUTCFullYear(),m=d.getUTCMonth(),n=d.getUTCDate();return new Date(Date.UTC(y+(this.period==="Year"?1:0),m+(this.period==="Month"?1:this.period==="Quarter"?3:0),n+(this.period==="Day"?1:this.period==="Week"?7:0)));}
 private render():void {
 this.root.replaceChildren();
 const toolbar=document.createElement("div"); toolbar.style.cssText="display:flex;justify-content:flex-end;gap:4px;padding:4px;flex-wrap:wrap";
 periods.forEach(p=>{const b=document.createElement("button");b.textContent=p;b.setAttribute("aria-pressed",String(p===this.period));b.style.cssText="background:"+(p===this.period?"#2563a6;color:white":"white;color:#334155");b.onclick=()=>{this.period=p;this.render();};toolbar.appendChild(b);});this.root.appendChild(toolbar);
 const map=new Map<number,number>();this.rows.forEach(r=>{const k=this.start(r.d).getTime();map.set(k,(map.get(k)||0)+r.v);});
 if(!map.size){const p=document.createElement("p");p.textContent="Add a date and count measure.";this.root.appendChild(p);return;}
 const keys=Array.from(map.keys()).sort((a,b)=>a-b);const data:{d:Date,v:number}[]=[];for(let d=new Date(keys[0]);d.getTime()<=keys[keys.length-1]&&data.length<12000;d=this.next(d))data.push({d,v:map.get(d.getTime())||0});
 const wrap=document.createElement("div");wrap.style.cssText="overflow:auto;width:100%;";this.root.appendChild(wrap);
 const W=Math.max(this.w,80+data.length*30),H=Math.max(120,this.h-toolbar.offsetHeight-18),L=55,B=55,T=15,R=12;
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("width",String(W));svg.setAttribute("height",String(H));wrap.appendChild(svg);
 const add=(tag:string,attrs:Record<string,string|number>,label?:string)=>{const e=document.createElementNS("http://www.w3.org/2000/svg",tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));if(label!==undefined)e.textContent=label;svg.appendChild(e);return e;};
 const hi=Math.max(1,...data.map(r=>r.v)),lo=Math.min(0,...data.map(r=>r.v)),Y=(v:number)=>T+(hi-v)/(hi-lo)*(H-T-B),step=(W-L-R)/data.length;
 for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4;add("line",{x1:L,x2:W-R,y1:Y(v),y2:Y(v),stroke:"#e2e8f0"});add("text",{x:L-7,y:Y(v)+4,"text-anchor":"end",fill:"#475569"},Number(v.toFixed(1)).toString());}
 data.forEach((r,i)=>{const x=L+step*(i+.5),bw=Math.min(48,step*.72);const bar=add("rect",{x:x-bw/2,y:Math.min(Y(0),Y(r.v)),width:bw,height:Math.abs(Y(r.v)-Y(0)),fill:"#3677bd",rx:2});const title=document.createElementNS("http://www.w3.org/2000/svg","title");title.textContent=r.d.toISOString().slice(0,10)+": "+r.v;bar.appendChild(title);
 const m=r.d.toLocaleDateString("en-GB",{month:"short",timeZone:"UTC"}),y=r.d.getUTCFullYear();const label=this.period==="Year"?String(y):this.period==="Quarter"?"Q"+(Math.floor(r.d.getUTCMonth()/3)+1)+" "+y:this.period==="Month"?m+" "+y:r.d.getUTCDate()+" "+m+" "+y;
 if(i%Math.max(1,Math.ceil(85/step))===0)add("text",{x,y:H-B+13,"text-anchor":"end",transform:"rotate(-30 "+x+" "+(H-B+13)+")",fill:"#475569"},label);
 });add("text",{x:12,y:H/2,transform:"rotate(-90 12 "+H/2+")","text-anchor":"middle",fill:"#475569"},"Count");
 }
}