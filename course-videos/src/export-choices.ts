// Real results of the site's own engine, used by scenes-choices.mjs. Bundle with esbuild, run with node: writes src/choices.json
import fs from "node:fs";
import { generateDataset, preprocessDataset } from "D:/code/transformer/src/lib/nn/preprocessing";
import { NeuralNetworkEngine } from "D:/code/transformer/src/lib/nn/engine";
const base:any={hiddenLayers:[4],activation:"tanh",normalization:"none",init:"xavier",optimizer:"adam",loss:"bce",learningRate:0.05,dropoutRate:0,l1Lambda:0,l2Lambda:0,evalMode:false,batchSize:32};
const mk=(id:any,noise:number,pre:any={},o=false)=>preprocessDataset(generateDataset(id,noise,42,o),{scaling:"zscore",encoding:"onehot",imputation:"median",...pre},id);
const f=(v:number)=>+v.toFixed(3);
const pts=(ds:any)=>{const u=(k:string)=>{const v=ds.samples.map((s:any)=>s[k]);const a=Math.min(...v),b=Math.max(...v);return (x:number)=>f((x-(a+b)/2)/((b-a)*.55))};const X=u("rawX1"),Y=u("imputedX2");return ds.samples.map((s:any)=>[X(s.rawX1),Y(s.imputedX2),s.label,s.split=="val"?1:0])};
const out:any={points:{},runs:{}};
for(const [d,n] of [["exam",.1],["xor",.1],["circle",.1],["spiral",.1],["loan",.1],["clusters",.3]] as any)out.points[d]=pts(mk(d,n));
const N=56;
function area(g:number[]){ // cells -> fill path + border path, in units -1.2..1.2 (y up)
 const c=(i:number)=>f(-1.2+2.4*i/(N-1));const at=(r:number,q:number)=>g[r*N+q];let line="",fill="";
 const h=2.4/(N-1)/2;
 for(let r=0;r<N;r++){let s=-1;for(let q=0;q<=N;q++){const on=q<N&&at(r,q)>=.5;if(on&&s<0)s=q;if(!on&&s>=0){fill+=`${f(c(s)-h)},${f(-c(r)+h)},${f(c(q-1)+h)};`;s=-1}}}
 for(let r=0;r<N-1;r++)for(let q=0;q<N-1;q++){const v=[at(r,q),at(r,q+1),at(r+1,q+1),at(r+1,q)],p=[[q,r],[q+1,r],[q+1,r+1],[q,r+1]],cut:number[][]=[];for(let k=0;k<4;k++){const m=(k+1)%4;if((v[k]>=.5)!==(v[m]>=.5)){const t=(.5-v[k])/(v[m]-v[k]);cut.push([p[k][0]+(p[m][0]-p[k][0])*t,p[k][1]+(p[m][1]-p[k][1])*t])}}if(cut.length>=2)line+=`${f(c(cut[0][0]))},${f(-c(cut[0][1]))},${f(c(cut[1][0]))},${f(-c(cut[1][1]))};`}
 return{fill,line,h:f(h)}}
function run(name:string,id:any,net:any,rounds:number,seed:number,pre={}){const ds=mk(id,.1,pre);const e=new NeuralNetworkEngine(ds.featureNames.length,{...base,...net},seed);e.evaluateAndCache(ds,0);for(let i=0;i<rounds;i++)e.trainEpoch(ds,0);const m=e.getSnapshot(ds).metrics;out.runs[name]={...area(e.predictGrid(ds,N).values),hidden:f(m.valAcc),train:f(m.trainAcc)};console.log(name,m.trainAcc.toFixed(2),m.valAcc.toFixed(2))}
[[],[8],[8,8],[8,8,8]].forEach((h,i)=>run("spiral"+i,"spiral",{hiddenLayers:h,learningRate:.03},300,21));
for(const i of ["zero","large","xavier","he"])run("xor-"+i,"xor",{hiddenLayers:[6,6],init:i,optimizer:"sgd",learningRate:.1},60,7);
for(const a of ["linear","sigmoid","tanh","relu","leaky_relu","gelu"])run("ring-"+a,"circle",{hiddenLayers:[6,6],activation:a,init:/elu/.test(a)?"he":"xavier"},60,7);
const L=generateDataset("loan",.1,42,false);
out.loan=L.slice(0,12).map(p=>[Math.round(p.rawX1),p.missingX2?null:f(p.rawX2),p.category,p.label]);
out.income=L.filter(p=>p.split=="train").map(p=>Math.round(p.rawX1));
// loss valley of one real weight: hidden neuron 1 -> output, practice network
const ds=mk("exam",.1);const e=new NeuralNetworkEngine(2,{...base,hiddenLayers:[3],activation:"sigmoid",batchSize:128,learningRate:.1},7);
const X=ds.trainIndices.map(i=>ds.samples[i].features),y=ds.trainIndices.map(i=>ds.samples[i].label);
const loss=(w:number)=>{e.layers[1].W[0][0]=w;const p=e.forwardBatch(X,false,false);return -p.reduce((s,q,i)=>s+Math.log(y[i]?q:1-q),0)/p.length};
const w0=e.layers[1].W[0][0];out.valley={start:f(w0),pts:Array.from({length:61},(_,i)=>{const w=-4+i*.2;return [f(w),f(loss(w))]})};
console.log("valley",w0,out.valley.pts.filter((_:any,i:number)=>i%5==0).join(" | "));
const walk=(w:number,lr:number,n:number)=>{const r=[f(w)];for(let i=0;i<n;i++){const g=(loss(w+1e-3)-loss(w-1e-3))/2e-3;w-=lr*g;r.push(f(w))}return r};
out.walks={small:walk(-3,.2,8),good:walk(-3,8,8),big:walk(-3,30,8)};for(const lr of [.2,1,2,4,6,8,12,16,20,30])console.log(lr,walk(-3,lr,10).join(" "));
const e2=new NeuralNetworkEngine(2,{...base,hiddenLayers:[6,6,6,6],activation:"sigmoid",batchSize:128},11);e2.evaluateAndCache(ds,0);out.fade=e2.layers.map(l=>{const g=l.gradW.flat();return g.reduce((s,v)=>s+Math.abs(v),0)/g.length});
fs.writeFileSync("D:/code/transformer/course-videos/src/choices.json",JSON.stringify(out));
console.log(out.loan, out.fade);
