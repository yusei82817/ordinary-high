import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const canvas=document.querySelector("#world"),root=document.querySelector("#game-root");
const overlay=document.querySelector("#overlay"),pausePanel=document.querySelector("#pause-panel"),loading=document.querySelector("#loading");
const hint=document.querySelector("#hint"),toastEl=document.querySelector("#toast");
const clockEl=document.querySelector("#clock"),positionEl=document.querySelector("#position"),biomeEl=document.querySelector("#biome"),statusEl=document.querySelector("#world-status");
const scene=new THREE.Scene();scene.background=new THREE.Color(0x91b9c0);scene.fog=new THREE.Fog(0x91b9c0,35,105);
const camera=new THREE.PerspectiveCamera(74,innerWidth/innerHeight,.08,180);camera.rotation.order="YXZ";
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
scene.add(new THREE.HemisphereLight(0xcce7ee,0x4c5944,1.45));
const sun=new THREE.DirectionalLight(0xffe6bb,2.15);sun.position.set(-28,42,18);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-35;sun.shadow.camera.right=35;sun.shadow.camera.top=35;sun.shadow.camera.bottom=-35;sun.shadow.bias=-.00025;scene.add(sun);
const world=new THREE.Group();scene.add(world);
const mats={
grass:new THREE.MeshStandardMaterial({color:0x668e51,roughness:1}),grass2:new THREE.MeshStandardMaterial({color:0x789b5b,roughness:1}),
dirt:new THREE.MeshStandardMaterial({color:0x76543a,roughness:1}),stone:new THREE.MeshStandardMaterial({color:0x777f7a,roughness:1}),
sand:new THREE.MeshStandardMaterial({color:0xc5ad79,roughness:1}),wood:new THREE.MeshStandardMaterial({color:0x795239,roughness:1}),
leaves:new THREE.MeshStandardMaterial({color:0x3d704a,roughness:1}),leaves2:new THREE.MeshStandardMaterial({color:0x578552,roughness:1}),
water:new THREE.MeshStandardMaterial({color:0x4b9eaa,roughness:.25,metalness:.08,transparent:true,opacity:.83}),
brick:new THREE.MeshStandardMaterial({color:0xa85f4b,roughness:1}),glass:new THREE.MeshStandardMaterial({color:0x91c7c2,roughness:.2,metalness:.1})
};
const blockTypes=[{id:"grass",name:"草ブロック",color:"#668e51"},{id:"dirt",name:"土",color:"#76543a"},{id:"stone",name:"石",color:"#777f7a"},{id:"wood",name:"木材",color:"#795239"},{id:"leaves",name:"葉",color:"#3d704a"},{id:"brick",name:"レンガ",color:"#a85f4b"}];
const cubeGeo=new THREE.BoxGeometry(1,1,1),blocks=new Map(),blockMeshes=new Map(),decorations=[];
let selected=0,playing=false,paused=true,worldSeed=Date.now()>>>0,worldTime=.28,toastTimer=0;
const player={x:0,y:2.2,z:5,vx:0,vy:0,vz:0,yaw:0,pitch:0,onGround:false};
const keys=new Set(),raycaster=new THREE.Raycaster();raycaster.far=7;
const matFor=id=>mats[id]||mats.grass;
const keyOf=(x,y,z)=>`${x},${y},${z}`;
function randomAt(x,z){let n=Math.sin(x*127.1+z*311.7+worldSeed*.00013)*43758.5453;return n-Math.floor(n)}
function heightAt(x,z){const hills=Math.sin(x*.105+worldSeed*.001)*1.25+Math.cos(z*.13)*.9+Math.sin((x+z)*.055)*1.2;return Math.max(1,Math.floor(2.2+hills))}
function addBlock(x,y,z,id,save=true){x=Math.round(x);y=Math.round(y);z=Math.round(z);const k=keyOf(x,y,z);if(blocks.has(k))return false;const mesh=new THREE.Mesh(cubeGeo,matFor(id));mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData={x,y,z,id};world.add(mesh);blocks.set(k,id);blockMeshes.set(k,mesh);if(save)dirty=true;return true}
function removeBlock(x,y,z){const k=keyOf(x,y,z),mesh=blockMeshes.get(k);if(!mesh)return false;world.remove(mesh);mesh.geometry.dispose();blocks.delete(k);blockMeshes.delete(k);dirty=true;return true}
function makeTree(x,z){const y=heightAt(x,z);for(let i=1;i<=3;i++)addBlock(x,y+i,z,"wood",false);for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=3;dy<=5;dy++){if(Math.abs(dx)+Math.abs(dz)+(dy===5?1:0)<=4&&randomAt(x+dx*3+dy,z+dz)>.12)addBlock(x+dx,y+dy,z+dz,randomAt(x+dx,z+dz)>.5?"leaves":"leaves",false)}}
function makeRock(x,z){const y=heightAt(x,z);const geo=new THREE.DodecahedronGeometry(.65+randomAt(x,z)*.45,0),mesh=new THREE.Mesh(geo,mats.stone);mesh.position.set(x,y+.15,z);mesh.scale.y=.72;mesh.castShadow=true;mesh.receiveShadow=true;world.add(mesh);decorations.push(mesh)}
function generate(seed=worldSeed){worldSeed=seed;for(const m of blockMeshes.values()){world.remove(m);m.geometry.dispose()}blocks.clear();blockMeshes.clear();for(const d of decorations)world.remove(d);decorations.length=0;
for(let x=-15;x<=15;x++)for(let z=-15;z<=15;z++){const h=heightAt(x,z),edge=Math.hypot(x,z);for(let y=0;y<h;y++){let id=y===h-1?(edge>20?"sand":(randomAt(x,z)>.91?"grass2":"grass")):(y<h-3?"stone":"dirt");addBlock(x,y,z,id,false)}}
for(let x=-13;x<=13;x++)for(let z=-13;z<=13;z++){const r=randomAt(x*2.2,z*1.8);if(Math.hypot(x,z)>4&&r>.986)makeTree(x,z);else if(r>.977&&Math.hypot(x,z)>5)makeRock(x,z)}
const waterGeo=new THREE.PlaneGeometry(13,10);const lake=new THREE.Mesh(waterGeo,mats.water);lake.rotation.x=-Math.PI/2;lake.position.set(13,2.45,-12);world.add(lake);decorations.push(lake);
player.x=0;player.z=5;player.y=heightAt(0,5)+2.1;player.vx=player.vy=player.vz=0;dirty=true;statusEl.textContent="WORLD READY";updateBiome()}
function updateBiome(){const d=Math.hypot(player.x,player.z);biomeEl.textContent=d>20?"HIGHLANDS":d>13?"DRYLAND":"MEADOW"}
let dirty=false;function saveWorld(){const data={seed:worldSeed,time:worldTime,blocks:[...blocks].map(([k,id])=>[k,id]),player:{x:player.x,y:player.y,z:player.z}};try{localStorage.setItem("open-frontier-save",JSON.stringify(data));dirty=false;notify("世界を保存しました")}catch(e){notify("保存に失敗しました")}}
function loadWorld(){try{const data=JSON.parse(localStorage.getItem("open-frontier-save")||"null");if(!data||!Array.isArray(data.blocks))return false;generate(data.seed);for(const mesh of blockMeshes.values())world.remove(mesh);blocks.clear();blockMeshes.clear();for(const [k,id] of data.blocks){const [x,y,z]=k.split(",").map(Number);addBlock(x,y,z,id,false)}worldTime=data.time??.28;if(data.player)Object.assign(player,data.player);dirty=false;notify("保存した世界を読み込みました");return true}catch(e){return false}}
function notify(message){toastEl.textContent=message;toastEl.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove("show"),1800)}
function buildHotbar(){const bar=document.querySelector("#hotbar");bar.innerHTML="";blockTypes.forEach((b,i)=>{const el=document.createElement("button");el.className="slot"+(i===selected?" selected":"");el.innerHTML=`<span class="slot-number">${i+1}</span><span class="swatch" style="background:${b.color}"></span><span class="slot-name">${b.name}</span>`;el.addEventListener("click",()=>selectBlock(i));bar.append(el)})}
function selectBlock(i){selected=(i+blockTypes.length)%blockTypes.length;buildHotbar();notify("選択: "+blockTypes[selected].name)}
function targetBlock(){raycaster.setFromCamera(new THREE.Vector2(0,0),camera);return raycaster.intersectObjects([...blockMeshes.values()],false)[0]||null}
function breakBlock(){const hit=targetBlock();if(!hit)return;const p=hit.object.userData;if(p.y===0){notify("地盤の最下層は壊せません");return}removeBlock(p.x,p.y,p.z)}
function placeBlock(){const hit=targetBlock();if(!hit)return;const n=hit.face.normal,p=hit.object.userData,x=p.x+Math.round(n.x),y=p.y+Math.round(n.y),z=p.z+Math.round(n.z);if(Math.abs(x-player.x)<1&&Math.abs(z-player.z)<1&&Math.abs(y-(player.y-1))<2){notify("自分と重なる場所には置けません");return}if(!addBlock(x,y,z,blockTypes[selected].id))notify("そこには設置できません")}
function lock(){canvas.requestPointerLock?.()}
document.querySelector("#start-button").addEventListener("click",()=>{overlay.classList.add("hidden");playing=true;paused=false;lock();hint.textContent="WASDで移動 / 左クリックで破壊 / 右クリックで設置"});
document.querySelector("#resume-button").addEventListener("click",()=>{pausePanel.classList.add("hidden");playing=true;paused=false;lock()});
document.querySelector("#menu-button").addEventListener("click",()=>pauseGame());
document.querySelector("#back-button").addEventListener("click",()=>{pausePanel.classList.add("hidden");overlay.classList.remove("hidden");playing=false;paused=true;document.exitPointerLock?.()});
document.querySelector("#new-world-button").addEventListener("click",()=>{generate((Math.random()*0xffffffff)>>>0);pausePanel.classList.add("hidden");playing=true;paused=false;lock();notify("新しいフロンティアが誕生しました")});
document.querySelector("#save-button").addEventListener("click",saveWorld);
function pauseGame(){if(!playing)return;playing=false;paused=true;pausePanel.classList.remove("hidden");document.exitPointerLock?.();if(dirty)notify("未保存の変更があります")}
document.addEventListener("pointerlockchange",()=>{if(document.pointerLockElement!==canvas&&playing){playing=false;paused=true;pausePanel.classList.remove("hidden")}});
document.addEventListener("mousemove",e=>{if(document.pointerLockElement!==canvas||!playing)return;player.yaw-=e.movementX*.0022;player.pitch-=e.movementY*.002;player.pitch=Math.max(-1.45,Math.min(1.45,player.pitch))});
document.addEventListener("keydown",e=>{keys.add(e.code);if(["Space","ArrowUp","ArrowDown"].includes(e.code))e.preventDefault();if(e.code.startsWith("Digit")){const n=Number(e.code.slice(5));if(n>=1&&n<=6)selectBlock(n-1)}if(e.code==="Escape"&&playing)pauseGame();if(e.code==="Space"&&player.onGround&&playing)player.vy=7.2});
document.addEventListener("keyup",e=>keys.delete(e.code));
canvas.addEventListener("contextmenu",e=>e.preventDefault());canvas.addEventListener("mousedown",e=>{if(!playing){if(overlay.classList.contains("hidden")&&pausePanel.classList.contains("hidden"))lock();return}if(document.pointerLockElement!==canvas){lock();return}if(e.button===0)breakBlock();if(e.button===2)placeBlock()});
document.querySelector("#resume-button").addEventListener("click",()=>{hint.textContent="探索中"});
function groundHeight(x,z){return heightAt(Math.round(x),Math.round(z))}
const clock=new THREE.Clock();let frame=0;
function update(dt){const forward=(keys.has("KeyW")?1:0)-(keys.has("KeyS")?1:0),side=(keys.has("KeyD")?1:0)-(keys.has("KeyA")?1:0),speed=keys.has("ShiftLeft")?8.2:5.2;const sin=Math.sin(player.yaw),cos=Math.cos(player.yaw);const tx=(-sin*forward+cos*side)*speed,tz=(-cos*forward-sin*side)*speed;player.vx=THREE.MathUtils.damp(player.vx,tx,12,dt);player.vz=THREE.MathUtils.damp(player.vz,tz,12,dt);player.x+=player.vx*dt;player.z+=player.vz*dt;player.x=THREE.MathUtils.clamp(player.x,-15,15);player.z=THREE.MathUtils.clamp(player.z,-15,15);player.vy-=19*dt;player.y+=player.vy*dt;const floor=groundHeight(player.x,player.z)+1.82;if(player.y<floor){player.y=floor;player.vy=0;player.onGround=true}else player.onGround=false;camera.position.set(player.x,player.y,player.z);camera.rotation.set(player.pitch,player.yaw,0,"YXZ");worldTime=(worldTime+dt*.0022)%1;const daylight=Math.max(.16,Math.sin(worldTime*Math.PI*2)*.5+.5);sun.intensity=.35+daylight*2.0;sun.position.set(-28+Math.cos(worldTime*Math.PI*2)*18,15+daylight*35,18);scene.background.setHSL(.54,.24,.18+daylight*.34);scene.fog.color.copy(scene.background);scene.fog.near=daylight<.25?18:35;scene.fog.far=daylight<.25?62:105;clockEl.textContent=String(Math.floor(worldTime*24)).padStart(2,"0")+":"+String(Math.floor((worldTime*24%1)*60)).padStart(2,"0");positionEl.textContent=Math.round(player.x)+" / "+Math.round(player.z);if(frame++%20===0)updateBiome()}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);if(playing&&document.pointerLockElement===canvas)update(dt);renderer.render(scene,camera)}
window.addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))});
generate();buildHotbar();if(!loadWorld())generate();animate();setTimeout(()=>loading.classList.add("done"),550);
window.addEventListener("beforeunload",()=>{if(dirty)saveWorld()});
