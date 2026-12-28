/* Sports atlas. Eight playing fields drawn to one true scale, seen from above. Pick one and the camera
   flies down to it and a passage of play is traced as thin lines, like the routes on the travel map.
   Units are metres: x right, y up, z toward the viewer. Plain 2D canvas, no library. */
{
const panel=document.getElementById('play'),cv=document.getElementById('stage'),g=cv.getContext('2d'),cap=document.getElementById('gcap'),box=document.getElementById('games');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,hover=matchMedia('(pointer:fine)').matches;
const DEEP=[29,24,104],SUN=[255,184,28],WHITE=[255,255,255],FLOOR=[46,40,143],DIM=[47,41,134],DIML=[37,31,118],WATER=[45,66,176];
const PI=Math.PI,rad=d=>d*PI/180,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,smooth=(a,b,t)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t)};
const mixc=(a,b,t)=>[0,1,2].map(i=>mix(a[i],b[i],t)),rgb=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(Math.hypot(...a)||1)),mix3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];

/* ---------- camera and drawing ---------- */
let W=1,H=1,F=1,F0=1,cx=0,cy=0,E=[0,1,0],R=[1,0,0],U=[0,1,0],Z=[0,0,-1],O=[0,0,0];const NEAR=.15;
/* l is the lens: a long one flattens the atlas like a map, a shorter one gives each court some depth */
function aim(c){F=F0*c.l;c={...c,d:c.d*c.l};E=[c.t[0]+c.d*Math.cos(c.e)*Math.sin(c.a),c.t[1]+c.d*Math.sin(c.e),c.t[2]+c.d*Math.cos(c.e)*Math.cos(c.a)];Z=norm(sub(c.t,E));R=norm(cross(Z,[0,1,0]));U=cross(R,Z)}
const view=p=>{const d=[p[0]+O[0]-E[0],p[1]-E[1],p[2]+O[2]-E[2]];return [dot(d,R),dot(d,U),dot(d,Z)]},scr=v=>[cx+v[0]/v[2]*F,cy-v[1]/v[2]*F,F/v[2]],P=p=>{const v=view(p);return v[2]<NEAR?null:scr(v)};
function poly(ps,c){const v=ps.map(view),o=[];for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length];if(a[2]>=NEAR)o.push(a);if((a[2]>=NEAR)!==(b[2]>=NEAR))o.push(mix3(a,b,(NEAR-a[2])/(b[2]-a[2])))}if(o.length<3)return;g.beginPath();for(const p of o){const s=scr(p);g.lineTo(s[0],s[1])}g.closePath();g.fillStyle=c;g.fill()}
/* a painted line: a true quad when it is wide enough to show perspective, a hairline when it is not */
function paint(ps,w,c,min=.7){let run=[];const flush=()=>{if(run.length>1){g.beginPath();for(const s of run)g.lineTo(s[0],s[1]);g.lineWidth=Math.max(min,w*run[run.length>>1][2]);g.strokeStyle=c;g.lineJoin='round';g.lineCap='butt';g.stroke()}run=[]};
 for(let i=1;i<ps.length;i++){const a=ps[i-1],b=ps[i],s=P(a),q=P(b);if(!s||!q||Math.max(s[2],q[2])*w>1.5){flush();const d=norm(sub(b,a)),flat=Math.abs(d[1])<.5,n=flat?mul(norm([d[2],0,-d[0]]),w/2):mul(R,w/2),e=mul(d,flat?w/2:0);poly([add(sub(a,e),n),add(add(b,e),n),sub(add(b,e),n),sub(sub(a,e),n)],c)}else{if(!run.length)run.push(s);run.push(q)}}flush()}
/* a line of light: one smooth stroke that fades toward its tail */
function light(ps,w,c,a0,a1,glow=1){const s=ps.map(P).filter(Boolean);if(s.length<2)return;const p=s[0],q=s[s.length-1];let st=rgb(c,a1);const mk=k=>{if(a0===a1||Math.hypot(p[0]-q[0],p[1]-q[1])<1)return rgb(c,a1*k);const l=g.createLinearGradient(p[0],p[1],q[0],q[1]);l.addColorStop(0,rgb(c,a0*k));l.addColorStop(1,rgb(c,a1*k));return l};g.lineJoin=g.lineCap='round';const go=(lw,k)=>{g.beginPath();for(const r of s)g.lineTo(r[0],r[1]);g.lineWidth=lw;g.strokeStyle=mk(k);g.stroke()};if(glow){go(w*5,.1);go(w*2.6,.16)}go(w,1)}
const ring=(p,r,ax=[1,0,0],ay=[0,0,1],n=36)=>Array.from({length:n+1},(_,i)=>add(p,add(mul(ax,Math.cos(i/n*2*PI)*r),mul(ay,Math.sin(i/n*2*PI)*r))));
function dot3(p,r,c,a=1,min=2.2,halo=1){const s=P(p);if(!s)return;const q=Math.max(min,r*s[2]);if(halo){const l=g.createRadialGradient(s[0],s[1],q*.6,s[0],s[1],q*4);l.addColorStop(0,rgb(c,.38*a));l.addColorStop(1,rgb(c,0));g.fillStyle=l;g.beginPath();g.arc(s[0],s[1],q*4,0,7);g.fill()}g.beginPath();g.arc(s[0],s[1],q,0,7);g.fillStyle=rgb(c,a);g.fill()}
function mark(p,r,c,a,fill){const s=P(p);if(!s)return;if(r*s[2]<1.2)r=1.2/s[2];if(fill)poly(ring(p,r,undefined,undefined,20),rgb(c,a));else light(ring(p,r),1.3,c,a,a,0)}
const rect=(x,z,y=0)=>[[-x,y,-z],[x,y,-z],[x,y,z],[-x,y,z]],shut=a=>[...a,a[0]],arc=(x,z,r,a,b,n=40,y=0)=>Array.from({length:n+1},(_,i)=>{const t=mix(a,b,i/n);return [x+Math.cos(t)*r,y,z+Math.sin(t)*r]});
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

/* ---------- flights: h = lift, c = sideways curve, k = drag (a shuttle slows down) ---------- */
const at=(s,u)=>{const x=s.k?(1-Math.exp(-s.k*u))/(1-Math.exp(-s.k)):u,b=4*u*(1-u),dx=s.b[0]-s.a[0],dz=s.b[2]-s.a[2],l=Math.hypot(dx,dz)||1,c=(s.c||0)*b;return [mix(s.a[0],s.b[0],x)-dz/l*c,mix(s.a[1],s.b[1],u)+(s.h||0)*b,mix(s.a[2],s.b[2],x)+dx/l*c]};
const span=(s,u0,u1,n=26)=>Array.from({length:n+1},(_,i)=>at(s,mix(u0,u1,i/n)));
const chain=(start,legs)=>{let a=start,t=0;return legs.map(l=>{const s={a,t0:t,...l};s.t1=t+=l.T;a=l.b;return s})};
/* draws a chain of flights up to time t. Past flights stay as fine white lines, the live one is marigold */
function trace(S,t,al,o={}){const w=o.w||1.7,end=S[S.length-1].t1;let head=null;
 for(const s of S){if(t<s.t0)break;const u=clamp((t-s.t0)/s.T),live=t<s.t1+.45||s===S[S.length-1],past=clamp((t-s.t1)/.7),ps=span(s,0,u);if(o.floor!==undefined&&(s.h||s.a[1]>.3)&&!s.dry)light(ps.map(p=>[p[0],o.floor+.004,p[2]]),w*.8,[9,7,48],.45*al,.45*al,0);
  if(live||s.key)light(ps,mix(w*1.25,s.key?w*1.2:w*.8,past),SUN,mix(.05,s.key?.9:.3,past)*al,mix(1,s.key?.9:.3,past)*al);else light(ps,w*.7,WHITE,.6*al,.6*al,0);if(u<1)head=ps[ps.length-1];else if(s.land){const q=t-s.t1,ax=s.land==='x'?[[0,1,0],[0,0,1]]:s.land==='z'?[[1,0,0],[0,1,0]]:[[1,0,0],[0,0,1]],r=o.r||.3;if(q<1.1)light(ring(s.b,r*(1+q*3.2),...ax),1.2,SUN,(1-q/1.1)*al,(1-q/1.1)*al,0);poly(ring(s.b,r*.5,...ax,16),rgb(s===S[S.length-1]?SUN:WHITE,.75*al))}}
 const p=head||(t<S[0].t0?S[0].a:t<end+(o.rest||0)?S[S.length-1].b:null);if(p)dot3(p,o.ball||.1,WHITE,al,o.min||3);return p||S[S.length-1].b}
const loop=(t,d)=>{const q=t%d;return [q,Math.min(clamp(q/.35),clamp((d-q)/.7))]};

/* lane lines fade out when the lanes are only a few pixels wide, so small screens keep a clean colour */
const fine=w=>{const q=P([0,0,0]);return q?clamp((w*q[2]*Math.min(2,devicePixelRatio||1)-3)/5):1};

/* ---------- the eight fields ---------- */
const LS=42.195,LAP=r=>4*LS+2*PI*r,lane=(r,f)=>{const L=LAP(r),st=2*LS,b=PI*r;let s=((f%1)+1)%1*L;if(s<st)return [-LS+s,0,r];s-=st;if(s<b)return [LS+r*Math.sin(s/r),0,r*Math.cos(s/r)];s-=b;if(s<st)return [LS-s,0,-r];s-=st;return [-LS-r*Math.sin(s/r),0,-r*Math.cos(s/r)]};
const oval=(r,n=110)=>Array.from({length:n+1},(_,i)=>lane(r,i/n));
const RUN=Array.from({length:8},(_,i)=>({r:36.5+1.22*(i+.5),o:rnd()*6,p:.2+rnd()*.25}));
const lead=t=>.09+t*15.5/LAP(41);

const PASS1=chain([-16,.11,8],[{b:[1,.11,-9],T:.8},{b:[19,.11,-25],T:.85},{b:[40,.11,-29],T:.95},{b:[43.6,1.9,4.6],T:1.1,h:4.6,c:2.4},{b:[53.6,1.65,-2.5],T:.42,h:.15,key:1}]);
const PASS2=chain([27,.11,-11],[{b:[53.7,2.12,3.15],T:1.35,h:2.9,c:-4.6,key:1}]);
const TEAM1={us:[[-16,8],[1,-9],[19,-25],[40,-29],[43.6,4.6],[34,14],[30,-6]],run:[[0,0],[-7,3],[-12,4],[-15,3],[-9,-6],[-8,4],[-9,0]],them:[[8,-2],[26,-17],[36,-20],[42,-1],[39,8],[30,3],[51.6,-.4]]},TEAM2={us:[[27,-11],[41,6],[43,-3],[38,12]],run:[[-2.4,-1.6],[-4,1],[-3,0],[-5,2]],them:[[35.6,-7.4],[35.3,-6.6],[35,-5.8],[34.7,-5],[42,3],[51.6,-1.2]]};
function goal(sg,al,hit,p){const x=52.5*sg,D=2*sg,c=rgb(WHITE,.95*al),N=(y,z,q)=>{let d=0;if(hit>0){const r=(y-p[1])**2+(z-p[2])**2;d=.9*Math.exp(-r/1.1)*Math.exp(-hit*1.5)*(.6+.4*Math.cos(hit*11))}return [x+D*q+d*sg,y,z]};
 for(let i=0;i<=12;i++){const z=-3.66+i*.61;light([N(2.44,z,0),N(2.44,z,.5),N(1.6,z,.74),N(.8,z,.9),N(0,z,1)],.6,WHITE,.36*al,.36*al,0)}for(const [y,q] of[[2.44,.5],[2,.63],[1.6,.74],[1.2,.82],[.8,.9],[.4,.95]])light(Array.from({length:19},(_,i)=>N(y,-3.66+i*.4067,q)),.6,WHITE,.36*al,.36*al,0);
 paint([[x,0,-3.66],[x,2.44,-3.66]],.12,c,1.2);paint([[x,0,3.66],[x,2.44,3.66]],.12,c,1.2);paint([[x,2.44,-3.66],[x,2.44,3.66]],.12,c,1.2)}

const SHOTS=(()=>{const o=[];for(let i=0;i<34;i++){const th=i*2.39996+rnd()*.35,q=rnd(),k=q<.3?6:q<.68?4:1,a=[-8.9,.5,0],dx=Math.cos(th),dz=Math.sin(th),B=a[0]*dx,hit=-B+Math.sqrt(B*B-(a[0]*a[0]-66*66));const L=k===6?hit+7+rnd()*9:k===4?hit:16+rnd()*26;o.push({a,b:[a[0]+dx*L,k===6?3+rnd()*4:.1,dz*L],h:k===6?15+rnd()*11:k===4?.25:.1,k6:k,T:k===6?1.7:k===4?1.25:.9,t0:.2+i*.27})}return o})();

const TEN=chain([-11.9,2.75,1.1],[{b:[5.7,0,-3.3],T:.55,h:.25,land:'y'},{b:[13,1.05,-5],T:.4,h:.5},{b:[-9.6,0,3.1],T:.78,h:1.25,land:'y'},{b:[-13,1,4.5],T:.4,h:.55},{b:[9.9,0,3.4],T:.78,h:1.2,land:'y'},{b:[13.4,1,4.8],T:.4,h:.55},{b:[-9,0,-3.5],T:.8,h:1.35,land:'y'},{b:[-12.8,1,-5],T:.42,h:.55},{b:[10.3,0,-3.6],T:.75,h:1.15,land:'y'},{b:[13.6,.95,-5.1],T:.38,h:.5},{b:[-4.4,0,2.4],T:.85,h:1.5,land:'y'},{b:[-6.6,.95,3.2],T:.42,h:.45},{b:[11.6,0,3.98],T:.6,h:.75,land:'y',key:1},{b:[16.4,.9,5.5],T:.42,h:.5}]);
const BAD=chain([-2.4,1.05,.7],[{b:[5.7,2.35,-1.5],T:1.35,h:4.4,k:2.2},{b:[-5.8,2.4,1.6],T:1.25,h:3.4,k:2.2},{b:[2,1,2.2],T:.95,h:.55,k:1.8},{b:[-5.4,2.85,-1.7],T:1.3,h:4,k:2.2},{b:[4.6,.8,1.9],T:.34,h:.1,k:.7},{b:[-1.7,1.15,-1.8],T:.75,h:.75,k:1.2},{b:[1.3,1.2,1.5],T:.7,h:.75,k:1},{b:[-3.3,2.95,.5],T:1.25,h:3.9,k:2.2},{b:[4.9,.02,-2.4],T:.32,h:.05,k:.6,key:1,land:'y'}]);
const TT=chain([-1.75,1.02,.42],[{b:[-.95,.77,.2],T:.17,h:.03,land:'y'},{b:[.95,.77,-.38],T:.3,h:.19,land:'y'},{b:[1.75,.98,-.62],T:.24,h:.13},{b:[-1,.77,.45],T:.33,h:.22,land:'y'},{b:[-1.85,.95,.74],T:.24,h:.14},{b:[1.08,.77,.42],T:.33,h:.24,land:'y'},{b:[1.95,.94,.7],T:.24,h:.13},{b:[-1.1,.77,-.46],T:.34,h:.25,land:'y'},{b:[-2,.98,-.76],T:.25,h:.15},{b:[1.15,.77,-.5],T:.32,h:.22,land:'y'},{b:[2.05,.92,-.82],T:.25,h:.13},{b:[-.9,.77,-.1],T:.36,h:.3,land:'y'},{b:[-1.5,1.12,-.15],T:.24,h:.12},{b:[1.24,.77,.66],T:.22,h:.08,land:'y',key:1},{b:[2.5,.8,1.3],T:.3,h:.1}]);
const SQ=chain([-2.4,1.05,1.3],[{b:[4.87,2.7,2.45],T:.42,h:.3,land:'x'},{b:[-2,.02,2.85],T:.46,h:.75,land:'y'},{b:[-3.8,.75,2.6],T:.3,h:.2},{b:[4.87,2.95,-1.2],T:.46,h:.3,land:'x'},{b:[-1.7,1.75,-3.18],T:.36,h:.35,land:'z'},{b:[-3.2,.02,-2.3],T:.24,h:.05,land:'y'},{b:[-3.9,.7,-1.6],T:.24,h:.14},{b:[-.9,1.5,-3.18],T:.26,h:.08,land:'z'},{b:[4.87,1.6,.9],T:.4,h:.2,land:'x'},{b:[2.8,.75,3.18],T:.24,h:.05,land:'z'},{b:[1.9,.02,2.2],T:.18,land:'y'},{b:[.7,.7,1.2],T:.24,h:.12},{b:[4.87,3.6,-.5],T:.55,h:.9,land:'x'},{b:[-3.9,1.2,-2.7],T:.85,h:1.6},{b:[4.87,2.1,-2.75],T:.46,h:.35,land:'x'},{b:[-1.2,.02,-2.9],T:.4,h:.6,land:'y'},{b:[-2.2,.7,-2.5],T:.22,h:.1},{b:[4.87,.62,2.7],T:.38,h:.05,land:'x',key:1},{b:[4.2,.02,3],T:.1,land:'y',key:1}]);
const SWIM=Array.from({length:8},(_,i)=>({z:-8.75+2.5*i,v:5.9+[.0,.25,.45,.72,.5,.6,.2,.1][i],o:rnd()*6})),tri=s=>{s=((s%100)+100)%100;return s<50?-25+s:75-s};
const GLINT=Array.from({length:90},()=>[rnd()*50-25,rnd()*25-12.5,.6+rnd()*2.2,rnd()*6.3,.5+rnd()]);

const V=[
{k:'football',n:'Football',s:'Gold with my district team in school',m:[53.5,35],o:[-108,20],om:[0,-60],
 cam(t){const m=t%15<8?1:2,q=m===1?t%15:t%15-8,b=m===1?trackBall(PASS1,q-.4):[38,0,-4],k=smooth(0,4.6,q);return m===1?{t:[mix(14,42,k),.5,mix(-6,-2,k)],d:mix(56,29,k),a:rad(mix(-42,-62,k)),e:rad(mix(33,20,k))}:{t:[41,1,-2.5],d:mix(29,24,smooth(0,5,q)),a:rad(mix(-66,-54,smooth(0,6,q))),e:rad(18)}},
 plan(s,l){poly(rect(52.5,34),s);const p=(a,w=.12)=>paint(a,w,l);p(shut(rect(52.5,34)));p([[0,0,-34],[0,0,34]]);p(arc(0,0,9.15,0,2*PI));for(const q of[-1,1]){p([[52.5*q,0,-20.16],[36*q,0,-20.16],[36*q,0,20.16],[52.5*q,0,20.16]]);p([[52.5*q,0,-9.16],[47*q,0,-9.16],[47*q,0,9.16],[52.5*q,0,9.16]]);p(q>0?arc(41.5,0,9.15,PI-.925,PI+.925,20):arc(-41.5,0,9.15,-.925,.925,20))}},
 play(t,al){const T=t%15,one=T<8,q=(one?T:T-8)-.4,A=(one?Math.min(clamp((q+.4)/.4),clamp((7.4-q)/.6)):Math.min(clamp((q+.4)/.4),clamp((6.4-q)/.6)))*al,S=one?PASS1:PASS2,M=one?TEAM1:TEAM2,end=S[S.length-1].t1,ball=trackBall(S,q);
  goal(1,al,q-end,S[S.length-1].b);goal(-1,al,0,[0,0,0]);
  M.them.forEach((p,i)=>mark([p[0]+clamp((ball[0]-p[0])*.1,-2.5,2.5),.02,p[1]+clamp((ball[2]-p[1])*.12,-2.5,2.5)],.62,[160,170,255],.9*A));
  M.us.forEach((p,i)=>{const L=S[i-1],r=M.run[i],k=one?(L?smooth(L.t0-1.4,L.t1,q):1):smooth(-.4,i?1.4:.1,q),d=one&&i<4?smooth((S[i]||{t0:9}).t0,(S[i]||{t0:9}).t0+2.4,q)*5:0;mark([p[0]+r[0]*(1-k)+d,.02,p[1]+r[1]*(1-k)],.62,WHITE,A,1)});
  trace(S,q,A,{floor:0,r:.3,ball:.16,min:3.2,w:1.9,rest:9})}},
{k:'cricket',n:'Cricket',m:[68,68],round:1,o:[126,0],om:[-26,70],
 cam:t=>({t:[0,3,3],d:mix(146,128,smooth(0,9,t)),a:rad(-28+t*3.2),e:rad(27)}),
 plan(s,l,f){poly(arc(0,0,68,0,2*PI,90),s);paint(arc(0,0,66,0,2*PI,90),.22,l);paint([...arc(10.06,0,27.43,-PI/2,PI/2,30),...arc(-10.06,0,27.43,PI/2,PI*1.5,30),[10.06,0,-27.43]],.16,l);poly(rect(11.3,1.525),f>.02?rgb(mixc(FLOOR,WHITE,mix(.05,.34,f))):l);if(f>.02)for(const q of[-1,1]){paint([[10.06*q,0,-1.32],[10.06*q,0,1.32]],.05,l);paint([[8.84*q,0,-1.83],[8.84*q,0,1.83]],.05,l)}},
 play(t,al){const [q,A0]=loop(t,14),A=A0*al;for(const x of[-10.06,10.06])for(const z of[-.11,0,.11])paint([[x,0,z],[x,.71,z]],.04,rgb(WHITE,al),1);[[-15,-1],[-3,-24],[6,-25],[20,-52],[32,20],[-18,56],[-34,-44],[-58,14],[4,24],[44,-30]].forEach(p=>mark([p[0],.02,p[1]],.9,[160,170,255],.85*al));
  for(const s of SHOTS){if(q<s.t0)continue;const u=1-Math.pow(1-clamp((q-s.t0)/s.T),2),n=clamp((q-s.t0-s.T)/.8),ps=span(s,0,u,30),six=s.k6===6,four=s.k6===4;if(six)light(ps.map(p=>[p[0],.02,p[2]]),1,[9,7,48],.35*A,.35*A,0);light(ps,six?1.9:four?1.35:1,six?SUN:WHITE,(six?mix(.15,.55,n):four?mix(.1,.5,n):.16)*A,(six?mix(1,.95,n):four?mix(1,.72,n):.34)*A,six?1:0);if(u<1)dot3(ps[30],.3,WHITE,A,2.4);else if(six||four)dot3(s.b,.3,six?SUN:WHITE,.95*A,six?2.6:1.9,0)}}},
{k:'tennis',n:'Lawn tennis',m:[18.3,9.15],o:[22,-9],om:[69,46],
 cam:t=>({t:[.6,.7,0],d:mix(25,21,smooth(0,8,t)),a:rad(-62+Math.sin(t*.16)*16),e:rad(22)}),
 plan(s,l){poly(rect(18.3,9.15),s);const p=a=>paint(a,.07,l);p(shut(rect(11.885,5.485)));for(const z of[-4.115,4.115])p([[-11.885,0,z],[11.885,0,z]]);for(const x of[-6.4,6.4])p([[x,0,-4.115],[x,0,4.115]]);p([[-6.4,0,0],[6.4,0,0]]);p([[0,0,-6.4],[0,0,6.4]])},
 play(t,al){const [q,A]=loop(t,11.4);web(0,6.4,0,1.07,al,.914,38,8);pair(TEN,q-.4,A*al,.34,[[-12.6,1.2],[12.9,-1]],0);trace(TEN,q-.4,A*al,{floor:0,r:.16,ball:.07,min:3.4,rest:.1})}},
{k:'badminton',n:'Badminton',m:[8.7,5.05],o:[9,23],om:[60,69],
 cam:t=>({t:[0,2.45,0],d:mix(14.6,12.9,smooth(0,8,t)),a:rad(-38+Math.sin(t*.17)*18),e:rad(15)}),
 plan(s,l){poly(rect(8.7,5.05),s);const p=a=>paint(a,.045,l);p(shut(rect(6.7,3.05)));for(const z of[-2.59,2.59])p([[-6.7,0,z],[6.7,0,z]]);for(const x of[-5.94,5.94,-1.98,1.98])p([[x,0,-3.05],[x,0,3.05]]);for(const q of[-1,1])p([[1.98*q,0,0],[6.7*q,0,0]])},
 play(t,al){const [q,A]=loop(t,11.2);web(0,3.05,.79,1.55,al,1.524,30,6);pair(BAD,q-.4,A*al,.26,[[-3,.6],[4,-.6]],1);trace(BAD,q-.4,A*al,{floor:0,r:.16,ball:.05,min:3.2,rest:9})}},
{k:'squash',n:'Squash',m:[5.6,3.9],o:[33,23],om:[82,69],
 cam:t=>({t:[.2,2.05,0],d:mix(14.6,12.6,smooth(0,8,t)),a:rad(-52+Math.sin(t*.18)*24),e:rad(17)}),
 plan(s,l){poly(rect(4.875,3.2),s);const p=a=>paint(a,.05,l);p(shut(rect(4.875,3.2)));p([[-.565,0,-3.2],[-.565,0,3.2]]);p([[-.565,0,0],[-4.875,0,0]]);for(const q of[-1,1])p([[-.565,0,1.6*q],[-2.165,0,1.6*q],[-2.165,0,3.2*q]])},
 play(t,al){const [q,A]=loop(t,11.6),x=4.875,z=3.2,h=5.64,w=(a,o)=>light(a,o||1,WHITE,(o?.95:.5)*al,(o?.95:.5)*al,0);poly([[x,0,-z],[x,0,z],[x,h,z],[x,h,-z]],rgb(WHITE,.09*al));poly([[-x,0,-z],[x,0,-z],[x,h,-z],[-x,2.13,-z]],rgb(WHITE,.055*al));
  w([[x,0,-z],[x,h,-z],[x,h,z],[x,0,z]],1.3);w([[x,h,-z],[-x,2.13,-z],[-x,0,-z]],1.3);for(const y of[.43,1.83,4.57])light([[x,y,-z],[x,y,z]],1.2,SUN,.8*al,.8*al,0);light([[x,4.57,-z],[-x,2.13,-z]],1.2,SUN,.8*al,.8*al,0);
  trace(SQ,q-.4,A*al,{r:.1,ball:.05,min:3.2,rest:9});poly([[-x,0,z],[x,0,z],[x,h,z],[-x,2.13,z]],rgb(WHITE,.03*al));w([[x,h,z],[-x,2.13,z],[-x,0,z]],1);light([[x,4.57,z],[-x,2.13,z]],1.1,SUN,.5*al,.5*al,0)}},
{k:'table',n:'Table tennis',s:'Bronze with the Patel Hall team at IIT Kharagpur',m:[7,3.5],o:[22,44],om:[70,88],
 cam:t=>({t:[0,.86,0],d:mix(4.3,3.65,smooth(0,7,t)),a:rad(-34+Math.sin(t*.2)*20),e:rad(19)}),
 plan(s,l,f){poly(rect(7,3.5),s);if(f<.02)poly(rect(1.37,.7625),l);else{const c=rgb(mixc(DEEP,WHITE,.55),f);for(const x of[-1,1])for(const z of[-.62,.62])paint([[x,0,z],[x,.74,z]],.035,c,.8);poly(rect(1.37,.7625,0).map(p=>[p[0]*1.02,.01,p[2]*1.05]),rgb([9,7,48],.4*f));poly(rect(1.37,.7625,.74),rgb([22,17,86]));poly(rect(1.37,.7625,.76),rgb(mixc(DEEP,[70,62,196],f)));const w=rgb(WHITE);paint(shut(rect(1.36,.7525,.761)),.02,w,1);paint([[-1.37,.761,0],[1.37,.761,0]],.006,w,.7)}},
 play(t,al){const [q,A]=loop(t,7.4);web(0,.915,.76,.9125,al,.9125,34,4);trace(TT,q-.4,A*al,{floor:.76,r:.035,ball:.024,min:3.4,rest:.1})}},
{k:'running',n:'Running',m:[88.6,46.4],track:1,o:[-108,20],om:[0,-60],
 cam(t){const f=lead(t),a=lane(41.2,f-.006),b=lane(41.2,f+.006),h=Math.atan2(b[0]-a[0],b[2]-a[2]);return {t:[a[0],.4,a[2]],d:mix(38,31,smooth(0,6,t)),a:h+PI+rad(-34+Math.sin(t*.22)*14),e:rad(15+Math.sin(t*.17)*3)}},
 plan(s,l,f){const n=f>.02?420:120;poly(oval(46.26,n),s);poly(oval(36.5,n),rgb(DEEP));const k=f>.02?1:fine(1.22);for(let i=0;i<=8;i++){g.globalAlpha=i%8?k:1;paint(oval(36.5+i*1.22,n),.05,l,i%8?.4:.8)}g.globalAlpha=1;for(let i=0;i<8;i++){const r=36.5+i*1.22;paint([[LS,0,r],[LS,0,r+1.22]],.12,l)}},
 play(t,al){for(let i=7;i>=0;i--){const r=RUN[i],me=i===3,f=lead(t)+(me?.004:0)+Math.sin(t*r.p+r.o)*.0085,tail=Array.from({length:34},(_,j)=>{const p=lane(r.r,f-(33-j)*.0026);return [p[0],.9,p[2]]});light(tail.map(p=>[p[0],.02,p[2]]),1.6,[9,7,48],0,.5*al,0);light(tail,me?3:1.9,me?SUN:WHITE,0,(me?1:.8)*al,me?1:1);dot3(tail[33],.17,WHITE,al,me?4:3)}}},
{k:'swimming',n:'Swimming',m:[25.6,13.1],o:[22,-51],om:[70,19],water:1,
 cam(t){const x=tri(SWIM[3].v*t+3);return {t:[mix(0,x,.42),0,1],d:mix(40,33,smooth(0,6,t)),a:rad(-56+Math.sin(t*.13)*14),e:rad(24)}},
 plan(s,l,f){poly(rect(25.6,13.1),rgb(mixc([255,255,255],DEEP,1),f?.0001:.0001));poly(rect(25,12.5),s);paint(shut(rect(25,12.5)),.12,l,.9);g.globalAlpha=f>.02?1:mix(.35,1,fine(2.5));for(let i=1;i<10;i++)paint([[-25,0,-12.5+i*2.5],[25,0,-12.5+i*2.5]],.09,l,.5);g.globalAlpha=1},
 play(t,al){for(let i=0;i<10;i++)paint([[-23,.0,-11.25+i*2.5],[23,.0,-11.25+i*2.5]],.22,rgb([28,36,120],.55*al),.6);for(const q of GLINT){const a=Math.max(0,Math.sin(t*q[4]+q[3]))*.3*al,x=q[0]+Math.sin(t*.3+q[3])*.8;if(a>.02)light([[clamp(x-q[2],-25,25),.01,q[1]],[clamp(x+q[2],-25,25),.01,q[1]]],1,WHITE,0,a,0)}
  for(let i=0;i<8;i++){const w=SWIM[i],me=i===3,s=w.v*t+3+Math.sin(t*1.3+w.o)*.25,x=tri(s),dir=tri(s+.1)>x?1:-1,c=me?SUN:WHITE,n=22,leg=Math.min(13,((s%50)+50)%50);if(leg>.6)for(const q of[-1,1])light(Array.from({length:n},(_,j)=>{const b=(n-1-j)/(n-1)*leg;return [x-dir*b,.02,w.z+q*(.12+.92*(1-Math.exp(-b*.32)))+Math.sin(b*2.4-t*7)*.035*q]}),me?1.6:1.1,c,0,(me?.95:.6)*al,0);
   for(let j=0;j<3;j++){const p=((t*1.15+j/3+w.o)%1),r=.25+p*.95;light(ring([x-dir*(.4+p*2.6),.02,w.z],r,undefined,undefined,22),1,c,(1-p)*.32*al,(1-p)*.32*al,0)}dot3([x,.12,w.z],.2,me?SUN:WHITE,al,me?4:3)}}}];
function trackBall(S,t){for(const s of S)if(t<s.t1)return at(s,clamp((t-s.t0)/s.T));return S[S.length-1].b}
function web(x,hz,y0,y1,al,mid,n,m){const top=z=>mix(mid,y1,Math.abs(z)/hz);for(let i=0;i<=n;i++){const z=mix(-hz,hz,i/n);light([[x,y0,z],[x,top(z),z]],.5,WHITE,.3*al,.3*al,0)}for(let j=1;j<m;j++)light([-1,-.5,0,.5,1].map(q=>[x,mix(y0,top(q*hz),j/m),q*hz]),.5,WHITE,.3*al,.3*al,0);light([-1,-.5,0,.5,1].map(q=>[x,top(q*hz),q*hz]),1.8,WHITE,al,al,0);for(const q of[-1,1])light([[x,y0>.77?0:y0,hz*q],[x,y1,hz*q]],1.5,WHITE,.8*al,.8*al,0)}
/* two quiet markers that glide to wherever the next ball is struck */
function pair(S,t,al,r,home,all){for(const sd of[-1,1]){const h=home[sd<0?0:1],K=[[-1,h]];S.forEach((s,i)=>{const p=s.b;if(!s.land&&Math.sign(p[0])===sd&&i<S.length-1)K.push([s.t1,[p[0]+sd*.5,p[2]+(p[2]>0?.35:-.35)]])});if(Math.sign(S[0].a[0])===sd)K[0]=[-1,[S[0].a[0]+sd*.4,S[0].a[2]]];let q=K[K.length-1][1];for(let i=1;i<K.length;i++)if(t<K[i][0]){const u=smooth(K[i-1][0]+.15,K[i][0]-.05,t);q=[mix(K[i-1][1][0],K[i][1][0],u),mix(K[i-1][1][1],K[i][1][1],u)];break}mark([q[0],.02,q[1]],r,WHITE,.95*al,1);mark([q[0],.02,q[1]],r*1.9,WHITE,.35*al)}}

/* ---------- stage ---------- */
let sel=null,held=null,hot=null,tsel=0,clock=0,last=0,fly=1,flyT=1,from=null,cur=null,on=false,mine=false,raf=0,timer=0,born=0,want='',tall=false,mouse=[0,0],look=[0,0];V.forEach(v=>{v.f=0;v.h=0});
const pos=v=>tall?v.om:v.o,home=()=>{const w=tall?208:410;return {t:tall?[2,0,13]:[-1,0,-8],d:w*F0/W,a:0,e:rad(tall?64:60),l:5}};
const lerpCam=(a,b,k)=>{let da=((b.a-a.a+PI)%(2*PI)+2*PI)%(2*PI)-PI;const far=Math.hypot(a.t[0]-b.t[0],a.t[2]-b.t[2]),d=Math.exp(mix(Math.log(a.d),Math.log(b.d),k)),q=clamp((d-Math.min(a.d,b.d))/(Math.abs(a.d-b.d)||1)),u=Math.abs(Math.log(a.d/b.d))>1?(b.d<a.d?1-q:q):k;return {t:mix3(a.t,b.t,u),d:d+Math.sin(k*PI)*far*(Math.abs(Math.log(a.d/b.d))>1?0:.75),a:a.a+da*k,e:mix(a.e,b.e,k),l:Math.exp(mix(Math.log(a.l),Math.log(b.l),k))}};
const goalCam=()=>{if(!sel)return home();const c=sel.cam(tsel),p=pos(sel);return {t:[c.t[0]+p[0],c.t[1],c.t[2]+p[1]],d:c.d*(W/H<1.35?1.22:1),a:c.a,e:c.e,l:c.l||1.9}};
function go(v){if(v===sel)return;from=cur||home();fly=0;flyT=sel&&v?1.7:1.35;sel=v;tsel=0;[...box.children].forEach(b=>b.classList.toggle('on',v&&b.dataset.k===v.k));panel.classList.toggle('z',!!v);if(v){cap.textContent=v.n;if(v.s){const s=document.createElement('small');s.textContent=v.s;cap.append(s)}}if(calm)still()}
function draw(dt){clock+=dt;if(sel)tsel+=dt;fly=Math.min(1,fly+dt/flyT);const G=goalCam();cur=fly<1&&from?lerpCam(from,G,ease(fly)):G;
 look[0]+=(mouse[0]-look[0])*Math.min(1,dt*3);look[1]+=(mouse[1]-look[1])*Math.min(1,dt*3);aim({...cur,a:cur.a-look[0]*.07,e:clamp(cur.e+look[1]*.045,.1,1.5)});
 g.clearRect(0,0,W,H);let z=0;for(const v of V){v.f=clamp(v.f+(v===sel?dt/.9:-dt/.55));v.h=clamp(v.h+(v===hot&&!sel?dt/.18:-dt/.25));z=Math.max(z,v.f)}
 const order=[...V].sort((a,b)=>(a===sel)-(b===sel)||(b.track||0)-(a.track||0));if(sel&&sel.track){order.splice(order.indexOf(sel),1);order.unshift(sel)}
 for(const v of order){const i=V.indexOf(v),r=smooth(0,1,(clock-born-.1-i*.08)/.6),f=smooth(0,.5,v.f),zz=smooth(0,.3,z);if(!r)continue;const p=pos(v);O=[p[0],0,p[1]];
  let s=mixc(mixc(SUN,WHITE,v.h),DIM,zz),l=mixc(DEEP,DIML,zz);s=mixc(s,v.water?WATER:FLOOR,f);l=mixc(l,WHITE,f*(v.water?.62:.9));s=mixc(DEEP,s,r);l=mixc(DEEP,l,r);v.plan(rgb(s),rgb(l),f);
  if(v.track&&!sel&&zz<.5){const q=lead(clock*.55);light(Array.from({length:30},(_,j)=>lane(41.4,q-(29-j)*.004)),2.2,DEEP,0,r*(1-zz*2),0);dot3(lane(41.4,q),.9,DEEP,r*(1-zz*2),2.6,0)}
  v.al=f*smooth(.45,1,fly)}
 for(const v of V)if(v.f>0&&(v===sel||v.f>.02)){const p=pos(v);O=[p[0],0,p[1]];const a=v===sel?v.al:0;if(a>.01)v.play(Math.max(0,tsel-.75),a)}
 O=[0,0,0]}
function size(){const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(!r.width)return;W=r.width;H=r.height;tall=W/H<1.35;cv.width=Math.round(W*d);cv.height=Math.round(H*d);g.setTransform(d,0,0,d,0,0);cx=W/2;cy=H/2;F0=Math.min(H*1.35,W*.85);F=F0;if(fly>=1)from=null;if(calm)still();else if(!raf)draw(0)}
function still(){fly=1;V.forEach(v=>v.f=v===sel?1:0);clock=9;tsel=5.6;draw(0)}
function frame(ms){raf=0;const dt=Math.min(.05,(ms-last)/1000);last=ms;draw(dt);if(on)raf=requestAnimationFrame(frame)}

/* ---------- chips, with a small plan of each field ---------- */
const ICON={football:'<rect x="1" y="2" width="26" height="16.8" rx="1"/><path class="ln" d="M14 2v16.8M1 6h4.5v8.8H1M27 6h-4.5v8.8H27"/><circle class="ln" cx="14" cy="10.4" r="2.8"/>',cricket:'<ellipse cx="14" cy="10" rx="11.5" ry="9.5"/><ellipse class="ln" cx="14" cy="10" rx="6" ry="4.8"/><path class="ln" d="M11.2 10h5.6" stroke-width="1.8"/>',tennis:'<rect x="1.5" y="4" width="25" height="12"/><path class="ln" d="M1.5 5.7h25M1.5 14.3h25M14 4v12M7.8 5.7v8.6M20.2 5.7v8.6M7.8 10h12.4"/>',badminton:'<rect x="2.5" y="4.7" width="23" height="10.6"/><path class="ln" d="M2.5 6h23M2.5 14h23M14 4.7v10.6M10.6 4.7v10.6M17.4 4.7v10.6M2.5 10h8.1M17.4 10h8.1"/>',squash:'<rect x="4.5" y="3.5" width="19" height="13"/><path class="ln" d="M12.5 3.5v13M12.5 10h-8M12.5 6.7H9.3V3.5M12.5 13.3H9.3v3.2"/>',table:'<rect x="4" y="5" width="20" height="10.8"/><path class="ln" d="M4 10.4h20M14 3.5v13.8"/>',running:'<path fill-rule="evenodd" d="M9.5 1.5h9a8.5 8.5 0 0 1 0 17h-9a8.5 8.5 0 0 1 0-17zM10 6.7a3.3 3.3 0 0 0 0 6.6h8a3.3 3.3 0 0 0 0-6.6z"/><path class="ln" d="M9.7 4.1h8.6a5.9 5.9 0 0 1 0 11.8H9.7a5.9 5.9 0 0 1 0-11.8z"/>',swimming:'<rect x="1.5" y="3.5" width="25" height="13"/><path class="ln" d="M1.5 6.1h25M1.5 8.7h25M1.5 11.3h25M1.5 13.9h25"/>'};
box.innerHTML=V.map(v=>`<button type="button" data-k="${v.k}"><svg viewBox="0 0 28 20" aria-hidden="true">${ICON[v.k]}</svg>${v.n}</button>`).join('');
const say=a=>cap.setAttribute('aria-live',a?'off':'polite'),find=k=>V.find(v=>v.k===k)||null,start=()=>{if(on&&!raf&&!calm){last=performance.now();raf=requestAnimationFrame(frame)}};
const soon=(k,ms)=>{if(k===want)return;want=k;clearTimeout(timer);timer=setTimeout(()=>{want='';go(find(k))},ms)};
box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;clearTimeout(timer);want='';say(0);held=held===b.dataset.k?null:b.dataset.k;go(held||hover?find(b.dataset.k):null)});
box.addEventListener('focusin',e=>{const b=e.target.closest('button');if(b&&b.matches(':focus-visible'))go(find(b.dataset.k))});
const under=(x,y)=>{const d=norm(add(add(mul(R,(x-cx)/F),mul(U,-(y-cy)/F)),Z));if(d[1]>=0)return null;const k=-E[1]/d[1],X=E[0]+d[0]*k,Y=E[2]+d[2]*k;let best=null;for(const v of V){const p=pos(v),a=(X-p[0])/(v.m[0]+2),b=(Y-p[1])/(v.m[1]+2);if(v.round?a*a+b*b<1:Math.abs(a)<1&&Math.abs(b)<1)if(!best||v.m[0]<best.m[0])best=v}return best};
panel.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;mouse=[clamp(x/W*2-1,-1,1),clamp(y/H*2-1,-1,1)];const b=hover&&(e.movementX||e.movementY)&&e.target.closest('button');if(b){mine=true;say(0);if((sel&&sel.k)!==b.dataset.k)soon(b.dataset.k,110)}hot=e.target===cv&&!sel?under(x,y):null;cv.style.cursor=hot||sel?'pointer':''});
cv.addEventListener('click',e=>{const r=cv.getBoundingClientRect();clearTimeout(timer);want='';if(sel&&!held&&!mine)held=sel.k;else if(sel){held=null;go(null)}else{const v=under(e.clientX-r.left,e.clientY-r.top);if(v){held=v.k;go(v)}}});
panel.addEventListener('mouseleave',()=>{clearTimeout(timer);want='';mouse=[0,0];hot=null;if(hover&&mine&&!held)timer=setTimeout(()=>go(null),300);mine=false});
/* the tour: every sport in turn, then back to the overview */
if(window.tour)window.tour({el:cv,first:2200,steps:[...V.map(v=>v.k),null],stay:k=>k?6400:3000,go:k=>{say(1);go(find(k))},busy:()=>mine||!!held||!!box.querySelector(':focus-visible'),reset:()=>{held=null;go(null)}});
new ResizeObserver(size).observe(cv);
new IntersectionObserver(es=>{on=es[0].isIntersecting;if(on&&!born){born=clock||.0001}start()},{rootMargin:'0px'}).observe(cv);
}
