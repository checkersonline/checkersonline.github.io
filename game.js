"use strict";
const $=id=>document.getElementById(id),mode=document.body.dataset.mode,KEY="checkers-"+location.pathname;
let S,prefix=[],hint=null,timer,peer,conn,me=1,drawOffer=false;
// 1 = black (moves first, up the board), -1 = red; 2 / -2 = kings
function start(){const b=Array(64).fill(0);for(let i=0;i<64;i++){const r=i>>3;if((r+i%8)%2){if(r<3)b[i]=-1;if(r>4)b[i]=1}}return{b,turn:1,quiet:0,seen:{},hist:[],over:"",last:[]}}
const dirs=p=>Math.abs(p)==2?[[-1,-1],[-1,1],[1,-1],[1,1]]:[[-p,-1],[-p,1]];
const at=(i,dr,dc)=>{const r=(i>>3)+dr,c=i%8+dc;return r<0||r>7||c<0||c>7?-1:r*8+c};
function legal(b,side,force){const jumps=[],steps=[];
 for(let i=0;i<64;i++){const p=b[i];if(!p||p==9||Math.sign(p)!=side)continue;
  const jump=(pos,path,caps,bd)=>{let more=false;for(const[dr,dc]of dirs(p)){const m=at(pos,dr,dc),t=at(pos,2*dr,2*dc);
    if(t<0||bd[t]||!bd[m]||bd[m]==9||Math.sign(bd[m])!=-side)continue;more=true;
    const n=bd.slice();n[m]=9;n[t]=p;n[pos]=0;
    if(Math.abs(p)==1&&(t>>3)==(side==1?0:7))jumps.push({path:[...path,t],caps:[...caps,m]});else jump(t,[...path,t],[...caps,m],n)}
   if(!more&&caps.length)jumps.push({path,caps})};
  jump(i,[i],[],b);
  for(const[dr,dc]of dirs(p)){const t=at(i,dr,dc);if(t>=0&&!b[t])steps.push({path:[i,t],caps:[]})}}
 return jumps.length&&force?jumps:jumps.concat(steps)}
function apply(b,m){const n=b.slice(),from=m.path[0],to=m.path.at(-1);let p=n[from];n[from]=0;for(const c of m.caps)n[c]=0;if(Math.abs(p)==1&&(to>>3)==(p>0?0:7))p*=2;n[to]=p;return n}
function score(b,side){let s=0;for(let i=0;i<64;i++){const p=b[i];if(!p)continue;const r=i>>3,c=i%8,k=Math.abs(p)==2;
 let v=k?165:100+3*(p>0?7-r:r)+(r==(p>0?7:0)?12:0);if(c>1&&c<6&&r>1&&r<6)v+=6;s+=Math.sign(p)*v}return s*side}
function search(b,side,d,a,z,f){const ms=legal(b,side,f);if(!ms.length)return-10000-d;
 if(d<=0&&(!ms[0].caps.length||!f||d<-6))return score(b,side);
 for(const m of ms){const v=-search(apply(b,m),-side,d-1,-z,-a,f);if(v>a)a=v;if(a>=z)break}return a}
function best(depth){const f=$("force").checked,ms=legal(S.b,S.turn,f).sort(()=>Math.random()-.5);if(!depth)return ms[Math.random()*ms.length|0];
 let top=ms[0],a=-1e9;for(const m of ms){const v=-search(apply(S.b,m),-S.turn,depth-1,-1e9,-a,f);if(v>a){a=v;top=m}}return top}
 const STATS="checkers-stats";
function stats(){try{return JSON.parse(localStorage.getItem(STATS))||{w:0,l:0,d:0}}catch(e){return{w:0,l:0,d:0}}}
function record(){if(mode!="ai"||!S.over)return;const s=stats();s[S.over.startsWith("Black")?"w":S.over.startsWith("Red")?"l":"d"]++;try{localStorage.setItem(STATS,JSON.stringify(s))}catch(e){}showStats()}
function showStats(){const s=stats();$("stats").textContent=`Against the computer: ${s.w} won, ${s.l} lost, ${s.d} drawn`}
let audio;
function beep(f){if(!$("sound").checked)return;try{audio=audio||new AudioContext();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.setValueAtTime(.12,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.12);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.13)}catch(e){}}
function play(m){beep(m.caps.length?160:320);S.hist.push(JSON.stringify({...S,hist:[]}));const man=Math.abs(S.b[m.path[0]])==1;
 S.b=apply(S.b,m);S.quiet=m.caps.length||man?0:S.quiet+1;S.turn=-S.turn;S.last=[m.path[0],m.path.at(-1)];
 const k=S.b.join()+S.turn;S.seen[k]=(S.seen[k]||0)+1;
 if(!legal(S.b,S.turn,$("force").checked).length)S.over=(S.turn==1?"Red":"Black")+" wins!";
 else if(S.seen[k]>=3)S.over="Draw by repetition.";else if(S.quiet>=80)S.over="Draw by the 40-move rule.";
 prefix=[];hint=null;drawOffer=false;record();save();render(S.last[1]);think()}
function think(){clearTimeout(timer);if(mode=="ai"&&S.turn==-1&&!S.over)timer=setTimeout(()=>play(best(+$("level").value)),450)}
const mine=()=>!S.over&&(mode=="two"||(mode=="ai"&&S.turn==1)||(mode=="net"&&conn&&conn.open&&S.turn==me));
function click(i){if(!mine())return;const ms=legal(S.b,S.turn,$("force").checked),n=prefix.length;
 const hit=ms.filter(m=>n&&prefix.every((v,k)=>m.path[k]==v)&&m.path[n]==i);
 if(hit.length){const done=hit.find(m=>m.path.length==n+1);if(done){if(mode=="net")conn.send({m:done});play(done);return}prefix.push(i)}
 else prefix=ms.some(m=>m.path[0]==i)?[i]:[];render()}
function render(pop){const ms=mine()?legal(S.b,S.turn,$("force").checked):[],n=prefix.length;let b=S.b.slice();
 if(n>1){b[prefix[n-1]]=b[prefix[0]];b[prefix[0]]=0}
 const to=$("show").checked&&n?ms.filter(m=>prefix.every((v,k)=>m.path[k]==v)).map(m=>m.path[n]):[];
 const box=$("board");box.textContent="";
 for(let v=0;v<64;v++){const i=me==-1?63-v:v,dark=((i>>3)+i%8)%2,e=document.createElement("button");
  e.className="sq"+(dark?" dk":"")+(prefix.at(-1)==i?" sel":"")+(to.includes(i)?" to":"")+(hint&&hint.includes(i)?" hint":"")+(S.last.includes(i)?" last":"");
  e.tabIndex=dark?0:-1;const p=b[i];e.setAttribute("aria-label",`Row ${8-(i>>3)} column ${i%8+1} ${p?(p>0?"black":"red")+(Math.abs(p)==2?" king":""):"empty"}`);
  if(p){const d=document.createElement("span");d.className="pc "+(p>0?"b":"w")+"";d.textContent=Math.abs(p)==2?"♛":"";e.append(d)}
  e.onclick=()=>click(i);box.append(e)}
 if(pop!=null&&!matchMedia("(prefers-reduced-motion:reduce)").matches){const q=i=>box.children[me==-1?63-i:i],a=q(S.last[0]).getBoundingClientRect(),z=q(pop),r=z.getBoundingClientRect();
  z.firstChild?.animate([{transform:`translate(${a.x-r.x}px,${a.y-r.y}px)`},{transform:"none"}],{duration:260,easing:"ease-out"})}
 if(S.over){const o=document.createElement("div");o.className="end";o.innerHTML="<strong></strong><button>Play again</button>";o.firstChild.textContent=S.over;o.lastChild.onclick=()=>$("new").onclick();box.append(o)}
 const count=s=>S.b.filter(p=>Math.sign(p)==s).length;
 $("status").textContent=S.over||(mode=="net"&&!(conn&&conn.open)?"Invite a friend to start.":`${S.turn==1?"Black":"Red"} to move. Black ${count(1)}, Red ${count(-1)}`);
 $("undo").disabled=mode=="net"||!S.hist.length||(mode=="ai"&&!!S.over);$("hint").disabled=mode=="net"||!mine()}
function save(){if(mode!="net")try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function reset(){clearTimeout(timer);S=start();prefix=[];hint=null;drawOffer=false;save();render()}
function agree(){S.over="Draw agreed.";clearTimeout(timer);record();save();render()}
$("new").onclick=()=>{if(mode=="net"&&conn)conn.send({n:1});reset()};
$("undo").onclick=()=>{clearTimeout(timer);do{const h=S.hist.pop();S={...JSON.parse(h),hist:S.hist}}while(mode=="ai"&&S.turn!=1&&S.hist.length);prefix=[];hint=null;save();render();think()};
$("hint").onclick=()=>{hint=best(6).path;render()};
$("draw").onclick=()=>{if(S.over)return;
 if(mode=="two")agree();
 else if(mode=="ai"){if(score(S.b,-1)<=0)agree();else $("status").textContent="The computer declines the draw."}
 else if(conn&&conn.open){if(drawOffer){conn.send({a:1});agree()}else{conn.send({d:1});$("status").textContent="Draw offered."}}};
$("show").onchange=()=>render();$("force").onchange=()=>{prefix=[];if(mode=="net"&&conn)conn.send({f:$("force").checked,n:1});reset()};
$("level").hidden=mode!="ai";showStats();
document.querySelectorAll("[data-p]").forEach(x=>x.onclick=()=>{const p=$(x.dataset.p);p.hidden=!p.hidden});$("room").hidden=mode!="net";
function wire(c){conn=c;c.on("open",()=>{if(me==1)c.send({f:$("force").checked,n:1});$("force").disabled=me==-1;reset()});
 c.on("data",d=>{if("f" in d)$("force").checked=d.f;if(d.n)reset();
  if(d.m){const m=legal(S.b,S.turn,$("force").checked).find(x=>x.path.join()==d.m.path.join());if(m&&S.turn==-me)play(m)}
  if(d.d){drawOffer=true;$("status").textContent="Your friend offers a draw. Press Draw to accept."}if(d.a)agree()});
 c.on("close",()=>$("status").textContent="Your friend left the game.")}
function connect(room){if(!window.Peer){$("status").textContent="Online play could not load. Check your connection and reload.";return}
 if(peer)peer.destroy();peer=new Peer();peer.on("error",()=>$("status").textContent="Could not connect. Ask for a new link or reload.");
 peer.on("open",id=>{if(room)wire(peer.connect(room,{reliable:true}));else{const l=$("link");l.hidden=false;l.value=location.href.split("?")[0]+"?room="+id;l.select();navigator.clipboard?.writeText(l.value).catch(()=>{});$("status").textContent="Send this link to your friend and keep this tab open."}});
 peer.on("connection",c=>{if(conn&&conn.open)c.on("open",()=>c.close());else wire(c)})}
$("invite").onclick=()=>connect();
S=start();try{const s=JSON.parse(localStorage.getItem(KEY));if(mode!="net"&&s&&s.b)S=s}catch(e){}
const room=new URLSearchParams(location.search).get("room");
if(mode=="net"&&room){me=-1;$("invite").hidden=true}
render();think();if(mode=="net"&&room)connect(room);
