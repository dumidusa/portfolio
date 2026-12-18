/* Text-mode animations. Each effect is a pure function of (state, width, height, time). */
import { prefersReducedMotion } from '../format';

export type Fx = { init(W: number, H: number): any; step(st: any, W: number, H: number, t: number, dt: number): string };
export type Art = { id: string; title: string; static?: boolean; art?: string; anim?: (t: number) => string };

export const AXG=(W,H)=>{const g=Array.from({length:H},()=>Array(W).fill(' '));
  const put=(x,y,s)=>{x=Math.round(x);y=Math.round(y);if(y<0||y>=H)return;s=String(s);for(let i=0;i<s.length;i++){const X=x+i;if(X>=0&&X<W)g[y][X]=s[i]}};
  const box=(x,y,w,h,t?:string)=>{x=Math.round(x);y=Math.round(y);put(x,y,'┌'+'─'.repeat(Math.max(0,w-2))+'┐');for(let j=1;j<h-1;j++){put(x,y+j,'│'+' '.repeat(Math.max(0,w-2))+'│')}put(x,y+h-1,'└'+'─'.repeat(Math.max(0,w-2))+'┘');if(t)put(x+2,y,' '+t+' ')};
  const hl=(a,b,y,c='─')=>{for(let x=Math.min(a,b);x<=Math.max(a,b);x++)put(x,y,c)};
  const vl=(x,a,b,c='│')=>{for(let y=Math.min(a,b);y<=Math.max(a,b);y++)put(x,y,c)};
  const fit=(s,n)=>{s=String(s);return s.length>n?s.slice(0,Math.max(0,n-1))+'…':s+' '.repeat(n-s.length)};
  return{g,put,box,hl,vl,fit,out:()=>g.map(r=>r.join('')).join('\n')}};
const AXrnd=n=>{let x=Math.sin(n*9301+49297)*233280;return x-Math.floor(x)};
const AXclock=t=>{const s=Math.floor(t);return'['+String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')+']'};
const AXlog=(st,t,msg)=>{st.log.push(AXclock(t)+' '+msg);if(st.log.length>6)st.log.shift()};

/* blue/green deploy with metric-driven rollback (the idea behind flipguard) */
const FX_DEPLOY={init(){return{t0:0,n:0,live:'blue',v:3,log:[],seen:{}}},
 step(st,W,H,t){const C=AXG(W,H),P=18;
  if(t-st.t0>=P){const fail=st.n%3===2;if(!fail){st.live=st.live==='blue'?'green':'blue';st.v++}st.n++;st.t0=t;st.seen={}}
  const e=t-st.t0,fail=st.n%3===2,tgt=st.live==='blue'?'green':'blue',vNew=st.v+1;
  const once=(k,at,msg)=>{if(e>=at&&!st.seen[k]){st.seen[k]=1;AXlog(st,t,msg)}};
  once('push',3,`git push · CI built image v1.${vNew}`);once('pull',3.2,`${tgt}: pulling v1.${vNew}`);once('up',6,`${tgt}: container up on :${tgt==='blue'?8081:8082}`);
  once('h1',6.8,`GET /healthz → 200 ✓`);
  if(fail){once('h2',7.8,`error rate 7.4% > 2% budget ✗`);once('rb',8.6,`rollback: ${st.live} stays live, 0 users hit`)}
  else{once('h2',7.8,`GET /healthz → 200 ✓  p99 41ms`);once('sw',9,`nginx upstream → ${tgt} · reload, 0 dropped`);once('dr',11,`${st.live}: drained, kept as rollback`)}
  const switched=!fail&&e>=9,cur=switched?tgt:st.live;
  const compact=W<58||H<17;
  C.put(1,0,C.fit(compact?'blue/green deploy':'flipguard · blue/green deploy · auto-rollback',W-2));
  const bh=compact?4:Math.max(6,Math.min(7,Math.floor((H-7)/2))),uw=9,nx=compact?uw+2:Math.floor(W*.26),nw=compact?9:11,bx=compact?nx+nw+5:Math.floor(W*.6),bw=W-bx-1,blueY=1,greenY=blueY+bh+(compact?0:1),cy=blueY+bh-(compact?0:0);
  C.box(0,cy-2,uw,5,'users');C.put(2,cy,'◉ ◉ ◉');
  C.box(nx,cy-2,nw,5,'nginx');C.put(nx+2,cy,C.fit('→'+cur,nw-3));
  const state=c=>{if(c===cur)return['● LIVE',`v1.${c===st.live&&!switched?st.v:(switched?vNew:st.v)}`,`p99 ${38+Math.round(AXrnd(Math.floor(t*2))*9)}ms`];
    if(c===tgt){if(e<3)return['○ idle',`v1.${st.v-1}`,''];if(e<6){const k=Math.min(1,(e-3)/3),n=Math.round(k*8);return['↓ pulling','▓'.repeat(n)+'░'.repeat(8-n),`v1.${vNew}`]}
      if(fail&&e>=7.8)return['✗ FAILED','rolled back',`err 7.4%`];if(e<9)return['◐ checking',`health ${e<6.8?0:e<7.8?1:2}/2`,`v1.${vNew}`]}
    if(switched&&c===st.live)return e<11?['◑ draining',`${Math.max(0,Math.round((11-e)*2))} conns`,`v1.${st.v}`]:['○ standby','rollback ready',`v1.${st.v}`];
    return['○ idle','',''];};
  ([['blue',blueY],['green',greenY]] as [string,number][]).forEach(([c,y])=>{C.box(bx,y,bw,bh,c);const s=state(c);s.slice(0,bh-2).forEach((l,i)=>C.put(bx+2,y+1+i,C.fit(l,bw-4)))});
  /* links */
  const lx=nx+nw,mx=Math.floor((lx+bx)/2),bc=blueY+Math.floor(bh/2),gc=greenY+Math.floor(bh/2);
  const link=(y0,y1,on)=>{const h=on?'━':'┄',v=on?'┃':'┆';C.hl(lx,mx,y0,h);C.vl(mx,y0,y1,v);C.hl(mx,bx-1,y1,h);C.put(mx,y0,y1<y0?(on?'┛':'┘'):(on?'┓':'┐'));C.put(mx,y1,y1<y0?(on?'┏':'┌'):(on?'┗':'└'))};
  link(cy-1,bc,cur==='blue');link(cy+1,gc,cur==='green');C.hl(uw,nx-1,cy,'━');
  /* packets */
  const path:number[][]=[];for(let x=uw;x<nx;x++)path.push([x,cy]);const ty=cur==='blue'?bc:gc,y0=cur==='blue'?cy-1:cy+1;for(let x=lx;x<mx;x++)path.push([x,y0]);const dy=ty>y0?1:-1;for(let y=y0;y!==ty;y+=dy)path.push([mx,y]);for(let x=mx;x<bx;x++)path.push([x,ty]);
  for(let k=0;k<path.length;k+=6){const i=Math.floor(k+t*12)%path.length;C.put(path[i][0],path[i][1],'●')}
  if(!fail&&e>=3&&e<9){/* health probes to the new box */const ny=tgt==='blue'?bc:gc;const q=Math.floor((e*10)%((bx-mx)||1));if(e>=6)C.put(mx+q,ny,'?')}
  const ly=greenY+bh+(compact?0:1);for(let i=0;i<H-ly;i++){const l=st.log[st.log.length-(H-ly)+i];if(l)C.put(1,ly+i,C.fit(l,W-2))}
  return C.out()}};

/* raft leader election: leader dies, timers expire, a candidate wins a majority */
const FX_RAFT={init(){return{t0:0,leader:0,term:3,log:[],seen:{},cand:2,down:-1}},
 step(st,W,H,t){const C=AXG(W,H),P=14,N=5;
  if(t-st.t0>=P){st.leader=st.cand;st.t0=t;st.seen={};st.down=-1;let c;do{c=Math.floor(AXrnd(st.term*7.3+t)*N)}while(c===st.leader);st.cand=c}
  const e=t-st.t0,once=(k,at,msg)=>{if(e>=at&&!st.seen[k]){st.seen[k]=1;AXlog(st,t,msg)}};
  if(e>=5&&e<10)st.down=st.leader;else if(e>=10)st.down=-1;
  once('crash',5,`n${st.leader+1} crashed · no heartbeats`);once('to',7,`n${st.cand+1} timeout → candidate, term ${st.term+1}`);once('win',8.3,`n${st.cand+1} wins 4/5 votes → LEADER t${st.term+1}`);once('back',10,`n${st.leader+1} back · rejoins as follower`);
  if(e>=8.3&&!st.seen.term){st.seen.term=1;st.term++}
  const L=e<5?st.leader:e<8.3?-1:st.cand,compact=W<58||H<17,bw=compact?9:13,bh=3;
  C.put(1,0,C.fit(compact?`raft · term ${st.term}`:`raft · 5 nodes · term ${st.term} · leader election`,W-2));
  const top=2,logH=compact?1:2,cxm=W/2,cym=top+(H-top-logH-1)/2,rx=Math.max(8,W/2-bw/2-1),ry=Math.max(2,(H-top-logH-bh-1)/2);
  const pos=[...Array(N)].map((_,i)=>{const a=-Math.PI/2+i*2*Math.PI/N;return[cxm+Math.cos(a)*rx,cym+Math.sin(a)*ry]});
  const timer=i=>{if(i===L||i===st.down)return 0;if(e<5||e>=8.3){return((e%1)/1)*.35}const sp=i===st.cand?1:.7+AXrnd(i+st.term)*.2;return Math.min(1,(e-5)/2*sp)};
  /* messages */
  const msg=(a,b,k,ch)=>{const[x0,y0]=pos[a],[x1,y1]=pos[b];C.put(x0+(x1-x0)*k,y0+(y1-y0)*k,ch)};
  if(L>=0){const k=(e%1)/.7;if(k<1)for(let i=0;i<N;i++)if(i!==L&&i!==st.down)msg(L,i,k,'•')}
  if(e>=7&&e<7.6)for(let i=0;i<N;i++)if(i!==st.cand&&i!==st.down)msg(st.cand,i,(e-7)/.6,'?');
  if(e>=7.6&&e<8.2)for(let i=0;i<N;i++)if(i!==st.cand&&i!==st.down)msg(i,st.cand,(e-7.6)/.6,'✓');
  pos.forEach(([x,y],i)=>{const X=Math.round(x-bw/2),Y=Math.round(y-1);C.box(X,Y,bw,bh);
    const bl=bw-5;let lab;if(i===st.down)lab=compact?'✗':'✗ down';else if(i===L)lab=compact?'★':'★ LEADER';else if(i===st.cand&&e>=7&&e<8.3)lab=compact?'?':'? VOTING';else{const n=Math.round(timer(i)*bl);lab='▓'.repeat(n)+'░'.repeat(Math.max(0,bl-n))}
    C.put(X+1,Y+1,C.fit(`n${i+1} ${lab}`,bw-2))});
  const mid=compact?'':e<5?'heartbeats ok':e<7?'no leader · timers running':e<8.3?'election · RequestVote':`new leader n${st.cand+1}`;C.put(cxm-Math.min(W-2,mid.length)/2,cym,C.fit(mid,W-2));if(!compact)C.put(cxm-3,cym+1,`term ${st.term}`);
  for(let i=0;i<logH;i++){const l=st.log[st.log.length-logH+i];if(l)C.put(1,H-logH+i,C.fit(l,W-2))}
  return C.out()}};

/* sandwich attack: a bot wraps a big swap with a buy before and a sell after */
const FX_SAND={init(){return{t0:0,blk:21048311,log:[],seen:{}}},
 step(st,W,H,t){const C=AXG(W,H),P=13;
  if(t-st.t0>=P){st.t0=t;st.blk++;st.seen={}}
  const e=t-st.t0,r=k=>AXrnd(st.blk*3.1+k),once=(k,at,msg)=>{if(e>=at&&!st.seen[k]){st.seen[k]=1;AXlog(st,t,msg)}};
  const vETH=(40+Math.round(r(1)*110)),slip=(1+Math.round(r(2)*4)),prof=(vETH*slip/100*.22).toFixed(2),tok=['PEPE','WIF','MOG','TURBO'][Math.floor(r(3)*4)];
  once('spot',3,`victim: swap ${vETH} ETH→${tok}, slippage ${slip}%`);once('bund',4.5,`bot builds bundle: buy · victim · sell`);once('seal',9,`block #${st.blk} · bot +${prof} ETH · victim −${(slip*.8).toFixed(1)}%`);
  const compact=W<58||H<17;C.put(1,0,C.fit(compact?'sandwich attack':'sandwich attack · how a MEV bot wraps a big swap',W-2));
  const mw=compact?Math.floor(W*.5):Math.floor(W*.36),bx=mw+(compact?1:3),bw=W-bx-1,top=1,bh=H-top-(compact?1:3);
  C.box(0,top,mw,bh,'mempool');C.box(bx,top,bw,bh,`block #${st.blk}`);
  const pool=['transfer 0.2 ETH','swap USDC→ETH','approve DAI','swap 0.4 ETH→USDC','mint NFT','transfer USDT','swap ETH→ARB','stake 3 ETH'];
  const rows=bh-2,victimRow=Math.min(rows-1,2+Math.floor(e<3?e/3*(rows-3):rows-3));
  for(let i=0;i<rows;i++){const k=Math.floor(t*1.5)+i;let s=pool[Math.floor(AXrnd(k)*pool.length)];C.put(2,top+1+i,C.fit(s,mw-4))}
  if(e<9){const vs=`» swap ${vETH} ETH→${tok}`;C.put(1,top+1+Math.min(rows-1,Math.floor(Math.min(e,3)/3*(rows-1))),C.fit(vs,mw-2))}
  const lines=[`1 BUY ${tok}   bot   price ▲`,`2 SWAP ${vETH} ETH  victim  worse fill`,`3 SELL ${tok}  bot   +${prof} ETH`];
  const others=['4 transfer 0.2 ETH','5 swap USDC→ETH','6 approve DAI','7 stake 3 ETH','8 swap ETH→ARB'];
  if(e>=4.5){const n=Math.min(3+others.length,Math.floor((e-4.5)/.45)+1);[...lines,...others].slice(0,Math.min(n,rows)).forEach((l,i)=>C.put(bx+2,top+1+i,C.fit(l,bw-4)))}
  else{const k=Math.floor(e*3)%4;C.put(bx+2,top+1,C.fit('building'+'.'.repeat(k),bw-4))}
  if(e>=6&&rows>=6){/* the price the victim pushes */const sp='▁▂▅▇▆▃▁',n=Math.min(sp.length,Math.floor((e-6)*3));C.put(bx+2,top+rows,C.fit(`${tok} price ${sp.slice(0,n)}`,bw-4))}
  const logH=compact?1:2;for(let i=0;i<logH;i++){const l=st.log[st.log.length-logH+i];if(l)C.put(1,H-logH+i,C.fit(l,W-2))}
  return C.out()}};

export const ACAP: Record<string,string>={deploy:'How my final-year project ships a new version: build it, health-check it, move the traffic, and roll back by itself when the error rate goes up.',raft:'How a cluster picks a new leader when one machine dies. This is the consensus my research builds on.',sandwich:'How a MEV bot wraps a big swap with a buy before it and a sell after it. My research paper measures this attack.'};
export const FX: Record<string, Fx>={deploy:FX_DEPLOY,raft:FX_RAFT,sandwich:FX_SAND,
 fire:{init(W,H){return{b:new Float32Array(W*(H+2))}},step(s,W,H,t){const b=s.b,R=' .:-=+*#%@';const HH=H+2;
   for(let x=0;x<W;x++)b[(HH-1)*W+x]=Math.random()<.6?1:Math.random()*.4;
   for(let y=0;y<HH-1;y++)for(let x=0;x<W;x++){const r=Math.random()*3|0;const src=(y+1)*W+Math.min(W-1,Math.max(0,x-r+1));b[y*W+x]=Math.max(0,b[src]-Math.random()*.11-.015)}
   let o='';for(let y=0;y<H;y++){for(let x=0;x<W;x++){const v=b[y*W+x];o+=R[Math.min(R.length-1,v*R.length|0)]}o+='\n'}return o}},
 plasma:{init(){return{}},step(s,W,H,t){const R=' .,:;-=+*%#@';let o='';for(let y=0;y<H;y++){for(let x=0;x<W;x++){const X=x/W*6,Y=y/H*4;const v=Math.sin(X+t)+Math.sin(Y*1.3-t*1.1)+Math.sin((X+Y)*.8+t*.7)+Math.sin(Math.hypot(X-3+Math.sin(t*.5)*2,Y-2+Math.cos(t*.4))*2);o+=R[Math.floor((v+4)/8*(R.length-1)+.5)]}o+='\n'}return o}},
 starfield:{init(W,H){const s:number[][]=[];for(let i=0;i<220;i++)s.push([Math.random()*2-1,Math.random()*2-1,Math.random()]);return{s}},step(st,W,H,t,dt){const g=Array.from({length:H},()=>Array(W).fill(' '));
   for(const p of st.s){p[2]-=dt*.35;if(p[2]<=.02){p[0]=Math.random()*2-1;p[1]=Math.random()*2-1;p[2]=1}const x=Math.round(W/2+p[0]/p[2]*W*.35),y=Math.round(H/2+p[1]/p[2]*H*.45);if(x>=0&&x<W&&y>=0&&y<H)g[y][x]=p[2]<.2?'@':p[2]<.4?'*':p[2]<.7?'+':'.'}return g.map(r=>r.join('')).join('\n')}},
 donut:{init(){return{A:0,B:0}},step(s,W,H,t,dt){s.A+=dt*1.1;s.B+=dt*.55;const{A,B}=s;const out=Array(W*H).fill(' '),z=Array(W*H).fill(0);const cA=Math.cos(A),sA=Math.sin(A),cB=Math.cos(B),sB=Math.sin(B);const K=Math.min(W*.5,H)*.55;
   for(let j=0;j<6.28;j+=.07)for(let i=0;i<6.28;i+=.02){const c=Math.sin(i),d=Math.cos(j),e=Math.sin(j),f=Math.cos(i),h=d+2,D=1/(c*h*sA+e*cA+5),l=Math.cos(i),m=Math.sin(i)*0+cB,n=Math.sin(B);
     const tt=c*h*cA-e*sA;const x=Math.round(W/2+K*2*D*(l*h*cB-tt*n)),y=Math.round(H/2+K*D*(l*h*n+tt*cB));const N=Math.round(8*((e*sA-c*d*cA)*cB-c*d*sA-e*cA-l*d*n));
     if(y>=0&&y<H&&x>=0&&x<W){const o=x+W*y;if(D>z[o]){z[o]=D;out[o]='.,-~:;=!*#$@'[N>0?N:0]}}}
   let s2='';for(let y=0;y<H;y++)s2+=out.slice(y*W,y*W+W).join('')+'\n';return s2}},
 life:{init(W,H){const g=new Uint8Array(W*H);for(let i=0;i<g.length;i++)g[i]=+(Math.random()<.28);return{g,acc:0,gen:0}},step(s,W,H,t,dt){s.acc+=dt;if(s.acc>.09){s.acc=0;s.gen++;const g=s.g,n=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let c=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)c+=g[((y+dy+H)%H)*W+(x+dx+W)%W];const a=g[y*W+x];n[y*W+x]=(a&&(c===2||c===3))||(!a&&c===3)?1:0}s.g=n;if(s.gen>600){Object.assign(s,FX.life.init(W,H))}}
   let o='';for(let y=0;y<H;y++){for(let x=0;x<W;x++)o+=s.g[y*W+x]?'█':' ';o+='\n'}return o}}
};

/** character cell size of a <pre> */
export function charSize(pre: HTMLElement) {
  const sp = document.createElement('span'); sp.textContent = 'MMMMMMMMMM';
  sp.style.cssText = 'position:absolute;visibility:hidden;white-space:pre'; pre.appendChild(sp);
  const r = sp.getBoundingClientRect(); sp.remove();
  return { w: r.width / 10 || 8, h: parseFloat(getComputedStyle(pre).lineHeight) || 16 };
}

/** run an effect inside a <pre>; returns a controller */
export function runFx(pre: HTMLElement, name: string, { speed = 1, maxRows = 40 } = {}) {
  const fx = FX[name]; let W = 0, H = 0, st: any = null, t = 0, last = performance.now(), raf = 0, paused = false, spd = speed;
  const size = () => { const cs = charSize(pre); const w = pre.clientWidth || 600; W = Math.max(20, Math.floor(w / cs.w) - 1); H = Math.min(maxRows, Math.max(10, Math.round(W * 0.32))); st = fx.init(W, H); };
  size();
  const reduced = prefersReducedMotion();
  const tick = (now: number) => { const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)) * spd; last = now; if (!paused) { t += dt; pre.textContent = fx.step(st, W, H, t, dt); } raf = requestAnimationFrame(tick); };
  if (reduced) pre.textContent = fx.step(st, W, H, 1.2, 0.05); else raf = requestAnimationFrame(tick);
  const ro = new ResizeObserver(() => { const ow = W; size(); if (ow !== W && reduced) pre.textContent = fx.step(st, W, H, 1.2, 0.05); });
  ro.observe(pre);
  return { stop() { cancelAnimationFrame(raf); ro.disconnect(); }, pause(p: boolean) { paused = p; }, speed(v: number) { spd = v; }, get paused() { return paused; } };
}

/* ---------- gallery: original pieces ---------- */
function rackArt(on){const L=[' .----------------------------------.'];const names=['web-01','web-02','db-01','cache','backup'];
  names.forEach((n,i)=>{const leds=[0,1,2].map(j=>on[i*3+j]?'o':'.').join(' ');L.push(' |'+(` [${leds}]  ${'|'.repeat(14)}  ${n}`).padEnd(34)+'|');L.push(' |----------------------------------|')});
  L.pop();L.push(' \'----------------------------------\'');L.push('   ||                            ||');return L.join('\n')}
export const GALLERY: Art[]=[
 {id:'mountains',title:'Ridge line at dawn',static:true,art:String.raw`                                         .
                    /\                  /^\              .
     .             /  \      /\        /   \     
                  /    \    /  \  /\  /  ^  \        /\
          /\     /  /\  \  /    \/  \/  / \  \      /  \
         /  \   /  /  \  \/  /\  \   \ /   \  \    / /\ \
        / /\ \_/  /    \    /  \  \   /     \  \__/ /  \ \
    ___/ /  \    /      \__/    \__\_/       \_____/    \_\___
   ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
      ~~~~   ~~~~~~~~    ~~~~~~    ~~~~~~~~~~    ~~~~~   ~~~~`},
 {id:'rack',title:'Server rack, lights blinking',anim(t){const on:boolean[]=[];for(let i=0;i<15;i++)on.push(Math.sin(t*(2+i*.7)+i*1.3)>-.2);return rackArt(on)}},
 {id:'cat',title:'Cat on the keyboard',anim(t){const keys='qwertyuiasdfghjkzxcvbnm,'.split('');const hit=Math.floor(t*6)%keys.length;const typed=('~$ '+'asdfjkl;;;;fffffff'.slice(0,Math.floor(t*4)%19)).padEnd(24);
   const row=(a,b)=>a.map((k,i)=>(b+i)===hit?'[#]':`[${k}]`).join('');const blink=Math.floor(t*1.5)%6===0?'-.-':'o.o';
   return `        ${typed}
              /\\_/\\
             ( ${blink} )   prrr
        ____ > ^ < _______________________
       / ${row(keys.slice(0,8),0)} /
      / ${row(keys.slice(8,16),8)} /
     /_${row(keys.slice(16,24),16)}_/`}}
];
