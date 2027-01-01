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
function makeTexture(base,detail,mode="noise"){
  const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");g.fillStyle=base;g.fillRect(0,0,64,64);
  let seed=base.charCodeAt(1)||17;const rnd=()=>{seed=(seed*9301+49297)%233280;return seed/233280};
  if(mode==="brick"){for(let y=0;y<64;y+=16){g.fillStyle="#33251f";g.fillRect(0,y,64,2);const shift=(y/16)%2?0:16;for(let x=-16+shift;x<64;x+=32){g.fillRect(x,y,2,16);g.fillStyle=detail;g.globalAlpha=.28;g.fillRect(x+3,y+4,24,2);g.globalAlpha=1}}}
  else if(mode==="wood"){for(let i=0;i<12;i++){g.strokeStyle=detail;g.globalAlpha=.25+rnd()*.35;g.lineWidth=1+rnd()*2;g.beginPath();const x=rnd()*64;g.moveTo(x,0);g.bezierCurveTo(x-5,20,x+5,42,x,64);g.stroke()}g.globalAlpha=1}
  else if(mode==="plank"){for(let y=0;y<64;y+=16){g.fillStyle=detail;g.globalAlpha=.65;g.fillRect(0,y,64,1);g.globalAlpha=1;g.fillStyle="#392719";g.fillRect(8+(y%32),y+7,2,2);g.fillRect(42-(y%16),y+7,2,2)}}
  else if(mode==="leaves"){for(let i=0;i<85;i++){g.fillStyle=i%3?detail:"#a0b96b";g.globalAlpha=.25+rnd()*.55;g.beginPath();g.arc(rnd()*64,rnd()*64,1+rnd()*3,0,Math.PI*2);g.fill()}g.globalAlpha=1}
  else {for(let i=0;i<210;i++){g.fillStyle=rnd()>.5?detail:"#ffffff";g.globalAlpha=.08+rnd()*.18;g.fillRect(rnd()*64,rnd()*64,1+rnd()*2,1+rnd()*2)}g.globalAlpha=1}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestMipmapLinearFilter;t.generateMipmaps=true;return t;
}
const material=(base,detail,mode,extra={})=>new THREE.MeshStandardMaterial({map:makeTexture(base,detail,mode),roughness:mode==="glass"?.18:.94,...extra});
const grassTop=material("#547f3d","#a3bd65"),grassSide=material("#76543a","#b1a16b");
const woodSide=material("#795239","#d2a16a","wood"),woodEnd=material("#b58a5c","#68452c");
const mats={
grass:[grassSide,grassSide,grassTop,material("#76543a","#a88a60"),grassSide,grassSide],
dirt:material("#76543a","#c09a6a"),stone:material("#777e7b","#d1d4ca"),sand:material("#c8b27e","#f0dda9"),
wood:[woodSide,woodSide,woodEnd,woodEnd,woodSide,woodSide],planks:material("#9b7048","#e0b77c","plank"),
leaves:material("#386b43","#a4c36c","leaves",{roughness:1}),brick:material("#a45143","#e5a18a","brick"),
glass:new THREE.MeshStandardMaterial({color:0x8cc9d0,roughness:.16,metalness:.05,transparent:true,opacity:.58}),
water:new THREE.MeshStandardMaterial({color:0x4b9eaa,roughness:.22,metalness:.08,transparent:true,opacity:.78})
};
const textureLoader=new THREE.TextureLoader();
const textureRoot="https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/";
function loadRealMap(target,asset,slot="map",repeat=1){
  const url=textureRoot+asset+"/"+asset+"_"+(slot==="normalMap"?"nor_gl":"diff")+"_1k.jpg";
  textureLoader.load(url,tex=>{
    tex.colorSpace=slot==="map"?THREE.SRGBColorSpace:THREE.NoColorSpace;
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(repeat,repeat);
    tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;
    target[slot]=tex;target.needsUpdate=true;
  },undefined,()=>console.warn("Texture unavailable:",url));
}
function applyRealTexture(mat,asset,normal=false,repeat=1){
  const targets=Array.isArray(mat)?mat:[mat];
  for(const target of targets){loadRealMap(target,asset,"map",repeat);if(normal)loadRealMap(target,asset,"normalMap",repeat)}
}
// CC0 photographic PBR assets from Poly Haven. Procedural maps remain as offline fallbacks.
applyRealTexture(mats.grass[2],"aerial_grass_rock",true,1);
applyRealTexture([mats.grass[0],mats.grass[1],mats.grass[4],mats.grass[5]],"brown_mud",false,1);
applyRealTexture(mats.grass[3],"brown_mud",false,1);
applyRealTexture(mats.dirt,"brown_mud",true,1);
applyRealTexture(mats.stone,"aerial_rocks_02",true,1);
applyRealTexture(mats.sand,"aerial_sand",false,1);
applyRealTexture([mats.wood[0],mats.wood[1],mats.wood[4],mats.wood[5]],"bark_brown_01",false,1);
applyRealTexture([mats.wood[2],mats.wood[3]],"wood_floor_deck",false,1);
applyRealTexture(mats.planks,"wood_floor_deck",false,1);
applyRealTexture(mats.leaves,"forest_leaves_02",false,1);
applyRealTexture(mats.brick,"brick_wall_001",false,1);

const blockTypes=[
{id:"grass",name:"草ブロック",color:"#547f3d",symbol:"G"},
{id:"dirt",name:"土",color:"#76543a",symbol:"D"},
{id:"stone",name:"岩石",color:"#777e7b",symbol:"S"},
{id:"sand",name:"砂",color:"#c8b27e",symbol:"A"},
{id:"wood",name:"原木",color:"#795239",symbol:"W"},
{id:"planks",name:"木材",color:"#9b7048",symbol:"P"},
{id:"leaves",name:"葉ブロック",color:"#386b43",symbol:"L"},
{id:"brick",name:"レンガ",color:"#a45143",symbol:"B"},
{id:"glass",name:"ガラス",color:"#8cc9d0",symbol:"V"}
];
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
function buildHotbar(){const bar=document.querySelector("#hotbar");bar.innerHTML="";blockTypes.forEach((b,i)=>{const el=document.createElement("button");el.className="slot"+(i===selected?" selected":"");el.title=`${i+1}: ${b.name}`;el.innerHTML=`<span class="slot-number">${i+1}</span><span class="swatch ${b.id}" style="--swatch:${b.color}">${b.symbol}</span><span class="slot-name">${b.name}</span>`;el.addEventListener("click",()=>selectBlock(i));bar.append(el)})}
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
document.addEventListener("keydown",e=>{keys.add(e.code);if(["Space","ArrowUp","ArrowDown"].includes(e.code))e.preventDefault();if(e.code.startsWith("Digit")){const n=Number(e.code.slice(5));if(n>=1&&n<=9)selectBlock(n-1)}if(e.code==="Escape"&&playing)pauseGame();if(e.code==="Space"&&player.onGround&&playing)player.vy=7.2});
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
