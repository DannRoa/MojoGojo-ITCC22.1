const $=id=>document.getElementById(id);
let sessionId=null,expires=0,tick=null;
function show(id){["v1","v2","xmas"].forEach(v=>$(v).classList.toggle("hidden",v!==id))}
async function api(path,body){
  const r=await fetch("/api/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||"Something went wrong. Please try again.");
  return d;
}
function startTimer(sec){
  expires=Date.now()+sec*1000;clearInterval(tick);
  tick=setInterval(()=>{const s=Math.max(0,Math.round((expires-Date.now())/1000));$("tm").textContent=s?`Expires in ${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`:"Code expired"},500);
}
$("b1").onclick=async()=>{
  const em=$("em").value.trim();
  if(!$("u").value.trim()||!$("p").value||!/^\S+@\S+\.\S+$/.test(em)){$("e1").textContent="Fill in username, password and a valid email.";return}
  $("b1").disabled=true;$("e1").textContent="Sending code…";
  try{
    const d=await api("login",{username:$("u").value.trim(),password:$("p").value,email:em});
    sessionId=d.sessionId;$("e1").textContent="";
    $("sub2").textContent="Enter the 6-digit code we emailed to "+em+".";
    show("v2");startTimer(d.expiresIn);$("o").focus();
  }catch(e){$("e1").textContent=e.message}
  $("b1").disabled=false;
};
$("rs").onclick=async()=>{
  try{const d=await api("resend",{sessionId});startTimer(d.expiresIn);$("e2").textContent="A new code was sent."}
  catch(e){$("e2").textContent=e.message}
};
$("bk").onclick=()=>{show("v1");sessionId=null;clearInterval(tick)};
$("b2").onclick=async()=>{
  try{
    await api("verify",{sessionId,code:$("o").value.trim()});
    clearInterval(tick);show("xmas");startXmas();
  }catch(e){$("e2").textContent=e.message}
};
$("lo").onclick=()=>{stopMusic();show("v1");$("p").value="";$("o").value=""};

// decorations
function startXmas(){
  if(!$("stars").children.length){for(let i=0;i<60;i++){const s=document.createElement("i");s.style.left=Math.random()*100+"%";s.style.top=Math.random()*60+"%";s.style.animationDelay=Math.random()*2+"s";$("stars").appendChild(s)}
  const c=["#ff3b3b","#ffd23f","#3bff6b","#3bd4ff","#ff3bd4"];for(let i=0;i<16;i++){const l=document.createElement("i");l.style.background=c[i%5];l.style.color=c[i%5];l.style.animationDelay=(i*.15)+"s";$("lights").appendChild(l)}}
  playMusic();
}

// synthesized "Jingle Bells" (public domain) + bass, looped
let ac,playing=false,loopT;
const N={C:261.63,D:293.66,E:329.63,F:349.23,G:392,A:440,B:493.88,C5:523.25};
const mel=[["E",1],["E",1],["E",2],["E",1],["E",1],["E",2],["E",1],["G",1],["C",1.5],["D",.5],["E",4],
["F",1],["F",1],["F",1.5],["F",.5],["F",1],["E",1],["E",1],["E",.5],["E",.5],["E",1],["D",1],["D",1],["E",1],["D",2],["G",2]];
function tone(f,t,d,type,v){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;o.connect(g);g.connect(ac.destination);
g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.start(t);o.stop(t+d+.05)}
function playMusic(){
  try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume();}catch(e){return}
  playing=true;$("mu").textContent="🔊 Music on";
  const beat=.3;let total=0;
  (function bar(){
    if(!playing)return;let t=ac.currentTime+.1;
    mel.forEach(([n,b])=>{tone(N[n],t,b*beat*.9,"triangle",.18);tone(N[n]*2,t,.12,"sine",.05);total=t;t+=b*beat});
    const len=mel.reduce((a,m)=>a+m[1],0)*beat;
    for(let i=0;i<len/(beat*2);i++){tone(i%2?196:130.81,ac.currentTime+.1+i*beat*2,beat*1.5,"sine",.12)}
    for(let i=0;i<len/(beat/2);i++){tone(4200,ac.currentTime+.1+i*beat/2,.05,"square",.015)} // sleigh-bell sparkle
    loopT=setTimeout(bar,len*1000+400);
  })();
}
function stopMusic(){playing=false;clearTimeout(loopT);if(ac)ac.suspend();$("mu").textContent="🔇 Music off"}
$("mu").onclick=()=>{if(playing){stopMusic()}else{if(ac)ac.resume();playMusic()}};

// snowfall (runs on every screen)
(function(){
  const cv=$("snow"),cx=cv.getContext("2d");let W,H,flakes=[];
  const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function size(){W=cv.width=innerWidth;H=cv.height=innerHeight;
    const n=Math.min(220,Math.floor(W*H/9000));
    flakes=Array.from({length:n},()=>mk(true))}
  function mk(rand){return{x:Math.random()*W,y:rand?Math.random()*H:-10,r:Math.random()*2.8+.8,s:Math.random()*1+.4,d:Math.random()*Math.PI*2,w:Math.random()*.02+.005}}
  function draw(){
    cx.clearRect(0,0,W,H);cx.fillStyle="#fff";
    for(const f of flakes){
      cx.globalAlpha=.4+f.r/4.5;cx.beginPath();cx.arc(f.x,f.y,f.r,0,7);cx.fill();
      if(!reduce){f.d+=f.w;f.y+=f.s+f.r*.25;f.x+=Math.sin(f.d)*.6;
        if(f.y>H+10)Object.assign(f,mk(false));if(f.x>W+10)f.x=-10;if(f.x<-10)f.x=W+10}
    }
    if(!reduce)requestAnimationFrame(draw)
  }
  addEventListener("resize",size);size();draw();
})();
