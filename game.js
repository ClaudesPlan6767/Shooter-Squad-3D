import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $=id=>document.getElementById(id);
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x87a9c2); scene.fog=new THREE.Fog(0x87a9c2,35,95);
const camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.1,150);
const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight); renderer.shadowMap.enabled=true; document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xddeeff,0x394454,2));
const sun=new THREE.DirectionalLight(0xffffff,2.2); sun.position.set(-15,30,12); sun.castShadow=true; scene.add(sun);
const mat=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.85});
const floor=new THREE.Mesh(new THREE.PlaneGeometry(110,110),mat(0x536b55));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const grid=new THREE.GridHelper(100,50,0x718a70,0x718a70);grid.position.y=.015;scene.add(grid);
function box(x,y,z,sx,sy,sz,color){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}
for(let i=-4;i<=4;i++){box(i*9,1.5,-22,5,3,4,0x66727d);box(i*9,1.5,22,5,3,4,0x66727d);box(-22,1.5,i*9,4,3,5,0x66727d);box(22,1.5,i*9,4,3,5,0x66727d)}
for(let i=0;i<12;i++){let x=(Math.random()-.5)*38,z=(Math.random()-.5)*38;if(Math.abs(x)<5&&Math.abs(z)<5)continue;box(x,.8,z,2.5,1.6,2.5,[0x8b765b,0x596c7d,0x777b65][i%3])}
const player={pos:new THREE.Vector3(0,1.7,0),vel:new THREE.Vector3(),yaw:0,pitch:0,hp:100,kills:0,alive:true};
camera.position.copy(player.pos);
const keys={};let active=false,offline=false,ws=null,mode='tdm',lastShot=0,fireWas=false,prevJump=false,gamepadIndex=null;
const remotes=new Map(),targets=[];
function makeAvatar(color=0x35a9ff){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.9,4,8),mat(color));body.position.y=.85;body.castShadow=true;g.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.25,12,10),mat(0xd5b59b));head.position.y=1.65;g.add(head);scene.add(g);return g}
function spawnTarget(){const obj=makeAvatar(0xe25b52);obj.position.set((Math.random()-.5)*36,0,(Math.random()-.5)*36);targets.push({obj,hp:100,dir:Math.random()*6.28})}
function notice(s){$('notice').textContent=s;$('notice').style.display='block';setTimeout(()=>$('notice').style.display='none',2200)}
function start(isOffline){offline=isOffline;mode=$('mode').value;player.pos.set(0,1.7,0);player.hp=100;player.kills=0;player.alive=true;player.yaw=0;player.pitch=0;
 $('menu').style.display='none';$('hud').style.display='block';$('top').textContent=mode==='tdm'?'TEAM DEATHMATCH':'BATTLE ROYALE';
 active=true;renderer.domElement.requestPointerLock?.();if(offline){for(let i=0;i<6;i++)spawnTarget();notice('Practice mode: moving target dummies')}else{connect()}
}
$('play').onclick=()=>start(false);$('practice').onclick=()=>start(true);
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape'&&active&&document.pointerLockElement!==renderer.domElement){pause()}});
document.addEventListener('keyup',e=>keys[e.code]=false);
document.addEventListener('mousemove',e=>{if(active&&document.pointerLockElement===renderer.domElement){player.yaw-=e.movementX*.0022;player.pitch-=e.movementY*.0022;player.pitch=Math.max(-1.45,Math.min(1.45,player.pitch))}});
renderer.domElement.addEventListener('click',()=>{if(active&&document.pointerLockElement!==renderer.domElement)renderer.domElement.requestPointerLock?.()});
document.addEventListener('mousedown',e=>{if(e.button===0&&active)shoot()});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&active){active=false;$('menu').style.display='flex';$('hud').style.display='none';}});
function pause(){document.exitPointerLock?.();active=false;$('menu').style.display='flex';$('hud').style.display='none'}
function connect(){const url=$('server').value.trim();if(!url){notice('Enter your multiplayer server URL, or choose Practice.');pause();return}
 try{ws=new WebSocket(url)}catch(e){notice('Invalid server URL');pause();return}
 ws.onopen=()=>{ws.send(JSON.stringify({type:'join',name:$('name').value.slice(0,16),mode}));notice('Connected to Shooter Squad server')};
 ws.onmessage=e=>{let d;try{d=JSON.parse(e.data)}catch{return}if(d.type==='state')syncPlayers(d.players||[]);if(d.type==='event')notice(d.message)};
 ws.onclose=()=>{if(!offline)notice('Disconnected from multiplayer server')};ws.onerror=()=>notice('Server connection error');
}
function syncPlayers(list){const seen=new Set();for(const p of list){if(p.id===clientId)continue;seen.add(p.id);let r=remotes.get(p.id);if(!r){r={obj:makeAvatar(p.team===1?0xe05a50:0x35a9ff),p};remotes.set(p.id,r)}r.p=p;r.obj.position.set(p.x||0,0,p.z||0);r.obj.rotation.y=p.yaw||0}
 for(const [id,r] of remotes)if(!seen.has(id)){scene.remove(r.obj);remotes.delete(id)}$('players').textContent=String(list.length||1)}
let clientId=null,prevMenu=false;
function shoot(){const now=performance.now();if(now-lastShot<180)return;lastShot=now;
 const dir=new THREE.Vector3(0,0,-1).applyEuler(camera.rotation);const ray=new THREE.Raycaster(camera.position,dir,0,70);
 if(offline){const hits=ray.intersectObjects(targets.flatMap(t=>t.obj.children),true);if(hits.length){const target=targets.find(t=>t.obj===hits[0].object.parent||t.obj.children.includes(hits[0].object));if(target){target.hp-=34;if(target.hp<=0){scene.remove(target.obj);targets.splice(targets.indexOf(target),1);player.kills++;$('kills').textContent=player.kills;spawnTarget()}}}}
 else if(ws?.readyState===1)ws.send(JSON.stringify({type:'shoot',yaw:player.yaw,pitch:player.pitch}));
}
function getPad(){const pads=navigator.getGamepads?.()||[];for(const p of pads)if(p?.connected){gamepadIndex=p.index;return p}return null}
function axis(v,dead=.16){return Math.abs(v)<dead?0:(Math.abs(v)-dead)/(1-dead)*Math.sign(v)}
function update(dt){if(!active)return;
 const pad=getPad();
const debug=document.getElementById('status');
if(debug){
 debug.textContent=pad
 ? `CONTROLLER CONNECTED | AXES: ${Array.from(pad.axes).map(v=>v.toFixed(2)).join(', ')} | A: ${!!pad.buttons[0]?.pressed}`
 : 'NO CONTROLLER DETECTED';
}
let mx=(keys.KeyD?1:0)-(keys.KeyA?1:0),mz=(keys.KeyS?1:0)-(keys.KeyW?1:0),jump=!!keys.Space,fire=false;
 if(pad){mx=axis(pad.axes[0]||0);mz=axis(pad.axes[1]||0);player.yaw-=axis(pad.axes[2]||0)*dt*2.5;player.pitch-=axis(pad.axes[3]||0)*dt*2.1;player.pitch=Math.max(-1.45,Math.min(1.45,player.pitch));fire=!!pad.buttons[7]?.pressed;jump=!!pad.buttons[0]?.pressed;if(pad.buttons[9]?.pressed&&!prevMenu){pause()}prevMenu=!!pad.buttons[9]?.pressed}
 const fwd=new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw)),right=new THREE.Vector3(Math.cos(player.yaw),0,-Math.sin(player.yaw));
 const move=fwd.multiplyScalar(-mz).add(right.multiplyScalar(mx));if(move.length()>1)move.normalize();
 player.pos.addScaledVector(move,8*dt);player.pos.x=THREE.MathUtils.clamp(player.pos.x,-48,48);player.pos.z=THREE.MathUtils.clamp(player.pos.z,-48,48);
 if(jump&&!prevJump&&player.pos.y<=1.701)player.vel.y=6;prevJump=jump;player.vel.y-=17*dt;player.pos.y+=player.vel.y*dt;if(player.pos.y<1.7){player.pos.y=1.7;player.vel.y=0}
 if(fire&&!fireWas)shoot();fireWas=fire;
 camera.position.copy(player.pos);camera.rotation.order='YXZ';camera.rotation.set(player.pitch,player.yaw,0);
 if(!offline&&ws?.readyState===1&&Math.random()<.15)ws.send(JSON.stringify({type:'move',x:player.pos.x,y:player.pos.y,z:player.pos.z,yaw:player.yaw}));
 if(offline){for(const t of targets){t.dir+=Math.sin(performance.now()*.0005+t.dir)*dt*.4;t.obj.position.x+=Math.cos(t.dir)*dt*1.2;t.obj.position.z+=Math.sin(t.dir)*dt*1.2}}
 $('hp').textContent=player.hp;
}
let last=performance.now();function loop(now){requestAnimationFrame(loop);const dt=Math.min((now-last)/1000,.04);last=now;update(dt);renderer.render(scene,camera)}requestAnimationFrame(loop);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
