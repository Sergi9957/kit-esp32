/* Preparador de fotos: recorta a 320 x 240 y las mete en un ZIP, todo dentro del navegador */
window.FOTOS=(caja,guardar)=>{
  caja.innerHTML=`<div class="ped" style="max-width:520px"><label for="ft-f" style="margin-top:0">Elige tus fotos (hasta 200)</label><input type="file" id="ft-f" accept="image/*" multiple><label class="tk"><input type="checkbox" id="ft-r" checked> Recortar para llenar la pantalla</label></div><div class="mini" id="ft-m"></div><div class="row"><button class="b p" id="ft-b" disabled>Descargar fotos para la placa</button></div><p id="ft-s" class="mut" role="status">Las fotos no salen de tu ordenador.</p>`;
  const q=s=>caja.querySelector(s);let L=[],F=[],turno=0;
  async function hacer(){const yo=++turno,n=[];q('#ft-m').textContent='';q('#ft-b').disabled=true;let mal=0;
    for(const f of F){q('#ft-s').textContent=`Preparando ${n.length+mal+1} de ${F.length}…`;try{const im=await createImageBitmap(f),c=document.createElement('canvas'),g=c.getContext('2d'),R=q('#ft-r').checked,k=R?Math.max(320/im.width,240/im.height):Math.min(320/im.width,240/im.height);
        c.width=320;c.height=240;g.fillStyle='#000';g.fillRect(0,0,320,240);g.imageSmoothingQuality='high';g.drawImage(im,(320-im.width*k)/2,(240-im.height*k)/2,im.width*k,im.height*k);im.close();
        const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));if(yo!==turno)return;n.push(new Uint8Array(await b.arrayBuffer()));if(n.length<=12)q('#ft-m').append(c)}catch(e){mal++}}
    L=n;q('#ft-b').disabled=!L.length;q('#ft-s').textContent=(L.length?`${L.length} fotos listas.`:'')+(mal?` ${mal} no se han podido abrir: conviértelas antes a JPG.`:'')}
  const T=Uint32Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=i&1?i>>>1^0xEDB88320:i>>>1;return i}),crc=d=>{let c=-1;for(const x of d)c=T[(c^x)&255]^c>>>8;return~c>>>0};
  function zip(A){const P=[],C=[];let o=0;for(const[n,d]of A){const N=new TextEncoder().encode(n),h=(z)=>{const b=new DataView(new ArrayBuffer(z?46:30));b.setUint32(0,z?0x02014b50:0x04034b50,true);let p=4;if(z){b.setUint16(p,20,true);p+=2}b.setUint16(p,20,true);b.setUint16(p+8,0x5C21,true);b.setUint32(p+10,crc(d),true);b.setUint32(p+14,d.length,true);b.setUint32(p+18,d.length,true);b.setUint16(p+22,N.length,true);if(z)b.setUint32(42,o,true);return new Uint8Array(b.buffer)};C.push(h(1),N);P.push(h(0),N,d);o+=30+N.length+d.length}
    const s=C.reduce((a,x)=>a+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,A.length,true);e.setUint16(10,A.length,true);e.setUint32(12,s,true);e.setUint32(16,o,true);return new Blob([...P,...C,new Uint8Array(e.buffer)],{type:'application/zip'})}
  caja.addEventListener('change',e=>{if(e.target.id==='ft-f')F=[...e.target.files].slice(0,200);if(F.length)hacer()});
  q('#ft-b').addEventListener('click',()=>guardar('fotos_para_la_placa.zip',zip(L.map((d,i)=>[`fotos/foto_${String(i+1).padStart(3,'0')}.jpg`,d])),q('#ft-s')));
};
