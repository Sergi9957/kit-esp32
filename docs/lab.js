/* Laboratorio de filtros: mismas cuentas que transformar() en 07_loro.ino */
window.DSP=(()=>{const FS=16000;
  const pb=c=>{const a=1-Math.exp(-2*Math.PI*c/FS);let y=0;return x=>y+=a*(x-y)};
  function voz(s,v,filtros=true){
    const B=[1,2,3,4].map(()=>pb(v.agudos)),g1=pb(v.graves),g2=pb(v.graves),m=new Float32Array(s.length);
    for(let i=0;i<s.length;i++){let x=s[i];if(filtros){for(const f of B)x=f(x);if(v.graves>0){x-=g1(x);x-=g2(x)}}if(v.robot>0)x*=Math.sin(2*Math.PI*v.robot*i/FS);m[i]=x}
    const o=[];for(let p=0;p<m.length-1;p+=v.velocidad){const i=p|0,r=p-i;o.push(m[i]*(1-r)+m[i+1]*r)}return Float32Array.from(o)}
  function gan(f,v){const w=2*Math.PI*f/FS,H=c=>{const r=Math.exp(-2*Math.PI*c/FS),a=1-r,re=1-r*Math.cos(w),im=r*Math.sin(w),d=re*re+im*im;return[a*re/d,-a*im/d]};
    const l=H(v.agudos),g=H(v.graves);let k=(l[0]**2+l[1]**2)**2;if(v.graves>0)k*=(1-g[0])**2+g[1]**2;return k}
  function esp(s){const N=2048,re=new Float64Array(N),im=new Float64Array(N),o=Math.max(0,(s.length-N)>>1);
    for(let i=0;i<N;i++){let r=0;for(let b=0;b<11;b++)r|=(i>>b&1)<<(10-b);re[r]=(s[o+i]||0)*(.5-.5*Math.cos(2*Math.PI*i/N))}
    for(let L=2;L<=N;L*=2)for(let i=0;i<N;i+=L)for(let j=0;j<L/2;j++){const t=-2*Math.PI*j/L,c=Math.cos(t),d=Math.sin(t),p=i+j,q=p+L/2,x=re[q]*c-im[q]*d,y=re[q]*d+im[q]*c;re[q]=re[p]-x;im[q]=im[p]-y;re[p]+=x;im[p]+=y}
    return Array.from({length:N/2},(_,i)=>Math.hypot(re[i],im[i])/(N/4))}
  const fuentes={
    voz(){const n=FS*1.4|0,o=new Float32Array(n),V=[[800,1200,2600],[450,1900,2600],[480,850,2500]],e=[[0,0],[0,0],[0,0]];let ph=0;
      for(let i=0;i<n;i++){const t=i/n,k=Math.min(1.999,t*2),q=k|0,z=Math.min(1,Math.max(0,(k-q-.6)/.4)),f0=125+18*Math.sin(t*5);ph+=f0/FS;let x=0;if(ph>=1){ph-=1;x=1}x+=(Math.random()-.5)*.02;let y=0;
        for(let j=0;j<3;j++){const f=V[q][j]*(1-z)+V[Math.min(2,q+1)][j]*z,r=Math.exp(-Math.PI*(80+j*50)/FS),a=[x+2*r*Math.cos(2*Math.PI*f/FS)*e[j][0]-r*r*e[j][1],e[j][0]];y+=a[0]*[.5,.35,.3][j];e[j]=a}
        o[i]=y*Math.min(1,t*25,(1-t)*12)}return norm(o)},
    ruido(){return norm(Float32Array.from({length:FS},()=>Math.random()*2-1))},
    pitido(){return Float32Array.from({length:FS},(_,i)=>.7*Math.sin(2*Math.PI*6000*i/FS)*Math.min(1,i/400,(FS-i)/400))}};
  function norm(o){let m=0;for(const x of o)m=Math.max(m,Math.abs(x));return o.map(x=>x/m*.8)}
  return{FS,voz,gan,esp,fuentes}})();
window.VOCES={ardilla:['Ardilla',{velocidad:1.7,graves:100,agudos:4500,robot:0},'Quita los agudos que no van a caber y acelera 1,7 veces: todo el sonido se corre hacia la derecha.'],
normal:['Normal',{velocidad:1,graves:0,agudos:7900,robot:0},'Casi sin cambios. Sirve para comparar.'],
monstruo:['Monstruo',{velocidad:.65,graves:0,agudos:2500,robot:0},'Paso bajo para oscurecer la voz y después la frena: todo se corre hacia la izquierda.'],
radio:['Radio',{velocidad:1,graves:600,agudos:2600,robot:0},'Paso alto y paso bajo a la vez: manda la banda del medio, como en un teléfono antiguo.'],
robot:['Robot',{velocidad:1,graves:150,agudos:5000,robot:70},'Además de filtrar, multiplica la voz por una onda de 70 Hz. Cada frecuencia se parte en dos: una 70 Hz más arriba y otra 70 Hz más abajo.']};
window.LAB=(caja,mem)=>{
  const q=s=>caja.querySelector(s),R=[['velocidad','Velocidad',.5,2,.05],['graves','Quitar graves por debajo de',0,3000,50],['agudos','Quitar agudos por encima de',300,7900,100],['robot','Onda de robot',0,150,5]];
  let e=Object.assign({f:'voz',k:'ardilla',on:true,v:{...VOCES.ardilla[1]}},mem.get('lab',null)),src,out,ac,nodo;
  caja.innerHTML=`<div class="ch" id="lab-v" role="group" aria-label="Voz">${Object.entries(VOCES).map(([k,v])=>`<button data-k="${k}">${v[0]}</button>`).join('')}</div>
  <p id="lab-d"></p><div class="lg"><div><canvas id="lab-e" role="img" aria-label="Frecuencias antes y después"></canvas><p class="mut"><b class="q g"></b>antes <b class="q o"></b>después <b class="q c"></b>lo que deja pasar el filtro</p><canvas id="lab-o" role="img" aria-label="Forma de la onda antes y después"></canvas><p class="mut">La misma onda vista muy de cerca: 12 milésimas de segundo.</p></div>
  <div class="ped"><label for="lab-f" style="margin-top:0">Sonido de prueba</label><select id="lab-f"><option value="voz">Voz sintética</option><option value="ruido">Ruido: todas las frecuencias</option><option value="pitido">Pitido de 6000 Hz</option></select>
  ${R.map(r=>`<label for="lab-${r[0]}">${r[1]}: <output id="lab-${r[0]}-t"></output></label><input type="range" id="lab-${r[0]}" min="${r[2]}" max="${r[3]}" step="${r[4]}">`).join('')}
  <label class="tk"><input type="checkbox" id="lab-on"> Filtros encendidos</label><div class="row"><button class="b" id="lab-1">Oír antes</button><button class="b p" id="lab-2">Oír después</button></div><p id="lab-s" class="mut" role="status"></p></div></div>
  <p>Tu voz, lista para pegar en la lista <code>voces</code> del código:</p><p><code id="lab-c"></code></p>`;
  const txt={velocidad:x=>x.toFixed(2).replace('.',',')+' ×',graves:x=>x?x+' Hz':'nada',agudos:x=>x+' Hz',robot:x=>x?x+' Hz':'apagada'};
  const lienzo=(id,h)=>{const c=q(id),w=c.clientWidth,d=Math.min(2,devicePixelRatio||1);c.style.height=h+'px';c.width=w*d;c.height=h*d;const g=c.getContext('2d');g.scale(d,d);g.font='13px Rubik,sans-serif';return[g,w,h]};
  function dibuja(){
    if(!caja.isConnected||!q('#lab-e').clientWidth)return;
    {const[g,w,h]=lienzo('#lab-e',230),A=DSP.esp(src),B=DSP.esp(out),ref=Math.max(...A),X=f=>f/8000*w,Y=v=>12+Math.min(1,Math.max(0,-20*Math.log10(v+1e-9)/45))*(h-40);
      g.fillStyle='#c9bbb0';g.strokeStyle='#4a3d35';for(let f=1000;f<8000;f+=1000){g.beginPath();g.moveTo(X(f),8);g.lineTo(X(f),h-24);g.stroke();if(w>420||f%2000===0){g.textAlign='center';g.fillText(f/1000+' kHz',X(f),h-7)}}
      const tr=(S,c,fill)=>{g.beginPath();g.moveTo(0,h-28);for(let i=1;i<1024;i++)g.lineTo(X(i*7.8125),Y(Math.max(S[i-1],S[i],S[i+1]||0)/ref));g.lineTo(w,h-28);if(fill){g.fillStyle=c;g.fill()}else{g.strokeStyle=c;g.lineWidth=2;g.stroke()}};
      tr(A,'#75675d',1);tr(B,'#ff6b1f');if(e.on){g.beginPath();g.setLineDash([6,5]);g.strokeStyle='#19d3c5';for(let x=0;x<=w;x+=3)g.lineTo(x,Y(DSP.gan(Math.max(5,x/w*8000),e.v)));g.stroke()}}
    {const[g,w,h]=lienzo('#lab-o',130),n=192,tr=(s,c,z)=>{const o=s.length>>1;let m=.05;for(let i=0;i<n;i++)m=Math.max(m,Math.abs(s[o+i]));g.beginPath();for(let i=0;i<n;i++)g.lineTo(i/(n-1)*w,h/2-s[o+i]/m*h*.42);g.strokeStyle=c;g.lineWidth=z;g.stroke()};tr(src,'#8f8076',1.5);tr(out,'#ff6b1f',2.5)}
  }
  function pon(nueva){if(nueva||!src)src=DSP.fuentes[e.f]();out=DSP.voz(src,e.v,e.on);
    for(const r of R){q('#lab-'+r[0]).value=e.v[r[0]];q(`#lab-${r[0]}-t`).textContent=txt[r[0]](e.v[r[0]])}
    q('#lab-f').value=e.f;q('#lab-on').checked=e.on;caja.querySelectorAll('#lab-v button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===e.k));
    q('#lab-d').textContent=e.k?VOCES[e.k][2]:'Esta voz es tuya: estás cambiando los números a mano.';
    q('#lab-c').textContent=`{"MI VOZ", ${e.v.velocidad.toFixed(2)}, ${e.v.graves}, ${e.v.agudos}, ${e.v.robot}, TFT_CYAN},`;mem.set('lab',e);dibuja()}
  async function oir(s){try{ac=ac||new AudioContext();await ac.resume();if(nodo)nodo.stop();const b=ac.createBuffer(1,s.length,DSP.FS);b.copyToChannel(s,0);nodo=ac.createBufferSource();nodo.buffer=b;const g=ac.createGain();g.gain.value=e.f==='voz'?.8:.2;nodo.connect(g).connect(ac.destination);nodo.start();q('#lab-s').textContent=''}catch(x){q('#lab-s').textContent='Este navegador no deja reproducir sonido aquí.'}}
  caja.addEventListener('click',x=>{const b=x.target.closest('button');if(!b)return;if(b.dataset.k){e.k=b.dataset.k;e.v={...VOCES[e.k][1]};pon()}else oir(b.id==='lab-1'?src:out)});
  caja.addEventListener('input',x=>{const i=x.target.id.slice(4);if(i==='f'){e.f=x.target.value;pon(1)}else if(i==='on'){e.on=x.target.checked;pon()}else if(i in e.v){e.v[i]=+x.target.value;e.k='';pon()}});
  const rl=new ResizeObserver(dibuja);rl.observe(caja);pon(1);
};
