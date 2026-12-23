// Turns the brand's own photos (research/raw) into web textures, cut-outs, a vector logo and grain maps.
import sharp from 'sharp'; import potrace from 'potrace'; import fs from 'node:fs';
const R='research/raw/', wix=h=>R+fs.readdirSync(R).find(f=>f.startsWith(h));
const raw=async f=>{const {data,info}=await sharp(f).rotate().ensureAlpha().raw().toBuffer({resolveWithObject:true});return{d:data,w:info.width,h:info.height}};
const samp=(s,x,y,o,i)=>{x=Math.max(0,Math.min(s.w-1.001,x));y=Math.max(0,Math.min(s.h-1.001,y));const a=x|0,b=y|0,fx=x-a,fy=y-b;for(let c=0;c<3;c++){const p=(X,Y)=>s.d[(Y*s.w+X)*4+c];o[i+c]=(p(a,b)*(1-fx)+p(a+1,b)*fx)*(1-fy)+(p(a,b+1)*(1-fx)+p(a+1,b+1)*fx)*fy}o[i+3]=255};
// unit square -> quad homography
const homo=([[x0,y0],[x1,y1],[x2,y2],[x3,y3]])=>{const dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3,D=dx1*dy2-dx2*dy1,g=(dx3*dy2-dx2*dy3)/D,h=(dx1*dy3-dx3*dy1)/D;return(u,v)=>{const w=g*u+h*v+1;return[((x1-x0+g*x1)*u+(x3-x0+h*x3)*v+x0)/w,((y1-y0+g*y1)*u+(y3-y0+h*y3)*v+y0)/w]}};
const bil=([a,b,c,d])=>(u,v)=>[0,1].map(i=>(a[i]*(1-u)+b[i]*u)*(1-v)+(d[i]*(1-u)+c[i]*u)*v);
const save=(o,w,h,f,q=88)=>sharp(o,{raw:{width:w,height:h,channels:4}}).sharpen({sigma:.8}).webp({quality:q}).toFile(f);
async function pack(id,src,c){const s=await raw(src),W=1024,H=1792,F=Math.round(H*.36);const up=bil([c.TL,c.TR,c.FR,c.FL]),lo=bil([c.FL,c.FR,c.BR,c.BL]);const o=Buffer.alloc(W*H*4);
 const m=.006;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=m+(x/W)*(1-2*m);const[p,q]=y<F?up(u,.015+(y/F)*.985):lo(u,((y-F)/(H-F))*.985);samp(s,p,q,o,(y*W+x)*4)}
 await save(o,W,H,`public/tex/${id}-front.webp`);
 const sw=384,sh=H-F,S=Buffer.alloc(sw*sh*4),sd=homo([c.FR,c.SF,c.SB,c.BR]);for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){const[p,q]=sd(.03+x/sw*.9,(y/sh)*.98);samp(s,p,q,S,(y*sw+x)*4)}await save(S,sw,sh,`public/tex/${id}-side.webp`,80)}
async function label(id,src,l){const s=await raw(src),W=l.W,H=l.H,o=Buffer.alloc(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=(x/W*2-1)*l.a,c=Math.cos(t),T=l.te+(l.tc-l.te)*c,B=l.be+(l.bc-l.be)*c;samp(s,l.cx+l.r*Math.sin(t),T+(B-T)*(.012+y/H*.976),o,(y*W+x)*4)}await save(o,W,H,`public/tex/${id}-label.webp`)}
const trimCut=async(src,out,h=1000)=>sharp(await sharp(src).trim({threshold:1}).png().toBuffer()).resize({height:h,withoutEnlargement:true}).webp({quality:88,alphaQuality:95}).toFile(out);
async function polyCut(src,pts,out){const m=await sharp(src).metadata();const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${m.width}" height="${m.height}"><path d="M${pts.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join('L')}Z" fill="#fff"/></svg>`;const mask=await sharp(await sharp(Buffer.from(svg)).resize(m.width,m.height).png().toBuffer()).blur(1.1).png().toBuffer();const b=await sharp(src).ensureAlpha().composite([{input:mask,blend:'dest-in'}]).png().toBuffer();await trimCut(b,out,1200)}
async function sack(){const s=await raw(R+'big-DYjB-2ik2yC-0.jpg');const k=.923,top=[[70,340],[95,240],[125,183],[190,212],[325,243],[430,232],[570,208],[625,240],[680,206],[770,230],[900,245],[1010,243],[1090,220],[1160,188],[1190,270],[1207,375]].map(([x,y])=>[700+x*k,700+y*k]);
 const L=[],Rr=[];for(let y=870;y<2275;y++){let a=1e9,b=-1;const hi=y>1330&&y<2070?1770:1840;for(let x=745;x<hi;x++){const i=(y*s.w+x)*4,r=s.d[i],g=s.d[i+1],B=s.d[i+2],mx=Math.max(r,g,B),mn=Math.min(r,g,B);if(mx&&(mx-mn)/mx>.5&&mx>45){if(x<a)a=x;b=x}}L.push(a);Rr.push(b)}
 const med=(A,i)=>{const z=A.slice(Math.max(0,i-9),i+10).filter(v=>v>0&&v<1e8).sort((p,q)=>p-q);return z[z.length>>1]};
 const l=[],r=[];for(let y=1050;y<2262;y+=6){l.push([med(L,y-870)+2,y]);r.push([med(Rr,y-870)-2,y])}
 await polyCut(R+'big-DYjB-2ik2yC-0.jpg',[...top,...r,...l.reverse()],'public/img/suwandel-5kg.webp')}
async function logo(){const c=await sharp(R+'big-DfpaXKnzrkW-0.jpg').extract({left:1540,top:90,width:960,height:630}).removeAlpha().raw().toBuffer({resolveWithObject:true});const{width:w,height:h}=c.info,g=Buffer.alloc(w*h);for(let i=0;i<w*h;i++){const G=c.data[i*3+1];g[i]=255-Math.max(0,Math.min(255,(G-25)*2))}
 // drop the unreadable ornament row; it is redrawn from the pack below
 for(let y=241;y<272;y++)g.fill(255,y*w,(y+1)*w);
 const big=await sharp(g,{raw:{width:w,height:h,channels:1}}).resize(w*2).png().toBuffer();
 const tr=(b,o)=>new Promise((s,j)=>potrace.trace(b,o,(e,v)=>e?j(e):s(v.match(/ d="([^"]+)"/)[1])));
 const d=await tr(big,{threshold:128,turdSize:12,optTolerance:.3});
 const or=await sharp(wix('ec1c2aa6')).flatten({background:'#4aa3e6'}).extract({left:374,top:148,width:146,height:24}).greyscale().normalise().resize(1168,192,{kernel:'lanczos3'}).png().toBuffer();const od=await tr(or,{threshold:105,turdSize:20});
 const eleph=await tr(await sharp(big).extract({left:660,top:20,width:640,height:476}).png().toBuffer(),{threshold:128,turdSize:12});
 const O=`<g transform="translate(700 462) scale(.45)"><path d="${od}"/></g>`;
 fs.writeFileSync('public/img/logo.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w*2} ${h*2}" fill="#B8962E" fill-rule="evenodd"><path d="${d}"/>${O}</svg>`);
 fs.writeFileSync('public/img/crest.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 476" fill="#B8962E" fill-rule="evenodd"><path d="${eleph}"/></svg>`)}
async function grains(){let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
 // elephant line art: position plus stroke direction so each grain lies along the pen line
 const e=await sharp('public/img/crest.svg',{density:144}).resize(1280).flatten({background:'#fff'}).greyscale().blur(1.5).raw().toBuffer({resolveWithObject:true});const W=e.info.width,H=e.info.height,c=e.info.channels,P=(x,y)=>e.data[(y*W+x)*c];const pts=[];for(let y=6;y<H-6;y+=2)for(let x=6;x<W-6;x+=2)if(P(x,y)<215){let xx=0,yy=0,xy=0;for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const gx=P(x+i+1,y+j)-P(x+i-1,y+j),gy=P(x+i,y+j+1)-P(x+i,y+j-1);xx+=gx*gx;yy+=gy*gy;xy+=gx*gy}pts.push([x,y,.5*Math.atan2(2*xy,xx-yy)+Math.PI/2])}
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),S=y1-y0;const N=7000,E=[];for(let i=0;i<N;i++){const p=pts[(rnd()*pts.length)|0];E.push(+((p[0]-(x0+x1)/2)/S+(rnd()-.5)*.004).toFixed(4),+(-(p[1]-(y0+y1)/2)/S+(rnd()-.5)*.004).toFixed(4),+(-p[2]).toFixed(2))}
 const m=await sharp(wix('6870a142')).greyscale().raw().toBuffer({resolveWithObject:true});const w=m.info.width,h=m.info.height,ch=m.info.channels,on=new Uint8Array(w*h),st=[1000+700*w];const ok=i=>m.data[i*ch]>28&&m.data[i*ch]<75;while(st.length){const i=st.pop();if(i<0||i>=w*h||on[i]||!ok(i))continue;on[i]=1;st.push(i+1,i-1,i+w,i-w)}
 const M=[];let mx0=1e9,mx1=0,my0=1e9,my1=0;for(let y=8;y<h-8;y+=3)for(let x=8;x<w-8;x+=3){const i=y*w+x;if(on[i]&&on[i+5]&&on[i-5]&&on[i+5*w]&&on[i-5*w]){M.push([x,y]);mx0=Math.min(mx0,x);mx1=Math.max(mx1,x);my0=Math.min(my0,y);my1=Math.max(my1,y)}}
 const Q=[],Z=my1-my0;for(let i=0;i<N;i++){const p=M[(rnd()*M.length)|0];Q.push(+((p[0]-(mx0+mx1)/2+rnd()*3)/Z).toFixed(4),+(-(p[1]-(my0+my1)/2+rnd()*3)/Z).toFixed(4))}
 const pin=(x,y)=>[+((x-(mx0+mx1)/2)/Z).toFixed(4),+(-(y-(my0+my1)/2)/Z).toFixed(4)];
 fs.writeFileSync('public/tex/grains.json',JSON.stringify({elephant:E,map:Q,pins:{mirigama:pin(888,989),kurunegala:pin(973,914),matale:pin(1059,946),nuwaraeliya:pin(1208,1144),colombo:pin(845,1123),matara:pin(1080,1460)}}));console.log('grains',pts.length,M.length,mx0,mx1,my0,my1)}
// the lettering of the logo as evenly spread grains, coarse ones first so that any first part of the list still reads well
async function wordmark(){let sd=5;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const {data,info}=await sharp('public/img/logo.svg',{density:96}).resize(1920).flatten({background:'#fff'}).greyscale().raw().toBuffer({resolveWithObject:true}),W=info.width,H=info.height,c=info.channels;
 const seen=new Uint8Array(W*H),dark=i=>data[i*c]<180,big=[];for(let s=0;s<W*H;s++){if(seen[s]||!dark(s))continue;const q=[s];seen[s]=1;for(let k=0;k<q.length;k++)for(const j of [q[k]+1,q[k]-1,q[k]+W,q[k]-W])if(j>=0&&j<W*H&&!seen[j]&&dark(j)){seen[j]=1;q.push(j)}big.push(q)}
 // the ten big letters are the largest shapes below the elephant
 const letters=big.filter(q=>q.reduce((a,i)=>a+(i/W|0),0)/q.length>H*.45).sort((a,b)=>b.length-a.length).slice(0,10),mask=Buffer.alloc(W*H,255);letters.forEach(q=>q.forEach(i=>{mask[i]=0}));
 const soft=await sharp(mask,{raw:{width:W,height:H,channels:1}}).blur(9).extractChannel(0).raw().toBuffer(),P=(x,y)=>soft[y*W+x],edge=await sharp(mask,{raw:{width:W,height:H,channels:1}}).blur(4).extractChannel(0).raw().toBuffer(),all=letters.flat().filter(i=>edge[i]<72);
 let x0=W,x1=0,y0=H,y1=0;for(const i of all){const x=i%W,y=i/W|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 const N=7000,out=[],S=x1-x0,cell=6,grid=new Map();let r=Math.sqrt(all.length/N)*1.6,miss=0;
 while(out.length<N*3){const i=all[(rnd()*all.length)|0],x=i%W+rnd()-.5,y=(i/W|0)+rnd()-.5,gx=x/cell|0,gy=y/cell|0,R=Math.ceil(r/cell);let ok=true;for(let a=gx-R;a<=gx+R&&ok;a++)for(let b=gy-R;b<=gy+R&&ok;b++)for(const p of grid.get(a+b*999)??[])if((p[0]-x)**2+(p[1]-y)**2<r*r){ok=false;break}
  if(!ok){if(++miss>600){r*=.97;miss=0}continue}const k=gx+gy*999;grid.has(k)?grid.get(k).push([x,y]):grid.set(k,[[x,y]]);
  let xx=0,yy=0,xy=0;const X=Math.round(x),Y=Math.round(y);for(let j=-6;j<=6;j+=2)for(let q=-6;q<=6;q+=2){const g=P(X+q+2,Y+j)-P(X+q-2,Y+j),h=P(X+q,Y+j+2)-P(X+q,Y+j-2);xx+=g*g;yy+=h*h;xy+=g*h}
  out.push(+((x-(x0+x1)/2)/S).toFixed(4),+(-(y-(y0+y1)/2)/S).toFixed(4),+(-(.5*Math.atan2(2*xy,xx-yy)+Math.PI/2)).toFixed(2))}
 fs.writeFileSync('public/tex/wordmark.json',JSON.stringify(out));console.log('wordmark',letters.length,'letters',all.length,'px, tall',((y1-y0)/S).toFixed(3),'gap',r.toFixed(2))}
if(process.argv[2]==='wordmark'){await wordmark();process.exit()}
const photo=(f,o,w=1400,ex)=>{let p=sharp(f).rotate();if(ex)p=p.extract(ex);return p.resize({width:w,withoutEnlargement:true}).webp({quality:80}).toFile(`public/img/${o}.webp`)};
const pk=wix('ec1c2aa6'),sw=wix('56c9e02e'),gr=wix('f6aeb6e8');
const poly=[[175,370],[135,380],[116,405],[110,440],[107,520],[121,650],[143,830],[166,1000],[207,1090],[211,1140],[189,1240],[173,1400],[153,1535],[138,1700],[134,1800],[143,1838],[182,1862],[400,1887],[620,1902],[850,1890],[1060,1867],[1102,1842],[1113,1800],[1107,1680],[1095,1545],[1082,1400],[1073,1240],[1065,1150],[1043,1075],[1072,1000],[1102,900],[1127,740],[1147,560],[1151,480],[1147,412],[1128,383],[1090,373],[630,370]].map(([x,y])=>[320+x*.6,460+y*.6]);
await Promise.all([
 pack('kaluheenati',pk,{TL:[206,43],TR:[739,20],FL:[177,350],FR:[716,356],BL:[188,922],BR:[721,972],SF:[774,343],SB:[779,912]}),
 pack('suwandel',sw,{TL:[238,40],TR:[766,17],FL:[193,343],FR:[728,352],BL:[196,924],BR:[718,993],SF:[809,327],SB:[805,932]}),
 pack('kuruluthuda',gr,{TL:[205,53],TR:[733,19],FL:[168,329],FR:[703,338],BL:[172,932],BR:[706,980],SF:[772,335],SB:[776,930]}),
 label('jam',wix('c1b524c1'),{cx:1088,r:512,a:1.2,te:946,tc:968,be:1700,bc:1800,W:1536,H:720}),
 label('cashew',R+'big-DfpaXKnzrkW-0.jpg',{cx:2986,r:664,a:1.06,te:2160,tc:2222,be:3120,bc:3236,W:1280,H:1024}),
 trimCut(sw,'public/img/suwandel-750.webp'),trimCut(gr,'public/img/kuruluthuda-750.webp'),trimCut(pk,'public/img/kaluheenati-750.webp'),
 trimCut(wix('b7bd4ee3'),'public/img/suwandel-1kg.webp'),trimCut(wix('c1b524c1'),'public/img/pineapple-jam.webp'),trimCut(wix('b48b97ee'),'public/img/cashew-mixture.webp'),trimCut(wix('115c2f28'),'public/img/rice-curry.webp'),
 polyCut(R+'big-Dgz9U1BzIFR-0.jpg',poly,'public/img/basmati.webp'),sack(),
 photo(wix('6c3dfd7e'),'field',900),photo(wix('eb4c8781'),'stream',1200),photo(wix('25159512'),'balcony',1200),photo(wix('25ba60b7'),'mudhouse',1024),photo(wix('ab1342b9'),'lounge',1200),photo(wix('315f5e36'),'hanthana',720),
 photo(R+'big-DEomXvMh6Ux-0.jpg','cashew-close',1200),photo(R+'big-DgpnB5rP-Jp-0.jpg','gift-box',1300,{left:120,top:220,width:1800,height:1330}),
 sharp(R+'big-DEomXvMh6Ux-0.jpg').extract({left:760,top:900,width:660,height:660}).resize(512).webp({quality:80}).toFile('public/tex/mixture.webp'),
 logo().then(grains).then(wordmark)]);
