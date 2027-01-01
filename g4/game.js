(() => {
"use strict";
const canvas=document.getElementById("view"),ctx=canvas.getContext("2d"),$=id=>document.getElementById(id);
const W=16,H=16,FOV=Math.PI/3,TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
const map=["1111111111111111","1000000000000001","1011100111011101","1000100000010001","1110101111010111","1000001000000001","1011101011101101","1000000000100001","1011110110101101","1000010000000001","1111011110111101","1000000000000001","1011101110111101","1000001000000001","1000000000000001","1111111111111111"].map(r=>r.split("").map(Number));
const records=[{x:3.5,y:3.5,got:false},{x:12.5,y:5.5,got:false},{x:8.5,y:13.5,got:false}],lockers=[{x:2.5,y:7.5},{x:13.5,y:9.5}];
let player,enemy,keys={},running=false,locked=false,hidden=false,light=true,battery=100,will=100,recordCount=0,last=0,elapsed=0,footstep=0,msgTimer=0,audio=null,enemyNear=0;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),wall=(x,y)=>x<0||y<0||x>=W||y>=H||map[Math.floor(y)][Math.floor(x)]!==0;
function resize(){const d=Math.min(devicePixelRatio||1,1.6);canvas.width=Math.floor(innerWidth*d);canvas.height=Math.floor(innerHeight*d);ctx.setTransform(d,0,0,d,0,0)}
function say(t,d=3){$("message").textContent=t;$("message").classList.add("show");msgTimer=d}
function tone(freq=65,duration=.12,type="sine",gain=.025){if(!audio)return;const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(gain,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}
function initAudio(){if(audio){audio.resume();return}try{audio=new(window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.type="sawtooth";o.frequency.value=43;g.gain.value=.006;o.connect(g).connect(audio.destination);o.start()}catch{}}
function reset(){player={x:1.7,y:1.7,a:0};enemy={x:13.4,y:13.4,a:0,active:false,mode:"wander",target:null,alert:0};records.forEach(r=>r.got=false);battery=100;will=100;recordCount=0;hidden=false;light=true;running=true;elapsed=0;keys={};$("objective").textContent="記録片を探す 0 / 3";$("status").textContent="探索中";$("end-screen").classList.add("hidden");$("title-screen").classList.add("hidden");say("……誰か、いる？",3);last=performance.now();requestAnimationFrame(loop)}
function finish(win){running=false;document.exitPointerLock?.();$("end-title").textContent=win?"校舎の外へ":"まだ、帰れない。";$("end-copy").textContent=win?"朝の光が見える。けれど、背後のチャイムはもう一度鳴った。":"暗闇の中で、足音が止まった。あなたのすぐ後ろで。";$("end-screen").classList.remove("hidden")}
function interact(){if(!running)return;if(hidden){hidden=false;$("status").textContent="探索中";say("ロッカーを出た。",2);return}let found=null,nd=1.65;for(const r of records)if(!r.got&&dist(player,r)<nd){nd=dist(player,r);found={type:"record",obj:r}}for(const l of lockers)if(dist(player,l)<nd){nd=dist(player,l);found={type:"locker",obj:l}}if(found?.type==="record"){found.obj.got=true;recordCount++;will=clamp(will+8,0,100);tone(520,.18,"triangle",.05);say(["紙が、まだ温かい。","『振り返るな』と書いてある。","最後の一枚。筆跡は、あなたのものだ。"][recordCount-1],3.5);$("objective").textContent="記録片を探す "+recordCount+" / 3";if(recordCount===3)say("出口の鍵が開いた。廊下の奥へ。",4);return}if(found?.type==="locker"){hidden=true;$("status").textContent="ロッカーの中";say("息を止める。外で、何かが歩いている。",2.5);return}if(recordCount===3&&dist(player,{x:14.45,y:14.35})<1.8){finish(true);return}say("何もない。……本当に？",2)}
function move(dt){if(hidden)return;const fast=keys.ShiftLeft||keys.ShiftRight;let f=(keys.KeyW?1:0)-(keys.KeyS?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0);if(!f&&!s)return;const len=Math.hypot(f,s);f/=len;s/=len;const speed=fast?3.1:2.05,dx=(Math.cos(player.a)*f-Math.sin(player.a)*s)*speed*dt,dy=(Math.sin(player.a)*f+Math.cos(player.a)*s)*speed*dt,nx=player.x+dx,ny=player.y+dy;if(!wall(nx,player.y))player.x=nx;if(!wall(player.x,ny))player.y=ny;footstep-=dt;if(footstep<=0){footstep=fast?.28:.5;tone(fast?92:58,.045,"triangle",fast?.018:.008);if(fast)enemy.alert=2.3}}
function clearPath(a,b){const n=Math.ceil(dist(a,b)*12);for(let i=1;i<n;i++){const t=i/n;if(wall(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false}return true}
function nextWaypoint(from,to){
 const sx=Math.floor(from.x),sy=Math.floor(from.y),tx=Math.floor(to.x),ty=Math.floor(to.y),q=[[sx,sy]],seen=new Map([[sx+","+sy,null]]);
 for(let i=0;i<q.length;i++){const [x,y]=q[i];if(x===tx&&y===ty)break;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+","+ny;if(!wall(nx+.5,ny+.5)&&!seen.has(k)){seen.set(k,x+","+y);q.push([nx,ny])}}}
 let k=tx+","+ty;if(!seen.has(k))return null;let prev=seen.get(k);while(prev&&prev!==sx+","+sy){k=prev;prev=seen.get(k)}const [x,y]=k.split(",").map(Number);return{x:x+.5,y:y+.5};
}
let routeTimer=0,enemyWaypoint=null;
function updateEnemy(dt){
 if(!enemy.active&&elapsed>13){enemy.active=true;say("……足音が、ひとつ多い。",3)}
 if(!enemy.active)return;
 const d=dist(enemy,player),visible=light&&!hidden&&d<8&&Math.abs(norm(Math.atan2(player.y-enemy.y,player.x-enemy.x)-enemy.a))<1.25&&clearPath(enemy,player);
 if(visible||enemy.alert>0){enemy.mode="hunt";enemy.target={x:player.x,y:player.y};enemy.alert=Math.max(0,enemy.alert-dt)}
 else if(enemy.mode==="hunt"&&d>8){enemy.mode="wander";enemy.target=null;enemyWaypoint=null}
 if(enemy.mode==="wander"&&(!enemy.target||dist(enemy,enemy.target)<.65)){const p=[[13.5,13.5],[8.5,7.5],[3.5,11.5],[12.5,3.5]][Math.floor(Math.random()*4)];enemy.target={x:p[0],y:p[1]};enemyWaypoint=null}
 routeTimer-=dt;
 if(enemy.target&&(routeTimer<=0||!enemyWaypoint||dist(enemy,enemyWaypoint)<.35)){enemyWaypoint=nextWaypoint(enemy,enemy.target);routeTimer=.35}
 if(enemyWaypoint){const a=Math.atan2(enemyWaypoint.y-enemy.y,enemyWaypoint.x-enemy.x);enemy.a=a;const sp=enemy.mode==="hunt"?1.8:.68,nx=enemy.x+Math.cos(a)*sp*dt,ny=enemy.y+Math.sin(a)*sp*dt;if(!wall(nx,enemy.y))enemy.x=nx;if(!wall(enemy.x,ny))enemy.y=ny}
 const danger=dist(enemy,player);enemyNear=clamp(1-danger/7,0,1);$("danger").classList.toggle("active",danger<5&&!hidden);
 if(danger<.72&&!hidden){finish(false);return}
 if(danger<4&&!hidden)will=clamp(will-dt*(enemy.mode==="hunt"?12:5),0,100);else will=clamp(will+dt*2,0,100);
 if(will<=0)finish(false)
}
function project(x,y){const dx=x-player.x,dy=y-player.y,d=Math.hypot(dx,dy),a=norm(Math.atan2(dy,dx)-player.a);return{d,a,sx:innerWidth/2+(a/(FOV/2))*(innerWidth/2)}}
function render(){
 const w=innerWidth,h=innerHeight,hor=h*.5;
 ctx.clearRect(0,0,w,h);
 // Ceiling and tiled school corridor floor.
 const cg=ctx.createLinearGradient(0,0,0,hor);cg.addColorStop(0,"#050609");cg.addColorStop(.72,"#17191a");cg.addColorStop(1,"#292923");ctx.fillStyle=cg;ctx.fillRect(0,0,w,hor);
 const fg=ctx.createLinearGradient(0,hor,0,h);fg.addColorStop(0,"#34342f");fg.addColorStop(.35,"#242521");fg.addColorStop(1,"#08090a");ctx.fillStyle=fg;ctx.fillRect(0,hor,w,h-hor);
 // Floor perspective seams converge at the corridor horizon.
 ctx.save();ctx.lineWidth=1;ctx.strokeStyle="rgba(164,157,137,.13)";
 for(let i=-9;i<=9;i++){ctx.beginPath();ctx.moveTo(w/2+i*8,hor+2);ctx.lineTo(w/2+i*w*.19,h);ctx.stroke()}
 for(let i=1;i<=10;i++){const t=i/10,y=hor+(h-hor)*t*t;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
 ctx.restore();
 const z=new Float32Array(Math.ceil(w/2));
 for(let x=0;x<w;x+=2){
  const a=player.a-FOV/2+x/w*FOV,rx=Math.cos(a),ry=Math.sin(a);
  let d=0,hitX=0,hitY=0,side=0;
  while(d<18&&!wall(player.x+rx*d,player.y+ry*d)){d+=.025}
  hitX=player.x+rx*d;hitY=player.y+ry*d;
  const fx=hitX-Math.floor(hitX),fy=hitY-Math.floor(hitY);
  side=Math.abs(rx)>Math.abs(ry)?0:1;
  let tex=side===0?fy:fx;
  const cd=d*Math.cos(a-player.a);z[x/2]=cd;
  const hh=Math.min(h*2,h/(cd*.88)),top=(h-hh)/2;
  const beam=light?Math.max(0,1-Math.abs(x/w-.5)*1.55):.12;
  const distance=clamp(1-cd/12,.08,.92);
  const flicker=light?(.91+.09*Math.sin(elapsed*19+x*.037)):1;
  let shade=distance*(light?(.28+beam*.92):.22)*flicker;
  if(side===1)shade*=.72;
  const band=hitY%1;
  // Painted upper wall, worn lower wall and a dark skirting strip.
  const lower=band>.69;
  const r=Math.floor((lower?64:83)*shade),g=Math.floor((lower?62:82)*shade),b=Math.floor((lower?54:76)*shade);
  ctx.fillStyle="rgb("+r+","+g+","+b+")";ctx.fillRect(x,top,2,hh);
  const seam=(Math.floor((side===0?hitX:hitY)*2)%2===0);
  if(seam){ctx.fillStyle="rgba(8,9,9,"+(.12+(.18*(1-distance)))+")";ctx.fillRect(x,top+hh*.69,2,hh*.012)}
  // Repeating classroom wall panels and faint plaster texture.
  const panel=Math.floor((side===0?hitY:hitX)*2);
  if(panel%3===0&&cd<8){
   ctx.fillStyle="rgba(3,4,5,"+(.12*distance)+")";
   ctx.fillRect(x,top+hh*.12,2,hh*.54);
   ctx.fillStyle="rgba(170,163,143,"+(.08*shade)+")";
   ctx.fillRect(x,top+hh*.12,1,hh*.54);
  }
  // Fluorescent ceiling fixtures appear as pale rectangles in the distance.
  if(cd<7&&Math.abs(norm(a-player.a))<.23&&Math.floor(hitX+hitY)%4===0){
   ctx.fillStyle="rgba(190,190,165,"+(shade*.055)+")";ctx.fillRect(x,top,2,hh*.08);
  }
  // A subtle beam bloom, strongest at the centre of the flashlight.
  if(light&&beam>.2){ctx.fillStyle="rgba(205,194,155,"+(beam*.018*distance)+")";ctx.fillRect(x,top,2,hh)}
 }
 // Dust motes catch the flashlight close to the player.
 if(light){
  for(let i=0;i<24;i++){
   const px=(Math.sin(i*91.7+elapsed*.23)*.5+.5)*w;
   const py=(Math.sin(i*37.1+elapsed*.41)*.5+.5)*h;
   const alpha=.08+.12*Math.sin(elapsed*2+i);
   ctx.fillStyle="rgba(205,199,174,"+Math.max(0,alpha)+")";ctx.fillRect(px,py,1.2,1.2);
  }
 }
 // Light falloff and peripheral darkness keep the playable view readable but tense.
 const glow=ctx.createRadialGradient(w*.5,h*.51,Math.min(w,h)*.04,w*.5,h*.51,Math.max(w,h)*.68);
 glow.addColorStop(0,light?"rgba(0,0,0,0)":"rgba(0,0,0,.42)");
 glow.addColorStop(.48,"rgba(0,0,0,.12)");glow.addColorStop(1,"rgba(0,0,0,.78)");
 ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
 drawRecords(z,w,h);if(enemy.active)drawEnemy(z,w,h);
 if(hidden){ctx.fillStyle="rgba(0,0,0,.88)";ctx.fillRect(0,0,w,h);const g=ctx.createRadialGradient(w/2,h*.78,4,w/2,h*.78,h*.7);g.addColorStop(0,"rgba(40,34,28,.12)");g.addColorStop(1,"rgba(0,0,0,.8)");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);ctx.fillStyle="#aaa397";ctx.font="12px serif";ctx.textAlign="center";ctx.fillText("息を潜める",w/2,h*.8)}
}
function drawRecords(z,w,h){for(const r of records){if(r.got)continue;const p=project(r.x,r.y);if(Math.abs(p.a)>FOV*.65||p.d<.2)continue;const col=clamp(Math.floor(p.sx/2),0,z.length-1);if(p.d>z[col]+.2)continue;const size=Math.min(h*.5,h/(p.d*.9));ctx.fillStyle=light?"#b5a477":"#403d32";ctx.fillRect(p.sx-size*.12,h*.5-size*.1,size*.24,size*.55);ctx.fillStyle="#ded4ad";ctx.fillRect(p.sx-size*.06,h*.5-size*.02,size*.12,size*.05)}}
function drawEnemy(z,w,h){
 const p=project(enemy.x,enemy.y);
 if(Math.abs(p.a)>FOV*.78||p.d<.2)return;
 const col=clamp(Math.floor(p.sx/2),0,z.length-1);
 if(p.d>z[col]+.12)return;
 const size=Math.min(h*2.1,h/(p.d*.58)),cx=p.sx,top=h*.5-size*.88;
 const near=clamp(1-p.d/9,0,1),phase=elapsed*2.1;
 const sway=Math.sin(phase)*size*.018,step=Math.sin(phase*2.4)*size*.055;
 ctx.save();
 ctx.globalAlpha=clamp(1-p.d/19,.2,.98);
 ctx.translate(sway,0);
 // A tall, unnaturally narrow body with shoulders that hang too low.
 ctx.shadowColor="rgba(0,0,0,.95)";ctx.shadowBlur=size*.12;
 ctx.fillStyle="#020203";
 ctx.beginPath();
 ctx.moveTo(cx-size*.105,top+size*.38);
 ctx.quadraticCurveTo(cx-size*.28,top+size*.38,cx-size*.31,top+size*.58);
 ctx.lineTo(cx-size*.23,top+size*.91);
 ctx.lineTo(cx-size*.13,top+size*.91);
 ctx.lineTo(cx-size*.16,top+size*.62);
 ctx.quadraticCurveTo(cx,top+size*.7,cx+size*.16,top+size*.62);
 ctx.lineTo(cx+size*.13,top+size*.91);
 ctx.lineTo(cx+size*.24,top+size*.91);
 ctx.lineTo(cx+size*.32,top+size*.56);
 ctx.quadraticCurveTo(cx+size*.27,top+size*.38,cx+size*.1,top+size*.38);
 ctx.closePath();ctx.fill();
 // Arms: long enough to look wrong, with slow independent sway.
 ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#030304";
 ctx.lineWidth=size*.075;
 ctx.beginPath();ctx.moveTo(cx-size*.2,top+size*.43);ctx.quadraticCurveTo(cx-size*.34,top+size*.62+step,cx-size*.3,top+size*.88);ctx.stroke();
 ctx.beginPath();ctx.moveTo(cx+size*.2,top+size*.43);ctx.quadraticCurveTo(cx+size*.35,top+size*.62-step,cx+size*.29,top+size*.9);ctx.stroke();
 // Legs separate below the coat-like torso.
 ctx.lineWidth=size*.09;
 ctx.beginPath();ctx.moveTo(cx-size*.105,top+size*.78);ctx.lineTo(cx-size*.12+step,top+size*1.12);ctx.stroke();
 ctx.beginPath();ctx.moveTo(cx+size*.105,top+size*.78);ctx.lineTo(cx+size*.12-step,top+size*1.12);ctx.stroke();
 // Neck and tilted, featureless head framed by ragged hair.
 ctx.fillStyle="#010102";
 ctx.beginPath();ctx.ellipse(cx,top+size*.27,size*.145,size*.205,Math.sin(phase*.7)*.07,0,TAU);ctx.fill();
 ctx.beginPath();ctx.moveTo(cx-size*.14,top+size*.22);ctx.quadraticCurveTo(cx-size*.19,top+size*.02,cx-size*.03,top+size*.04);ctx.quadraticCurveTo(cx+size*.18,top-size*.01,cx+size*.15,top+size*.25);ctx.lineTo(cx+size*.12,top+size*.46);ctx.lineTo(cx+size*.07,top+size*.32);ctx.lineTo(cx-size*.08,top+size*.43);ctx.lineTo(cx-size*.13,top+size*.3);ctx.closePath();ctx.fill();
 // Only close up: two tiny, cold reflections, not cartoon eyes.
 if(near>.32){
  ctx.shadowBlur=size*.035;ctx.fillStyle="rgba(190,185,169,"+(.18+near*.68)+")";
  ctx.fillRect(cx-size*.075,top+size*.27,size*.035,size*.009);
  ctx.fillRect(cx+size*.04,top+size*.27,size*.035,size*.009);
 }
 // Distortion and a faint floor shadow make it feel present in the room.
 ctx.shadowBlur=0;ctx.fillStyle="rgba(0,0,0,.45)";
 ctx.beginPath();ctx.ellipse(cx,h*.5+size*.93,size*.25,size*.045,0,0,TAU);ctx.fill();
 if(near>.55&&Math.sin(elapsed*17)>0.35){
  ctx.fillStyle="rgba(120,12,16,"+(near*.11)+")";
  ctx.fillRect(cx-size*.3,top+size*.1,size*.6,size*.85);
 }
 ctx.restore();
}
function updateHud(){$("battery-bar").style.width=battery+"%";$("battery-value").textContent=Math.ceil(battery)+"%";$("will-bar").style.width=will+"%";$("will-value").textContent=Math.ceil(will)+"%";let p=hidden?"E ロッカーから出る":"";if(!hidden){for(const r of records)if(!r.got&&dist(player,r)<1.65)p="E 記録片を拾う";for(const l of lockers)if(dist(player,l)<1.65)p="E ロッカーに隠れる";if(recordCount===3&&dist(player,{x:14.45,y:14.35})<1.8)p="E 外へ出る"}$("prompt").textContent=p}
function loop(t){if(!running)return;const dt=Math.min((t-last)/1000||0,.04);last=t;elapsed+=dt;move(dt);if(light&&!hidden){battery=clamp(battery-dt*.72,0,100);if(battery<=0)light=false}if(keys.KeyF){keys.KeyF=false;if(battery>0){light=!light;tone(180,.05,"square",.02)}else say("電池が切れている。",2)}updateEnemy(dt);if(msgTimer>0&&(msgTimer-=dt)<=0)$("message").classList.remove("show");render();updateHud();requestAnimationFrame(loop)}
$("start").addEventListener("click",()=>{initAudio();reset();canvas.requestPointerLock?.()});$("restart").addEventListener("click",()=>{initAudio();reset();canvas.requestPointerLock?.()});canvas.addEventListener("click",()=>{if(running)canvas.requestPointerLock?.()});document.addEventListener("pointerlockchange",()=>{locked=document.pointerLockElement===canvas;$("status").textContent=locked?(hidden?"ロッカーの中":"探索中"):"クリックして視点を操作"});document.addEventListener("mousemove",e=>{if(locked&&running&&!hidden)player.a+=e.movementX*.0024});document.addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="KeyE"&&!e.repeat)interact();if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault()});document.addEventListener("keyup",e=>keys[e.code]=false);window.addEventListener("blur",()=>keys={});window.addEventListener("resize",resize);resize();
})();