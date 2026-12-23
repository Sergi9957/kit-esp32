{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const mem={get(k,d){try{const v=localStorage.getItem('kit-'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('kit-'+k,JSON.stringify(v))}catch(e){}}};
let hechos=mem.get('hechos',{});
const CORREO=['yeskiatomic','gmail.com'].join('@');

function guardar(nombre,datos,aviso){
  try{
    const a=document.createElement('a');a.href=URL.createObjectURL(datos instanceof Blob?datos:new Blob([datos]));a.download=nombre;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
    if(aviso)aviso.textContent=nombre+' listo.';
  }catch(e){if(aviso)aviso.textContent='No se ha podido descargar. Usa Copiar.'}
}
async function copiar(txt,btn){const t=btn.textContent;try{await navigator.clipboard.writeText(txt);btn.textContent='Copiado'}catch(e){btn.textContent='Selecciónalo y copia'}setTimeout(()=>btn.textContent=t,1800)}
function color(src){return esc(src).replace(/(&#34;(?:(?!&#34;|\n).)*&#34;)|(\/\/.*|(?:^|\n)# .*)|\b(void|int|float|bool|const|char|if|else|for|while|return|struct|enum|true|false|String|def|import|from|try|except|unsigned|long)\b|(#include|#define)|(?<![&#\w])(\d[\w.]*)/g,(m,s,c,k,d,n)=>s?'<span class=s>'+s+'</span>':c?'<span class=c>'+c+'</span>':k||d?'<span class=k>'+m+'</span>':'<span class=n>'+m+'</span>')}
function bloque(nombre,clave,una){return `<div class="cod${una?' una':''}" data-c="${esc(clave)}" data-n="${esc(nombre)}"><div><span>${esc(nombre)}</span><button data-a="copiar">Copiar</button>${una?'':'<button data-a="bajar">Descargar</button>'}</div><pre tabindex="0"><code class="limpio">${una?esc(clave):color(CODIGO[clave])}</code></pre></div>`}
document.addEventListener('click',e=>{const b=e.target.closest('.cod button');if(!b)return;const c=b.closest('.cod'),txt=c.classList.contains('una')?c.dataset.c:CODIGO[c.dataset.c];b.dataset.a==='copiar'?copiar(txt,b):guardar(c.dataset.n,txt)});

const c565=v=>{v=+v;return `rgb(${(v>>11)*255/31|0},${(v>>5&63)*255/63|0},${(v&31)*255/31|0})`};
const LETRA={1:[9,500],2:[15.5,400],4:[25,500],7:[62,500],8:[100,500]};
function pinta(cv,ops){
  const g=cv.getContext('2d'),k=cv.width/320;g.setTransform(k,0,0,k,0,0);g.fillStyle='#000';g.fillRect(0,0,320,240);
  for(const l of ops){const p=l.split(' '),t=p[0],a=p.slice(1).map(Number);
    if(t==='S'){g.fillStyle=c565(a[0]);g.fillRect(0,0,320,240)}
    else if(t==='R'||t==='r'){g.beginPath();g.roundRect(a[0],a[1],Math.max(0,a[2]),Math.max(0,a[3]),a[4]);if(t==='R'){g.fillStyle=c565(a[5]);g.fill()}else{g.strokeStyle=c565(a[5]);g.lineWidth=1;g.stroke()}}
    else if(t==='C'){g.fillStyle=c565(a[3]);g.beginPath();g.arc(a[0],a[1],a[2],0,7);g.fill()}
    else if(t==='W'){g.strokeStyle=c565(a[5]);g.lineWidth=a[4];g.lineCap='round';g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(a[2],a[3]);g.stroke()}
    else if(t==='T'){g.fillStyle=c565(a[6]);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(a[2],a[3]);g.lineTo(a[4],a[5]);g.fill()}
    else if(t==='X'){const [x,y,f,d,tc,tb,pad]=a,s=p.slice(8).join(' '),[px,w]=LETRA[f]||LETRA[2];
      g.font=`${w} ${px}px Rubik,sans-serif`;g.textAlign=['left','center','right'][d%3];g.textBaseline=d<3?'top':'middle';
      if(pad){const x0=d%3===0?x:d%3===1?x-pad/2:x-pad,h=px*(f>4?.8:1.05);g.fillStyle=c565(tb);g.fillRect(x0,d<3?y:y-h/2,pad,h)}
      g.fillStyle=c565(tc);g.fillText(s,x,y+(d<3?0:px*.05),d%3===0?316-x:400)}
  }
}
function pintaTodas(){$$('canvas[data-p]').forEach(c=>pinta(c,PANTALLAS[c.dataset.p]))}

const hero=$('#heroc'),hg=hero.getContext('2d'),quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;
let mx=0,my=0,dx=0,dy=0,ult=-1e9,mimos=0,parp=2600,feliz=0,prox=0;
function cara(t){
  if(t-ult>2200&&t>prox){dx=Math.random()*2-1;dy=Math.random()*1.2-.6;prox=t+900+Math.random()*2200}
  mx+=(dx-mx)*.12;my+=(dy-my)*.12;if(t>parp+130)parp=t+2000+Math.random()*4000;
  const g=hg;g.setTransform(2,0,0,2,0,0);g.fillStyle='#000';g.fillRect(0,0,320,240);const F=t<feliz;
  const arco=(x,y,r,a,b,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.arc(x,y,r,a*Math.PI/180,b*Math.PI/180);g.stroke()};
  for(const cx of[95,225]){
    if(F)arco(cx,105,30,200,340,10,'#0ff');else if(t>parp){g.fillStyle='#0ff';g.beginPath();g.roundRect(cx-32,92,64,8,4);g.fill()}
    else{const x=cx+mx*16,y=95+my*14;g.fillStyle='#0ff';g.beginPath();g.roundRect(x-30,y-38,60,76,26);g.fill();g.fillStyle='#000';g.beginPath();g.arc(x+mx*8,y+my*12,15,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x+mx*8-5,y+my*12-6,5,0,7);g.fill()}}
  if(F){arco(160,155,38,15,165,10,'#fff');g.fillStyle='#ffc3cb';for(const x of[45,275]){g.beginPath();g.arc(x,150,14,0,7);g.fill()}}else arco(160,165,24,30,150,8,'#fff');
}
$('#dev').addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect(),c=v=>Math.max(-1,Math.min(1,v));dx=c((e.clientX-r.left)/r.width*2-1);dy=c((e.clientY-r.top)/r.height*2-1);ult=performance.now();if(++mimos>70){mimos=0;feliz=ult+2500}if(quieto){mx=dx;my=dy;cara(ult)}});
$('#dev').addEventListener('pointerdown',()=>{feliz=performance.now()+2000;if(quieto)cara(performance.now())});
function bucle(t){if(vista==='inicio'&&!document.hidden)cara(t);requestAnimationFrame(bucle)}

let os=mem.get('os',/Mac/.test(navigator.platform)?'mac':/Linux/.test(navigator.platform)&&!/Android/.test(navigator.userAgent)?'lin':'win');
function instalar(){
  $$('#os button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.os===os));
  $('#pasos').innerHTML=PASOS_INSTALAR.map(p=>{const k='i-'+p.id,cp=typeof p.cop==='string'?p.cop:p.cop&&p.cop[os];
    return `<li class="${hechos[k]?'hecho':''}"><input type="checkbox" class="ck" id="${k}" ${hechos[k]?'checked':''} aria-label="Hecho: ${esc(p.t)}"><div><div class="cab"><h3>${p.t}</h3><span class="min">${p.min} min</span></div><p>${p.h}</p>${p.os&&p.os[os]?`<p>${p.os[os]}</p>`:''}${cp?bloque('Copia esto',cp,1):''}${p.link?`<a class="b" href="${p.link[1]}">${p.link[0]}</a>`:''}${p.links?`<div class="row">${p.links.map(l=>`<a class="b" href="${l[1]}">${l[0]}</a>`).join('')}</div>`:''}${p.ajustes?`<div class="aj">${AJUSTES.map(a=>`<details><summary><span>${a[0]}</span><b>${a[1]}</b></summary><p>${a[2]}</p></details>`).join('')}</div>`:''}${p.ojo?`<p class="ojo">${p.ojo}</p>`:''}${p.codigo?bloque(p.codigo+'.ino',p.codigo):''}</div></li>`}).join('');
  progreso();
}
function progreso(){
  const n=PASOS_INSTALAR.length,h=PASOS_INSTALAR.filter(p=>hechos['i-'+p.id]).length;
  $('#barra').style.transform=`scaleX(${h/n})`;$('#barrat').textContent=h===n?'Todo listo. Ya puedes ir a Proyectos.':`${h} de ${n} pasos hechos`;
  const ph=PROYECTOS.filter(p=>p.pasos.every((_,i)=>hechos[`p-${p.id}-${i}`])).length;
  $('#resumen').textContent=h||ph?`Llevas ${h} de ${n} pasos de instalación y ${ph} de ${PROYECTOS.length} proyectos terminados.`:'';
}
$('#os').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;os=b.dataset.os;mem.set('os',os);instalar()});
document.addEventListener('change',e=>{if(!e.target.matches('.ck'))return;if(e.target.checked)hechos[e.target.id]=1;else delete hechos[e.target.id];mem.set('hechos',hechos);e.target.closest('li').classList.toggle('hecho',e.target.checked);progreso();dispatchEvent(new CustomEvent('paso',{detail:{id:e.target.id,hecho:e.target.checked}}))});
$('#faq').innerHTML=PROBLEMAS.map(p=>`<details><summary>${p[0]}</summary><p>${p[1]}</p></details>`).join('');

Object.assign(CODIGO,SIMULADOR.archivos);
const NIV=['','Fácil','Medio','Difícil','Reto largo'];
const niv=p=>`<span class="niv" aria-hidden="true">${[1,2,3,4].map(i=>`<i class="${i<=p.nivel?'y':''}"></i>`).join('')}</span>`;
const clave=p=>p.n.slice(3);
$('#lista').innerHTML=PROYECTOS.map(p=>`<a href="#p-${p.id}"><span class="pan"><canvas width="640" height="480" data-p="${clave(p)}" role="img" aria-label="Pantalla de ${esc(p.t)}"></canvas></span><h3>${p.t}</h3><p>${p.lema}</p><span class="meta">${niv(p)}${NIV[p.nivel]}, ${p.tiempo.toLowerCase()}</span></a>`).join('');
function proyecto(id){
  const i=PROYECTOS.findIndex(p=>p.id===id),p=PROYECTOS[i];if(!p)return false;const a=PROYECTOS[i-1],s=PROYECTOS[i+1];
  const pz=[p.pieza,p.pieza2].filter(Boolean);
  $('#pd').innerHTML=`<div class="ph w"><div class="g"><div><a class="v" href="#proyectos"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 19-7-7 7-7M19 12H5"/></svg>Todos los proyectos</a><h1>${p.t}</h1><p class="lema">${p.lema}</p><span class="meta">${niv(p)}${NIV[p.nivel]}, ${p.tiempo.toLowerCase()}</span></div><span class="pan"><canvas width="640" height="480" data-p="${clave(p)}" role="img" aria-label="Pantalla del proyecto"></canvas></span></div></div>
  <div class="w"><div class="fi"><div><h3>Vas a aprender</h3><ul>${p.aprende.map(x=>`<li>${x}</li>`).join('')}</ul></div><div><h3>Necesitas</h3><ul><li>La placa y su cable USB</li>${p.extra.map(x=>`<li>${x}</li>`).join('')}</ul></div><div><h3>Pieza 3D que le va</h3>${pz.map(x=>`<p><a class="b" href="#taller" data-pieza="${x}" data-pro="${p.id}">Pedir: ${PIEZAS_INFO[x].t}</a></p>`).join('')}</div></div></div>
  <div class="w sec"><h2>Paso a paso</h2>${p.aviso?`<p class="ojo">${p.aviso}</p>`:''}<ol class="st">${p.pasos.map((x,j)=>{const k=`p-${p.id}-${j}`;return `<li class="${hechos[k]?'hecho':''}"><input type="checkbox" class="ck" id="${k}" ${hechos[k]?'checked':''} aria-label="Hecho: ${esc(x[0])}"><div><h3>${x[0]}</h3><p>${x[1]}</p></div></li>`}).join('')}</ol></div>
  ${p.leccion?`<div class="top w sec lec">${p.leccion}</div>`:''}<div class="w${p.leccion?' trasl':''}"><h2>El código</h2>${bloque(p.n+'.ino',p.n)}${(p.archivos||[]).map(f=>bloque(f[0],f[1])).join('')}</div>
  <div class="w sec"><h2>Cómo funciona</h2><p>${p.como}</p><h2 class="otro">Hazlo tuyo</h2><ul>${p.retos.map(x=>`<li>${x}</li>`).join('')}</ul><div class="sg">${a?`<a class="b" href="#p-${a.id}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 19-7-7 7-7M19 12H5"/></svg>${a.t}</a>`:'<span></span>'}${s?`<a class="b p" href="#p-${s.id}">${s.t}<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-7-7 7 7-7 7"/></svg></a>`:''}</div></div>`;
  pintaTodas();if(p.lab)LAB($('#lab'),mem);if(p.fotos)FOTOS($('#fotos'),guardar);return true;
}
document.addEventListener('click',e=>{const a=e.target.closest('[data-pieza]');if(!a)return;elige(a.dataset.pieza);$('#f-pro').value=a.dataset.pro;correo()});

const COLORES=[['Naranja','#ff6b1f'],['Negro','#2b2b2e'],['Blanco','#f3f1ec'],['Gris','#8d9196'],['Rojo','#d7263d'],['Azul','#2563d8'],['Verde','#2f9e52'],['Amarillo','#f6c51d']];
let pieza='atril',col=0,placa=true,V=null,carga=null;
const guion=s=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=s;e.onload=ok;e.onerror=no;document.body.append(e)});
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
const malla=m=>({v:new Int16Array(b64(m.v)),t:new Uint16Array(b64(m.t))});
function geo(m){const {v,t}=malla(m),P=new Float32Array(t.length*3);for(let i=0;i<t.length;i++)for(let j=0;j<3;j++)P[i*3+j]=v[t[i]*3+j]/100;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.computeVertexNormals();return g}
async function visor(){
  if(V)return V.poner();if(carga)return carga;$('#c3t').textContent='Cargando el visor…';
  carga=(async()=>{try{
    if(!window.PIEZAS)await guion('piezas.js');botonesSTL();ficha();if(!window.THREE)await guion('three.min.js');
    const cv=$('#c3'),R=new THREE.WebGLRenderer({canvas:cv,antialias:true}),S=new THREE.Scene(),C=new THREE.PerspectiveCamera(32,1,1,2000),G=new THREE.Group();
    R.setPixelRatio(Math.min(2,devicePixelRatio));R.setClearColor(0x1f1d1b);R.outputEncoding=THREE.sRGBEncoding;S.add(G,new THREE.HemisphereLight(0xffffff,0x6b5a50,.75));
    const l=new THREE.DirectionalLight(0xffffff,.75);l.position.set(-60,140,180);S.add(l);const l2=new THREE.DirectionalLight(0xffffff,.25);l2.position.set(120,-40,-90);S.add(l2);
    let ry=-.6,rx=.35,z=1,ag=null;
    const dib=()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w)return;R.setSize(w,h,false);C.aspect=w/h;C.position.set(0,0,(V.r||80)*3.9/z/Math.min(1,C.aspect*.95));C.updateProjectionMatrix();G.rotation.set(rx,ry,0);R.render(S,C)};
    cv.addEventListener('pointerdown',e=>{ag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)});
    cv.addEventListener('pointermove',e=>{if(!ag)return;ry+=(e.clientX-ag[0])*.01;rx=Math.max(-1.5,Math.min(1.5,rx+(e.clientY-ag[1])*.01));ag=[e.clientX,e.clientY];dib()});
    cv.addEventListener('pointerup',()=>ag=null);cv.addEventListener('pointercancel',()=>ag=null);cv.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.shiftKey)return;e.preventDefault();z=Math.max(.6,Math.min(3,z*(1-e.deltaY*.002)));dib()},{passive:false});
    V={r:80,poner(){
      for(const o of[...G.children]){G.remove(o);o.traverse(q=>{q.geometry&&q.geometry.dispose()})}
      const us=PIEZAS_INFO[pieza].usa;if(!us.length){dib();return}
      const I=new THREE.Group(),mat=(c,s=.12)=>new THREE.MeshPhongMaterial({color:new THREE.Color(c).convertSRGBToLinear(),shininess:s*200,specular:0x222222,flatShading:true});
      const m=mat(COLORES[col][1]);for(const u of us)PIEZAS[u].show.forEach(x=>I.add(new THREE.Mesh(geo(x),m)));
      const b=PIEZAS[us[0]].board;if(placa&&b)b.forEach((x,i)=>I.add(new THREE.Mesh(geo(x),i===2?new THREE.MeshBasicMaterial({color:0x0b3f3b}):mat(i?'#050505':'#1a4031',.3))));
      const bx=new THREE.Box3().setFromObject(I),c=bx.getCenter(new THREE.Vector3());V.r=bx.getSize(new THREE.Vector3()).length()/2;I.position.copy(c).multiplyScalar(-1);
      const H=new THREE.Group();H.add(I);if(pieza==='atril'||pieza==='sensor')H.rotation.x=-Math.PI/2;G.add(H);dib()},dib};
    const ro3=new ResizeObserver(dib);ro3.observe(cv);V.girar=(a,b)=>{ry=a;rx=b;dib()};V.poner();$('#c3t').textContent='Arrastra para girar';
  }catch(e){console.error(e);$('#c3t').textContent='Este navegador no puede mostrar el 3D. El pedido funciona igual.'}})();return carga;
}
function ficha(){
  const p=PIEZAS_INFO[pieza],us=p.usa;$('#pzt').textContent=p.t;$('#pzd').textContent=p.d;
  const f=[];if(us.length&&window.PIEZAS){const z=us.flatMap(u=>PIEZAS[u].size),v=us.reduce((s,u)=>s+PIEZAS[u].vol,0);f.push(['Tamaño',z.map(x=>x.join(' × ')+' mm').join(' y ')],['Plástico',`${Math.round(v*1.24)} g como mucho`],['Tornillos',p.tor],['Impresión',p.sop])}
  $('#pzf').innerHTML=f.map(x=>`<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('');
}
function stl(n,i){const {v,t}=malla(PIEZAS[n].print[i]),k=t.length/3,B=new ArrayBuffer(84+50*k),d=new DataView(B);d.setUint32(80,k,true);let o=84;
  for(let q=0;q<k;q++){const P=[0,1,2].map(j=>[0,1,2].map(c=>v[t[q*3+j]*3+c]/100)),a=P[1].map((x,c)=>x-P[0][c]),b=P[2].map((x,c)=>x-P[0][c]);let N=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];const L=Math.hypot(...N)||1;for(const x of[...N.map(x=>x/L),...P.flat()]){d.setFloat32(o,x,true);o+=4}o+=2}
  return new Blob([B],{type:'model/stl'})}
function botonesSTL(){if(!window.PIEZAS)return;$('#stl').innerHTML=PIEZAS_INFO[pieza].usa.flatMap(u=>PIEZAS[u].files.map((f,i)=>`<button class="b" data-u="${u}" data-i="${i}" data-f="${f}">${f.replace('_',' ')}.stl</button>`)).join('')}
$('#stl').addEventListener('click',e=>{const b=e.target.closest('button');if(b)guardar(b.dataset.f+'.stl',stl(b.dataset.u,+b.dataset.i),$('#dlm'))});
$('#pz').innerHTML=Object.entries(PIEZAS_INFO).map(([k,p])=>`<button data-k="${k}">${p.t}</button>`).join('');
$('#col').innerHTML=COLORES.map((c,i)=>`<button data-i="${i}" aria-label="${c[0]}"></button>`).join('');$$('#col button').forEach((b,i)=>b.style.background=COLORES[i][1]);
function elige(k){if(!PIEZAS_INFO[k])return;pieza=k;$$('#pz button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));$('#vis').hidden=k==='idea';$('#conplaca').hidden=k==='idea'||k==='sensor';$('#dlm').textContent='';ficha();botonesSTL();correo();if(V)V.poner()}
$('#pz').addEventListener('click',e=>{const b=e.target.closest('button');if(b)elige(b.dataset.k)});
function pinCol(){$$('#col button').forEach((b,i)=>b.setAttribute('aria-pressed',i===col));$('#colt').textContent=COLORES[col][0]+'. Si no me queda, te aviso.';correo();if(V)V.poner()}
$('#col').addEventListener('click',e=>{const b=e.target.closest('button');if(b){col=+b.dataset.i;pinCol()}});
$('#conplaca').addEventListener('click',e=>{placa=!placa;e.target.textContent=placa?'Ocultar la placa':'Ver con la placa';e.target.setAttribute('aria-pressed',placa);if(V)V.poner()});

$('#f-pro').innerHTML='<option value="">Ninguno en concreto</option>'+PROYECTOS.map(p=>`<option value="${p.id}">${p.t}</option>`).join('');
let asunto='',cuerpo='';
function correo(){
  const p=PIEZAS_INFO[pieza],nom=$('#f-nom').value.trim()||'(tu nombre)',pr=PROYECTOS.find(x=>x.id===$('#f-pro').value),n=Math.max(1,Math.min(5,parseInt($('#f-can').value)||1)),no=$('#f-not').value.trim();
  const arch=p.usa.flatMap(u=>({atril:['atril'],caja:['caja_trasera'],marco:['marco_frontal'],robot:['marco_robot'],pared:['soporte_pared'],consola:['consola'],sensor:['sensor_base','sensor_tapa']})[u]).map(f=>f+'.stl');
  asunto=`Pedido 3D: ${p.t} para ${pr?pr.t:'la placa'}`;
  cuerpo=[`¡Hola! Soy ${nom} y quiero pedirte una pieza para mi ESP32.`,'','PEDIDO',`Objeto: ${p.t}`,`Cantidad: ${n}`,`Color: ${COLORES[col][0]}`,`Proyecto: ${pr?`${pr.t} (${pr.n})`:'ninguno en concreto'}`,...(arch.length?[`Archivos: ${arch.join(', ')}`,`Tornillos: ${p.tor}`]:[]),'','NOTAS',no||'Sin notas.','','¡Gracias!'].join('\n');
  $('#m-para').textContent=CORREO;$('#m-as').textContent=asunto;$('#m-cu').textContent=cuerpo;
  const s=encodeURIComponent(asunto),c=encodeURIComponent(cuerpo.replace(/\n/g,'\r\n'));
  $('#m-gm').href=`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CORREO)}&su=${s}&body=${c}`;$('#m-ml').href=`mailto:${CORREO}?subject=${s}&body=${c}`;
  mem.set('ped',{nom:$('#f-nom').value,pro:$('#f-pro').value,can:$('#f-can').value,not:$('#f-not').value,pieza,col});
}
$('#ped').addEventListener('input',correo);$('#ped').addEventListener('submit',e=>e.preventDefault());
$('#m-cp').addEventListener('click',e=>copiar(`Para: ${CORREO}\nAsunto: ${asunto}\n\n${cuerpo}`,e.target));
for(const i of['#m-gm','#m-ml'])$(i).addEventListener('click',()=>$('#m-st').textContent='Revisa el correo y pulsa enviar allí. Si no se ha abierto nada, usa Copiar.');
{const d=mem.get('ped',null);if(d){$('#f-nom').value=d.nom||'';$('#f-pro').value=d.pro||'';$('#f-can').value=d.can||1;$('#f-not').value=d.not||'';if(COLORES[d.col])col=d.col;if(PIEZAS_INFO[d.pieza])pieza=d.pieza}}
elige(pieza);pinCol();

{
  const F={chip:'#0b0a0a',ant:'none',metal:'#c4c4c8',btn:'#c4c4c8',flex:'#e88a2a',con:'#f3ead2',led:'#fffdf5'};
  let s='<rect width="86" height="50" rx="3.5" fill="#17130f"/>';
  s+=[[2.2,2.2],[80.2,2.2],[2.2,44.2]].map(h=>`<circle cx="${h[0]+1.8}" cy="${h[1]+1.8}" r="2.2" class="ag" stroke="#d9b36a" stroke-width="1"/>`).join('');
  let q=7;const r=()=>(q=q*16807%2147483647)/2147483647;
  for(let i=0;i<70;i++){const x=10+r()*68,y=6+r()*36;if(HW.every(h=>x+2.2<h.x-.5||x>h.x+h.w+.5||y+1.2<h.y-.5||y>h.y+h.h+.5))s+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="1.8" height=".95" fill="#6d5a48"/><rect x="${(x+.45).toFixed(1)}" y="${y.toFixed(1)}" width=".9" height=".95" fill="#221c18"/>`}
  for(const h of HW){const cx=h.x+h.w/2,cy=h.y+h.h/2;let d='';
    if(h.k==='hole')d=`<circle cx="${cx}" cy="${cy}" r="2.2" class="ag" stroke="#d9b36a" stroke-width="1"/>`;
    else if(h.k==='ant')d=`<path d="M${h.x} ${h.y+1}h4v2.5h-4v2.5h4v2.5h-4v2.5h4v2.5h-4" fill="none" stroke="#d9b36a" stroke-width=".8"/>`;
    else{d=`<rect x="${h.x}" y="${h.y}" width="${h.w}" height="${h.h}" rx=".5" fill="${F[h.k]}" ${h.k==='chip'?'stroke="#7d7268" stroke-width=".35"':''}/>`;
      if(h.k==='btn')d+=`<circle cx="${cx}" cy="${cy}" r="1.2" fill="#1b1512"/>`;
      if(h.k==='con'&&h.id!=='touch'){const up=h.y<10,n=h.id==='spk'||h.id==='bat'?2:4;d+=`<rect x="${h.x+1}" y="${up?h.y:h.y+1.6}" width="${h.w-2}" height="${h.h-1.6}" fill="#d8cba6"/>`;for(let i=0;i<n;i++)d+=`<rect x="${cx-(n-1)*.625+i*1.25-.2}" y="${up?h.y+.8:h.y+2.4}" width=".4" height="2.2" fill="#8a7d5c"/>`}
      if(h.id==='flex')d+=`<rect x="${h.x+4}" y="${h.y+3.4}" width="5.6" height="5.6" fill="#0b0a0a"/>`;
      if(h.id==='led')d+=`<circle cx="${cx}" cy="${cy}" r="1.9" fill="#ffe9a8"/>`;
      if(h.id==='sd')d+=`<path d="M${h.x+2} ${h.y+h.h-1.5}q5.6-3.6 11.2 0" fill="none" stroke="#8d8d93" stroke-width=".5"/>`}
    const L={esp:[cx,h.y+h.h+2.6],reset:[h.x+4.6,cy+.7,'start'],boot:[h.x+4.6,cy+.7,'start'],spk:[cx,h.y+h.h+2.2],i2c:[cx-3,h.y+h.h+2.2],io:[cx,h.y+h.h+2.2],uart:[cx,h.y-1],bat:[cx,h.y-1],sd:[cx,cy+.8]}[h.id];
    if(L)d+=`<text x="${L[0]}" y="${L[1]}" text-anchor="${L[2]||'middle'}" font-size="2.1" font-weight="500" fill="${h.id==='sd'?'#1b1512':'#fff'}" font-family="Rubik,sans-serif">${{esp:'ESP32-S3',sd:'microSD'}[h.id]||h.t}</text>`;
    s+=`<g role="button" tabindex="0" data-h="${h.id}" aria-label="${esc(h.t)}">${d}<rect class="h" x="${h.x-.8}" y="${h.y-.8}" width="${h.w+1.6}" height="${h.h+1.6}" rx="1" fill="transparent"/></g>`}
  $('#board').innerHTML=s;$('#hwl').innerHTML=HW.map(h=>`<button data-h="${h.id}">${h.t}</button>`).join('');
  const ver=id=>{const h=HW.find(x=>x.id===id);$$('[data-h]').forEach(x=>{x.classList.toggle('on',x.dataset.h===id);x.setAttribute('aria-pressed',x.dataset.h===id)});$('#hwd').innerHTML=`<h2>${h.t}</h2><p>${h.c}</p><p>${h.d}</p>${h.p.length?`<ul class="pins">${h.p.map(p=>`<li><b>${p[0]}</b><span>${p[1]}</span></li>`).join('')}</ul>`:''}`};
  document.addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(b)ver(b.dataset.h)});$('#board').addEventListener('keydown',e=>{const b=e.target.closest('[data-h]');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();ver(b.dataset.h)}});ver('esp');
  $('#addt').innerHTML=ANADIDOS.map(a=>`<tr><td><b>${a[0]}</b></td><td>${a[1]}</td><td>${a[2]}</td><td>${a[3]}</td><td><span class="tg ${a[4]}">${{'sí':'Sí',ojo:'Con cuidado',no:'Mejor no'}[a[4]]}</span></td></tr>`).join('');
}

var vista='';
function ir(){
  let h=location.hash.slice(1)||'inicio',v=h;if(h.startsWith('p-'))v=proyecto(h.slice(2))?'proyecto':'proyectos';if(!document.getElementById('v-'+v))v='inicio';
  const cambia=vista!==h;vista=v==='inicio'?'inicio':h;$$('main>section').forEach(s=>s.hidden=s.id!=='v-'+v);
  $$('#nav a').forEach(a=>{const o=a.hash==='#'+v||(v==='proyecto'&&a.hash==='#proyectos');o?(a.setAttribute('aria-current','page'),a.parentNode.scrollLeft=a.offsetLeft-120):a.removeAttribute('aria-current')});
  if(cambia)scrollTo(0,0);if(v==='taller')visor();if(v==='proyectos')pintaTodas();progreso();
}
window.Progreso={
  get hechos(){return hechos},
  poner(h){hechos={...h};mem.set('hechos',hechos);instalar();$$('#pd .ck').forEach(c=>{c.checked=!!hechos[c.id];c.closest('li').classList.toggle('hecho',c.checked)})},
  resumen(h){return{pasos:{hechos:PASOS_INSTALAR.filter(p=>h['i-'+p.id]).length,total:PASOS_INSTALAR.length},proyectos:PROYECTOS.map(p=>({titulo:p.t,hechos:p.pasos.filter((_,i)=>h[`p-${p.id}-${i}`]).length,total:p.pasos.length}))}},
  guardarArchivo:guardar
};
$('#sim-pasos').innerHTML=[
  ['Conecta las piezas','En Wokwi, abre la pestaña <b>diagram.json</b>, borra lo que trae y pega esto.','diagram.json'],
  ['Añade las librerías','Pulsa la flecha que hay junto a <b>Library Manager</b>, elige <b>New file…</b>, llámalo <code>libraries.txt</code> y pega esto.','libraries.txt'],
  ['Pega el programa','En la pestaña <b>sketch.ino</b>, borra lo que trae, pega esto y pulsa el botón verde. La primera vez tarda cerca de medio minuto en compilar.','sketch.ino'],
  ['Dibuja','Toca un color y arrastra por la pantalla. El LED cambia al mismo color. «Borra» limpia la hoja.']
].map((p,i)=>`<li><span class="num" aria-hidden="true">${i+1}</span><div><h3>${p[0]}</h3><p>${p[1]}</p>${p[2]?`<details class="plg"><summary>Ver ${p[2]}</summary>${bloque(p[2],p[2])}</details>`:''}</div></li>`).join('');
$('#sim-abrir').addEventListener('click',e=>{const f=document.createElement('iframe');f.src=SIMULADOR.url;f.title='Simulador Wokwi';f.referrerPolicy='no-referrer';f.allow='clipboard-read; clipboard-write; fullscreen';$('#sim-marco').replaceChildren(f);e.target.hidden=true;f.scrollIntoView({block:'start'})});
instalar();addEventListener('hashchange',ir);ir();cara(0);if(!quieto)requestAnimationFrame(bucle);
if(document.fonts)document.fonts.ready.then(pintaTodas);
}
