import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const canvas=document.querySelector("#world"),root=document.querySelector("#game-root");
console.log("[OPEN FRONTIER] game.js loaded");
const QUALITY_LOW=(navigator.deviceMemory!==undefined&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency!==undefined&&navigator.hardwareConcurrency<=4);
console.log("[OPEN FRONTIER] quality profile:",QUALITY_LOW?"LOW (flat colors, no textures)":"TEXTURED");
const overlay=document.querySelector("#overlay"),pausePanel=document.querySelector("#pause-panel"),loading=document.querySelector("#loading");
const hint=document.querySelector("#hint"),toastEl=document.querySelector("#toast");
const clockEl=document.querySelector("#clock"),positionEl=document.querySelector("#position"),biomeEl=document.querySelector("#biome"),statusEl=document.querySelector("#world-status");
const scene=new THREE.Scene();scene.background=new THREE.Color(0x91b9c0);scene.fog=new THREE.Fog(0x91b9c0,35,105);
const camera=new THREE.PerspectiveCamera(74,innerWidth/innerHeight,.08,180);camera.rotation.order="YXZ";
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio,.75));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=false;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
scene.add(new THREE.HemisphereLight(0xcce7ee,0x4c5944,1.45));
const sun=new THREE.DirectionalLight(0xffe6bb,2.15);sun.position.set(-28,42,18);sun.castShadow=false;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-35;sun.shadow.camera.right=35;sun.shadow.camera.top=35;sun.shadow.camera.bottom=-35;sun.shadow.bias=-.00025;scene.add(sun);scene.add(sun.target);

const skyUniforms={sunDirection:{value:new THREE.Vector3(0,1,0)},daylight:{value:1},weather:{value:0}};
const skyDome=new THREE.Mesh(new THREE.SphereGeometry(160,20,12),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,uniforms:skyUniforms,
  vertexShader:`varying vec3 vDirection;void main(){vDirection=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec3 vDirection;uniform vec3 sunDirection;uniform float daylight;uniform float weather;
  void main(){vec3 d=normalize(vDirection);float h=max(d.y,0.0);float sunH=dot(normalize(sunDirection),vec3(0.0,1.0,0.0));
  vec3 night= mix(vec3(0.008,0.014,0.035),vec3(0.025,0.045,0.09),pow(h,.45));
  vec3 day= mix(vec3(0.72,0.78,0.82),vec3(0.12,0.43,0.78),pow(h,.55));
  float sunset=pow(1.0-abs(sunH),5.0)*smoothstep(-.18,.22,sunH);
  vec3 dusk=mix(vec3(0.95,0.24,0.09),vec3(0.98,0.58,0.30),pow(h,.35));
  vec3 col=mix(night,day,daylight);col=mix(col,dusk,sunset*daylight*.9);
  col=mix(col,vec3(0.38,0.43,0.48),weather*.72);
  float glow=pow(max(dot(d,normalize(sunDirection)),0.0),180.0);
  col+=vec3(1.0,.68,.34)*glow*daylight*(1.0-weather*.7);
  gl_FragColor=vec4(col,1.0);}`
}));
scene.add(skyDome);
const skyObjects=new THREE.Group();scene.add(skyObjects);
const celestialLoader=new THREE.TextureLoader();celestialLoader.setCrossOrigin("anonymous");
const sunDisc=new THREE.Mesh(new THREE.SphereGeometry(1.75,24,16),new THREE.MeshBasicMaterial({color:0xffedc2}));
const moonDisc=new THREE.Mesh(new THREE.SphereGeometry(1.25,24,16),new THREE.MeshBasicMaterial({color:0xdde6f4}));
skyObjects.add(sunDisc,moonDisc);
const cloudShell=new THREE.Mesh(new THREE.SphereGeometry(150,24,14),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.68,depthWrite:false,side:THREE.BackSide}));
cloudShell.renderOrder=2;cloudShell.visible=false;scene.add(cloudShell);
const starPositions=[];for(let i=0;i<240;i++){const y=Math.random()*2-1,a=Math.random()*Math.PI*2,r=Math.sqrt(1-y*y);starPositions.push(Math.cos(a)*r*145,y*145,Math.sin(a)*r*145)}
const starGeo=new THREE.BufferGeometry();starGeo.setAttribute("position",new THREE.Float32BufferAttribute(starPositions,3));
const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xe4edff,size:.48,transparent:true,opacity:.0,depthWrite:false}));scene.add(stars);
function makeSunFallback(){const cv=document.createElement("canvas");cv.width=256;cv.height=128;const g=cv.getContext("2d");const grad=g.createLinearGradient(0,0,0,128);grad.addColorStop(0,"#ffb52e");grad.addColorStop(.5,"#fff2a1");grad.addColorStop(1,"#e74b16");g.fillStyle=grad;g.fillRect(0,0,256,128);for(let i=0;i<1800;i++){g.fillStyle=i%2?"rgba(255,245,160,.13)":"rgba(190,42,0,.10)";g.fillRect(Math.random()*256,Math.random()*128,1+Math.random()*5,1)}return new THREE.CanvasTexture(cv)}
function makeCloudFallback(){const cv=document.createElement("canvas");cv.width=512;cv.height=256;const g=cv.getContext("2d");g.fillStyle="#777";g.fillRect(0,0,512,256);for(let i=0;i<1700;i++){const x=Math.random()*512,y=Math.random()*256,r=5+Math.random()*25;const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,"rgba(255,255,255,.7)");q.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}return new THREE.CanvasTexture(cv)}
if(!QUALITY_LOW){
 const sunFallback=makeSunFallback(),cloudFallback=makeCloudFallback();
 sunDisc.material.map=sunFallback;sunDisc.material.needsUpdate=true;
 cloudShell.material.alphaMap=cloudFallback;cloudFallback.colorSpace=THREE.NoColorSpace;cloudFallback.wrapS=THREE.RepeatWrapping;cloudFallback.wrapT=THREE.ClampToEdgeWrapping;cloudFallback.needsUpdate=true;
 // Procedural sun material avoids Wikimedia redirect CORS failures.
 celestialLoader.load("https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/lroc_color_2k.jpg",t=>{t.colorSpace=THREE.SRGBColorSpace;moonDisc.material.map=t;moonDisc.material.needsUpdate=true},undefined,()=>{});
 celestialLoader.load("https://clouds.matteason.co.uk/images/2048x1024/clouds.jpg",t=>{t.colorSpace=THREE.NoColorSpace;t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;cloudShell.material.alphaMap=t;cloudShell.material.needsUpdate=true},undefined,()=>{});
}
const weatherTypes=[{name:"CLEAR SKY",cloud:.12,rain:0,fog:0,cover:0},{name:"CLOUDY",cloud:.76,rain:0,fog:.08,cover:.55},{name:"RAIN",cloud:1,rain:1,fog:.18,cover:.82},{name:"MIST",cloud:.62,rain:0,fog:.72,cover:.35}];
let weatherIndex=0,weatherTimer=105,weatherBlend=0;
const rainCount=260,rainPositions=new Float32Array(rainCount*3),rainGeo=new THREE.BufferGeometry();
for(let i=0;i<rainCount;i++){rainPositions[i*3]=(Math.random()-.5)*34;rainPositions[i*3+1]=Math.random()*20;rainPositions[i*3+2]=(Math.random()-.5)*34}
rainGeo.setAttribute("position",new THREE.BufferAttribute(rainPositions,3));
const rain=new THREE.Points(rainGeo,new THREE.PointsMaterial({color:0xb8d5e8,size:.075,transparent:true,opacity:0,depthWrite:false}));scene.add(rain);

const world=new THREE.Group();scene.add(world);
function makeTexture(base,detail,mode="noise"){
  if(QUALITY_LOW)return null;
  const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");g.fillStyle=base;g.fillRect(0,0,64,64);
  let seed=base.charCodeAt(1)||17;const rnd=()=>{seed=(seed*9301+49297)%233280;return seed/233280};
  if(mode==="brick"){for(let y=0;y<64;y+=16){g.fillStyle="#33251f";g.fillRect(0,y,64,2);const shift=(y/16)%2?0:16;for(let x=-16+shift;x<64;x+=32){g.fillRect(x,y,2,16);g.fillStyle=detail;g.globalAlpha=.28;g.fillRect(x+3,y+4,24,2);g.globalAlpha=1}}}
  else if(mode==="wood"){for(let i=0;i<12;i++){g.strokeStyle=detail;g.globalAlpha=.25+rnd()*.35;g.lineWidth=1+rnd()*2;g.beginPath();const x=rnd()*64;g.moveTo(x,0);g.bezierCurveTo(x-5,20,x+5,42,x,64);g.stroke()}g.globalAlpha=1}
  else if(mode==="plank"){for(let y=0;y<64;y+=16){g.fillStyle=detail;g.globalAlpha=.65;g.fillRect(0,y,64,1);g.globalAlpha=1;g.fillStyle="#392719";g.fillRect(8+(y%32),y+7,2,2);g.fillRect(42-(y%16),y+7,2,2)}}
  else if(mode==="leaves"){for(let i=0;i<85;i++){g.fillStyle=i%3?detail:"#a0b96b";g.globalAlpha=.25+rnd()*.55;g.beginPath();g.arc(rnd()*64,rnd()*64,1+rnd()*3,0,Math.PI*2);g.fill()}g.globalAlpha=1}
  else {for(let i=0;i<210;i++){g.fillStyle=rnd()>.5?detail:"#ffffff";g.globalAlpha=.08+rnd()*.18;g.fillRect(rnd()*64,rnd()*64,1+rnd()*2,1+rnd()*2)}g.globalAlpha=1}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestMipmapLinearFilter;t.generateMipmaps=true;return t;
}
const material=(base,detail,mode,extra={})=>new THREE.MeshStandardMaterial({color:QUALITY_LOW?base:0xffffff,...(QUALITY_LOW?{}:{map:makeTexture(base,detail,mode)}),roughness:mode==="glass"?.18:.94,...extra});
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
  if(QUALITY_LOW)return;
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
// Keep procedural leaf texture: remote asset URL is unavailable.
// Keep procedural brick texture: remote asset URL is unavailable.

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
const cubeGeo=new THREE.BoxGeometry(1,1,1),blocks=new Map(),chunkMeshes=new Map(),decorations=[];
const CHUNK_SIZE=8,chunkKey=(x,z)=>`${Math.floor(x/CHUNK_SIZE)},${Math.floor(z/CHUNK_SIZE)}`;
const chunkCoord=(x,z)=>[Math.floor(x/CHUNK_SIZE),Math.floor(z/CHUNK_SIZE)];
const tempBlockMatrix=new THREE.Object3D();
function rebuildChunk(cx,cz){
 const key=`${cx},${cz}`,old=chunkMeshes.get(key);if(old){for(const mesh of old)world.remove(mesh);chunkMeshes.delete(key)}
 const grouped=new Map(),faceDefs=[
  {dx:1,dy:0,dz:0,group:0},{dx:-1,dy:0,dz:0,group:1},
  {dx:0,dy:1,dz:0,group:2},{dx:0,dy:-1,dz:0,group:3},
  {dx:0,dy:0,dz:1,group:4},{dx:0,dy:0,dz:-1,group:5}
 ];
 const minX=cx*CHUNK_SIZE,minZ=cz*CHUNK_SIZE;
 for(const [pos,id] of blocks){
  const [x,y,z]=pos.split(",").map(Number);
  if(Math.floor(x/CHUNK_SIZE)!==cx||Math.floor(z/CHUNK_SIZE)!==cz)continue;
   let data=grouped.get(id);if(!data)grouped.set(id,data={positions:[],normals:[],uvs:[],indices:[],groups:[]});
   for(const face of faceDefs){
    if(blocks.has(keyOf(x+face.dx,y+face.dy,z+face.dz)))continue;
    const sourceGroup=cubeGeo.groups[face.group],sourceIndex=cubeGeo.index;
    const remap=new Map(),base=data.positions.length/3,indices=[];
    for(let j=sourceGroup.start;j<sourceGroup.start+sourceGroup.count;j++){
     const sourceVertex=sourceIndex.getX(j);let local=remap.get(sourceVertex);
     if(local===undefined){
      local=remap.size;remap.set(sourceVertex,local);
      const p=cubeGeo.attributes.position,n=cubeGeo.attributes.normal,uv=cubeGeo.attributes.uv;
      data.positions.push(p.getX(sourceVertex)+x,p.getY(sourceVertex)+y,p.getZ(sourceVertex)+z);
      data.normals.push(n.getX(sourceVertex),n.getY(sourceVertex),n.getZ(sourceVertex));
      data.uvs.push(uv.getX(sourceVertex),uv.getY(sourceVertex));
     }
     indices.push(base+local);
    }
    const groupStart=data.indices.length;data.indices.push(...indices);
    data.groups.push({start:groupStart,count:indices.length,materialIndex:face.group});
   }
  }
 const meshes=[];
 for(const [id,data] of grouped){
  if(!data.indices.length)continue;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(data.positions,3));
  geometry.setAttribute("normal",new THREE.Float32BufferAttribute(data.normals,3));
  geometry.setAttribute("uv",new THREE.Float32BufferAttribute(data.uvs,2));
  geometry.setIndex(data.indices);for(const group of data.groups)geometry.addGroup(group.start,group.count,group.materialIndex);
  geometry.computeBoundingSphere();
  const material=matFor(id),materialSet=Array.isArray(material)?material:Array(6).fill(material);
  const mesh=new THREE.Mesh(geometry,materialSet);mesh.userData.chunkGeometry=true;world.add(mesh);meshes.push(mesh);
 }
 if(meshes.length)chunkMeshes.set(key,meshes);
}
function rebuildAllChunks(){for(const meshes of chunkMeshes.values())for(const mesh of meshes)world.remove(mesh);chunkMeshes.clear();const keys=new Set();for(const pos of blocks.keys()){const [x,,z]=pos.split(",").map(Number);keys.add(chunkKey(x,z))}for(const key of keys){const [cx,cz]=key.split(",").map(Number);rebuildChunk(cx,cz)}}
function clearChunks(){for(const meshes of chunkMeshes.values())for(const mesh of meshes)world.remove(mesh);chunkMeshes.clear()}
let selected=0,playing=false,paused=true,worldSeed=Date.now()>>>0,worldTime=.28,toastTimer=0;
const player={x:0,y:2.2,z:5,vx:0,vy:0,vz:0,yaw:0,pitch:0,onGround:false};
const keys=new Set(),raycaster=new THREE.Raycaster();let mouseLookActive=false;raycaster.far=7;
const matFor=id=>mats[id]||mats.grass;
const keyOf=(x,y,z)=>`${x},${y},${z}`;
function randomAt(x,z){let n=Math.sin(x*127.1+z*311.7+worldSeed*.00013)*43758.5453;return n-Math.floor(n)}
function heightAt(x,z){const hills=Math.sin(x*.105+worldSeed*.001)*1.25+Math.cos(z*.13)*.9+Math.sin((x+z)*.055)*1.2;return Math.max(1,Math.floor(2.2+hills))}
function addBlock(x,y,z,id,save=true){x=Math.round(x);y=Math.round(y);z=Math.round(z);const k=keyOf(x,y,z);if(blocks.has(k))return false;blocks.set(k,id);if(save){dirty=true;const [cx,cz]=chunkCoord(x,z);rebuildChunk(cx,cz)}return true}
function removeBlock(x,y,z){const k=keyOf(x,y,z);if(!blocks.has(k))return false;blocks.delete(k);dirty=true;const [cx,cz]=chunkCoord(x,z);rebuildChunk(cx,cz);return true}
function syncPlayerCamera(){camera.position.set(player.x,player.y,player.z);camera.rotation.set(player.pitch,player.yaw,0,"YXZ");}
function placePlayerSafely(preferredX=0,preferredZ=5){
 const candidates=[];for(let radius=0;radius<=10;radius++)for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++){if(Math.max(Math.abs(dx),Math.abs(dz))!==radius)continue;candidates.push([Math.round(preferredX)+dx,Math.round(preferredZ)+dz])}
 for(const [x,z] of candidates){let top=null;for(const [key] of blocks){const [bx,by,bz]=key.split(",").map(Number);if(bx===x&&bz===z&&(top===null||by>top))top=by}if(top===null)continue;const eyeY=top+2.301;const box=playerBox(x,eyeY,z);if(!overlapsWorld(box)){player.x=x;player.z=z;player.y=eyeY;player.vx=player.vy=player.vz=0;player.onGround=true;syncPlayerCamera();return true}}
 player.x=0;player.z=0;player.y=12;player.vx=player.vy=player.vz=0;player.onGround=false;syncPlayerCamera();return false;
}
function makeTree(x,z){const y=heightAt(x,z);for(let i=1;i<=3;i++)addBlock(x,y+i,z,"wood",false);for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=3;dy<=5;dy++){if(Math.abs(dx)+Math.abs(dz)+(dy===5?1:0)<=4&&randomAt(x+dx*3+dy,z+dz)>.12)addBlock(x+dx,y+dy,z+dz,randomAt(x+dx,z+dz)>.5?"leaves":"leaves",false)}}
function makeRock(x,z){const y=heightAt(x,z);const geo=new THREE.DodecahedronGeometry(.65+randomAt(x,z)*.45,0),mesh=new THREE.Mesh(geo,mats.stone);mesh.position.set(x,y+.15,z);mesh.scale.y=.72;mesh.castShadow=false;mesh.receiveShadow=false;world.add(mesh);decorations.push(mesh)}
function generate(seed=worldSeed){worldSeed=seed;clearChunks();blocks.clear();for(const d of decorations)world.remove(d);decorations.length=0;
for(let x=-15;x<=15;x++)for(let z=-15;z<=15;z++){const h=heightAt(x,z),edge=Math.hypot(x,z);for(let y=0;y<h;y++){let id=y===h-1?(edge>20?"sand":(randomAt(x,z)>.91?"grass2":"grass")):(y<h-3?"stone":"dirt");addBlock(x,y,z,id,false)}}
for(let x=-13;x<=13;x++)for(let z=-13;z<=13;z++){const r=randomAt(x*2.2,z*1.8);if(Math.hypot(x,z)>4&&r>.986)makeTree(x,z);else if(r>.977&&Math.hypot(x,z)>5)makeRock(x,z)}
const lakeX=13,lakeZ=-12,lakeLevel=Math.max(1.15,heightAt(lakeX,lakeZ)-.42);const waterGeo=new THREE.PlaneGeometry(10,7);const lake=new THREE.Mesh(waterGeo,mats.water);lake.rotation.x=-Math.PI/2;lake.position.set(lakeX,lakeLevel,lakeZ);world.add(lake);decorations.push(lake);
rebuildAllChunks();player.x=0;player.z=5;placePlayerSafely(0,5);player.vx=player.vy=player.vz=0;player.onGround=true;dirty=true;statusEl.textContent="WORLD READY";updateBiome()}
function updateBiome(){const d=Math.hypot(player.x,player.z);biomeEl.textContent=d>20?"HIGHLANDS":d>13?"DRYLAND":"MEADOW"}
let dirty=false;function saveWorld(){const data={seed:worldSeed,time:worldTime,blocks:[...blocks].map(([k,id])=>[k,id]),player:{x:player.x,y:player.y,z:player.z}};try{localStorage.setItem("open-frontier-save",JSON.stringify(data));dirty=false;notify("世界を保存しました")}catch(e){notify("保存に失敗しました")}}
function loadWorld(){try{const data=JSON.parse(localStorage.getItem("open-frontier-save")||"null");if(!data||!Array.isArray(data.blocks))return false;generate(data.seed);clearChunks();blocks.clear();for(const [k,id] of data.blocks){const [x,y,z]=k.split(",").map(Number);blocks.set(k,id)}rebuildAllChunks();worldTime=data.time??.28;if(data.player){Object.assign(player,data.player);if(overlapsWorld(playerBox()))placePlayerSafely(player.x,player.z);else syncPlayerCamera()}else placePlayerSafely(0,5);dirty=false;notify("保存した世界を読み込みました");return true}catch(e){return false}}
function notify(message){toastEl.textContent=message;toastEl.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove("show"),1800)}
function buildHotbar(){const bar=document.querySelector("#hotbar");bar.innerHTML="";blockTypes.forEach((b,i)=>{const el=document.createElement("button");el.className="slot"+(i===selected?" selected":"");el.title=`${i+1}: ${b.name}`;el.innerHTML=`<span class="slot-number">${i+1}</span><span class="swatch ${b.id}" style="--swatch:${b.color}">${b.symbol}</span><span class="slot-name">${b.name}</span>`;el.addEventListener("click",()=>selectBlock(i));bar.append(el)})}
function selectBlock(i){selected=(i+blockTypes.length)%blockTypes.length;buildHotbar();notify("選択: "+blockTypes[selected].name)}
function targetBlock(){raycaster.setFromCamera(new THREE.Vector2(0,0),camera);const meshes=[];for(const chunk of chunkMeshes.values())meshes.push(...chunk);const hit=raycaster.intersectObjects(meshes,false)[0];if(!hit||hit.instanceId===undefined)return null;const p=hit.object.userData.blockCoords[hit.instanceId];if(!p)return null;hit.object.userData.hitBlock=p;return hit}
function breakBlock(){const hit=targetBlock();if(!hit)return;const p=hit.object.userData.hitBlock;if(p.y===0){notify("地盤の最下層は壊せません");return}removeBlock(p.x,p.y,p.z)}
const PLAYER_HALF=.30,PLAYER_HEIGHT=1.8,EPS=.0001;
function playerBox(x=player.x,y=player.y,z=player.z){return {minX:x-PLAYER_HALF,maxX:x+PLAYER_HALF,minY:y-PLAYER_HEIGHT,maxY:y,minZ:z-PLAYER_HALF,maxZ:z+PLAYER_HALF}}
function boxHitsBlock(box,bx,by,bz){return box.maxX>bx-.5+EPS&&box.minX<bx+.5-EPS&&box.maxY>by-.5+EPS&&box.minY<by+.5-EPS&&box.maxZ>bz-.5+EPS&&box.minZ<bz+.5-EPS}
function overlapsWorld(box){const x0=Math.floor(box.minX-.5),x1=Math.ceil(box.maxX+.5),y0=Math.floor(box.minY-.5),y1=Math.ceil(box.maxY+.5),z0=Math.floor(box.minZ-.5),z1=Math.ceil(box.maxZ+.5);for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)if(blocks.has(keyOf(x,y,z))&&boxHitsBlock(box,x,y,z))return true;return false}
function placeBlock(){const hit=targetBlock();if(!hit)return;const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);const p=hit.object.userData.hitBlock,x=p.x+Math.round(normal.x),y=p.y+Math.round(normal.y),z=p.z+Math.round(normal.z);if(blocks.has(keyOf(x,y,z))){notify("そこには既にブロックがあります");return}if(overlapsWorld(playerBox(player.x,player.y,player.z))&&boxHitsBlock(playerBox(),x,y,z)){notify("プレイヤーと重なるため設置できません");return}if(boxHitsBlock(playerBox(),x,y,z)){notify("自分と重なる場所には置けません");return}addBlock(x,y,z,blockTypes[selected].id)}

let lastPointerX=null,lastPointerY=null,pointerLockPending=false;
function resetPointerBaseline(){lastPointerX=null;lastPointerY=null}
function lock(){
 if(!playing||document.pointerLockElement===canvas||pointerLockPending)return;
 resetPointerBaseline();
 if(typeof canvas.requestPointerLock!=="function"){
  mouseLookActive=true;
  hint.textContent="マウス視点操作（簡易モード） / WASDで移動";
  return;
 }
 pointerLockPending=true;
 try{
  const result=canvas.requestPointerLock();
  if(result&&typeof result.then==="function")result.catch(error=>{
   pointerLockPending=false;mouseLookActive=true;resetPointerBaseline();
   console.warn("[OPEN FRONTIER] Pointer Lock request rejected:",error);
   hint.textContent="マウス視点操作（簡易モード） / WASDで移動";
  });
 }catch(error){
  pointerLockPending=false;mouseLookActive=true;resetPointerBaseline();
  console.warn("[OPEN FRONTIER] Pointer Lock request failed:",error);
  hint.textContent="マウス視点操作（簡易モード） / WASDで移動";
 }
}
document.querySelector("#start-button").addEventListener("click",()=>{overlay.classList.add("hidden");playing=true;paused=false;lock();hint.textContent="WASDで移動 / 左クリックで破壊 / 右クリックで設置";if("Notification" in window&&Notification.permission==="default")Notification.requestPermission()});
document.querySelector("#resume-button").addEventListener("click",()=>{pausePanel.classList.add("hidden");playing=true;paused=false;lock()});
document.querySelector("#menu-button").addEventListener("click",()=>pauseGame());
document.querySelector("#back-button").addEventListener("click",()=>{pausePanel.classList.add("hidden");overlay.classList.remove("hidden");playing=false;paused=true;document.exitPointerLock?.()});
document.querySelector("#new-world-button").addEventListener("click",()=>{generate((Math.random()*0xffffffff)>>>0);pausePanel.classList.add("hidden");playing=true;paused=false;lock();notify("新しいフロンティアが誕生しました")});
document.querySelector("#save-button").addEventListener("click",saveWorld);
function pauseGame(){if(!playing)return;playing=false;paused=true;pausePanel.classList.remove("hidden");document.exitPointerLock?.();if(dirty)notify("未保存の変更があります")}
document.addEventListener("pointerlockchange",()=>{
 pointerLockPending=false;resetPointerBaseline();
 if(document.pointerLockElement===canvas){
  mouseLookActive=true;
  hint.textContent="視点操作中 / WASDで移動";
 }else if(playing&&!paused){
  mouseLookActive=true;
  hint.textContent="マウス視点操作（簡易モード） / WASDで移動";
 }else mouseLookActive=false;
});
document.addEventListener("pointerlockerror",()=>{
 pointerLockPending=false;mouseLookActive=playing&&!paused;resetPointerBaseline();
 console.warn("[OPEN FRONTIER] Browser rejected Pointer Lock.");
 if(mouseLookActive)hint.textContent="マウス視点操作（簡易モード） / WASDで移動";
});
document.addEventListener("mousemove",e=>{
 if(!playing||paused)return;
 if(document.pointerLockElement===canvas){
  player.yaw-=e.movementX*.0022;player.pitch-=e.movementY*.002;
 }else if(mouseLookActive){
  if(lastPointerX!==null&&lastPointerY!==null){
   player.yaw-=(e.clientX-lastPointerX)*.004;
   player.pitch-=(e.clientY-lastPointerY)*.004;
  }
  lastPointerX=e.clientX;lastPointerY=e.clientY;
 }
 player.pitch=Math.max(-1.45,Math.min(1.45,player.pitch));
});
canvas.addEventListener("mouseleave",resetPointerBaseline);
canvas.addEventListener("mouseenter",resetPointerBaseline);
const keyAliases={w:"KeyW",a:"KeyA",s:"KeyS",d:"KeyD",arrowup:"KeyW",arrowdown:"KeyS",arrowleft:"KeyA",arrowright:"KeyD"," ":"Space",shift:"ShiftLeft"};
function eventKeyCodes(e){const codes=[];if(e.code)codes.push(e.code);const alias=keyAliases[String(e.key||"").toLowerCase()];if(alias)codes.push(alias);return [...new Set(codes)];}
window.addEventListener("keydown",e=>{const codes=eventKeyCodes(e);if(codes.some(code=>["KeyW","KeyA","KeyS","KeyD","Space","ShiftLeft","ShiftRight","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(code)))e.preventDefault();for(const code of codes)keys.add(code);if(playing&&!paused&&codes.some(code=>["KeyW","KeyA","KeyS","KeyD","Space","ShiftLeft","ShiftRight"].includes(code)))console.log("[OPEN FRONTIER] keydown",codes,"ground:",player.onGround,"velocityY:",player.vy);if(e.code&&e.code.startsWith("Digit")){const n=Number(e.code.slice(5));if(n>=1&&n<=9)selectBlock(n-1)}if(codes.includes("Escape")&&playing)pauseGame();if(codes.includes("Space")&&player.onGround&&playing){player.vy=7.2;player.onGround=false;console.log("[OPEN FRONTIER] jump triggered")}},true);
window.addEventListener("keyup",e=>{for(const code of eventKeyCodes(e))keys.delete(code);if(e.code)keys.delete(e.code)},true);
window.addEventListener("blur",()=>keys.clear());
document.addEventListener("visibilitychange",()=>{if(document.hidden)keys.clear()});
canvas.addEventListener("contextmenu",e=>e.preventDefault());
canvas.addEventListener("mousedown",e=>{
 if(!playing||paused)return;
 if(document.pointerLockElement!==canvas){lock();return}
 if(e.button===0)breakBlock();
 if(e.button===2)placeBlock();
});
function moveAxis(axis,amount){
 if(Math.abs(amount)<1e-8)return;
 const steps=Math.max(1,Math.ceil(Math.abs(amount)/.18)),step=amount/steps;
 for(let i=0;i<steps;i++){const nx=player.x+(axis==="x"?step:0),ny=player.y+(axis==="y"?step:0),nz=player.z+(axis==="z"?step:0);if(!overlapsWorld(playerBox(nx,ny,nz))){player[axis]=axis==="x"?nx:axis==="y"?ny:nz;continue}
  if(axis==="y"){if(step<0)player.onGround=true;player.vy=0}
  else if(axis==="x")player.vx=0;else player.vz=0;break;
 }
}
function groundHeight(x,z){return heightAt(Math.round(x),Math.round(z))}
const clock=new THREE.Clock();let frame=0;

function smooth(a,b,x){const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
function setWeather(index){weatherIndex=index;weatherTimer=100+Math.random()*100;notify("天候: "+weatherTypes[index].name)}
let displayedWeatherIndex=-1;
function updateWeather(dt,daylight){
 weatherTimer-=dt;if(weatherTimer<=0){let next=weatherIndex;while(next===weatherIndex)next=Math.floor(Math.random()*weatherTypes.length);setWeather(next)}
 const target=weatherTypes[weatherIndex];weatherBlend=THREE.MathUtils.damp(weatherBlend,target.cloud,1.1,dt);
 rain.material.opacity=THREE.MathUtils.damp(rain.material.opacity,target.rain*.62,1.6,dt);
 if(target.rain){
  const p=rainGeo.attributes.position.array;
  for(let i=0;i<rainCount;i++){const k=i*3;p[k]+=dt*1.8;p[k+1]-=dt*15;p[k+2]+=dt*.8;if(p[k+1]<0){p[k]=(Math.random()-.5)*34;p[k+1]=18+Math.random()*3;p[k+2]=(Math.random()-.5)*34}}
  rainGeo.attributes.position.needsUpdate=true;
 }
 rain.position.set(player.x,0,player.z);
 const fog=target.fog;scene.fog.near=THREE.MathUtils.lerp(daylight<.2?16:32,9,fog);scene.fog.far=THREE.MathUtils.lerp(daylight<.2?58:112,28,fog);
 skyUniforms.weather.value=THREE.MathUtils.damp(skyUniforms.weather.value,target.cloud*.72+fog*.28,1,dt);
 if(displayedWeatherIndex!==weatherIndex){
  displayedWeatherIndex=weatherIndex;
  const label=document.querySelector("#weather-label");if(label)label.textContent=target.name;
  const dot=document.querySelector(".sun-dot");if(dot){dot.style.background=target.rain?"#8ca8bb":target.cloud>.5?"#a7b3ba":"#f1c879";dot.style.boxShadow=target.rain?"none":"0 0 12px currentColor"}
 }
}
function update(dt){
 const forward=(keys.has("KeyW")?1:0)-(keys.has("KeyS")?1:0),side=(keys.has("KeyD")?1:0)-(keys.has("KeyA")?1:0),speed=(keys.has("ShiftLeft")||keys.has("ShiftRight"))?7.2:4.6;
 const sin=Math.sin(player.yaw),cos=Math.cos(player.yaw),length=Math.hypot(forward,side)||1,tx=(-sin*forward+cos*side)/length*speed,tz=(-cos*forward-sin*side)/length*speed;
 player.vx=THREE.MathUtils.damp(player.vx,tx,14,dt);player.vz=THREE.MathUtils.damp(player.vz,tz,14,dt);
 player.onGround=false;moveAxis("x",player.vx*dt);moveAxis("z",player.vz*dt);
 player.vy=Math.max(player.vy-20*dt,-28);moveAxis("y",player.vy*dt);
 if(player.onGround&&player.vy<0)player.vy=0;
 player.x=THREE.MathUtils.clamp(player.x,-14.65,14.65);player.z=THREE.MathUtils.clamp(player.z,-14.65,14.65);
 camera.position.set(player.x,player.y,player.z);camera.rotation.set(player.pitch,player.yaw,0,"YXZ");
 worldTime=(worldTime+dt*.0022)%1;
 const hour=worldTime*24,solarAngle=worldTime*Math.PI*2-Math.PI/2;
 const sunDir=new THREE.Vector3(Math.cos(solarAngle),Math.sin(solarAngle),-.28).normalize();
 const moonDir=sunDir.clone().negate();const altitude=sunDir.y;
 const daylight=smooth(-.16,.2,altitude);
 const twilight=1-smooth(.02,.32,Math.abs(altitude));
 skyUniforms.sunDirection.value.copy(sunDir);skyUniforms.daylight.value=daylight;
 const weather=weatherTypes[weatherIndex];
 sun.position.copy(camera.position).addScaledVector(sunDir,125);moonDisc.position.copy(camera.position).addScaledVector(moonDir,122);
 sunDisc.position.copy(camera.position).addScaledVector(sunDir,124);
 sunDisc.visible=altitude>-.12;moonDisc.visible=altitude<.12;
 sunDisc.material.color.setRGB(1,1-.18*weather.cloud,1-.42*weather.cloud);
 sun.intensity=(.05+daylight*2.5)*(1-weather.cloud*.62);sun.position.set(player.x+sunDir.x*35,player.y+Math.max(4,sunDir.y*55),player.z+sunDir.z*35);sun.target.position.set(player.x,player.y,player.z);
 sun.color.setHSL(.10+twilight*.04, .72, .72);
 const ambient=THREE.MathUtils.lerp(.16,1.35,daylight)*(1-weather.cloud*.3);scene.children.find(o=>o.isHemisphereLight).intensity=ambient;
 skyDome.position.copy(camera.position);cloudShell.position.copy(camera.position);stars.position.copy(camera.position);
 cloudShell.rotation.y+=dt*(weatherIndex===2?.0035:.0015);stars.material.opacity=(1-daylight)*.82;
 rain.visible=weather.rain>0;skyDome.material.uniforms.daylight.value=daylight;
 scene.fog.color.setHSL(.58,.18,THREE.MathUtils.lerp(.035,.62,daylight)*(1-weather.fog*.48));
 updateWeather(dt,daylight);
 const hh=Math.floor(hour),mm=Math.floor((hour-hh)*60);clockEl.textContent=String(hh).padStart(2,"0")+":"+String(mm).padStart(2,"0");
 positionEl.textContent=Math.round(player.x)+" / "+Math.round(player.z);if(frame++%20===0)updateBiome();
}
let profileFrames=0,profileUpdateMs=0,profileRenderMs=0,lastPerfNotice=0;
function sendPerformanceNotice(data){
 if(!("Notification" in window)||Notification.permission!=="granted")return;
 try{new Notification("OPEN FRONTIER | Performance",{body:data,tag:"open-frontier-performance",renotify:false})}catch(error){console.warn("[OPEN FRONTIER] Notification failed:",error)}
}
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);
 const updateStart=performance.now();if(playing&&!paused)update(dt);const renderStart=performance.now();
 renderer.render(scene,camera);const end=performance.now();
 if(playing&&!paused){profileUpdateMs+=renderStart-updateStart;profileRenderMs+=end-renderStart;profileFrames++;if(profileFrames===1)console.log("[OPEN FRONTIER] gameplay loop active",{player:{x:player.x,y:player.y,z:player.z},onGround:player.onGround,keys:[...keys]})}
 if(playing&&!paused&&profileFrames>=120){
  const updateMs=+(profileUpdateMs/profileFrames).toFixed(2),renderMs=+(profileRenderMs/profileFrames).toFixed(2);
  const message="Update "+updateMs+" ms/frame | Render "+renderMs+" ms/frame";
  console.log("[OPEN FRONTIER] avg ms/frame",{update:updateMs,render:renderMs});
  if(performance.now()-lastPerfNotice>8000){sendPerformanceNotice(message);lastPerfNotice=performance.now()}
  profileFrames=0;profileUpdateMs=profileRenderMs=0;
 }
}
window.addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,.75))});
generate();buildHotbar();if(!loadWorld())generate();syncPlayerCamera();animate();setTimeout(()=>loading.classList.add("done"),550);
window.addEventListener("beforeunload",()=>{if(dirty)saveWorld()});
