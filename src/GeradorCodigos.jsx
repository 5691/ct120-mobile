import {useRef,useState} from 'react'
import bwipjs from 'bwip-js'
const formats=[['QR Code','qrcode'],['Data Matrix','datamatrix'],['Code 128','code128'],['GS1-128','gs1-128'],['EAN-13','ean13'],['EAN-8','ean8'],['EAN-14','itf14'],['UPC-A','upca'],['Code 39','code39'],['Code 93','code93'],['Interleaved 2 of 5','interleaved2of5'],['PDF417','pdf417']];
const digitosComVerificador = {ean13:13,ean8:8,itf14:14,upca:12}

function legendaNumerica(value,total) {
 if (!/^\d+$/.test(value) || value.length < total - 1 || value.length > total) return ''
 if (value.length === total) return value
 const soma = [...value].reverse().reduce((acc,d,i)=>acc+Number(d)*(i%2===0?3:1),0)
 return value + (10 - soma % 10) % 10
}

function renderizarCodigo(canvas,format,value,linear,{altura=12,largura=null,numeros=14}={}) {
 if(linear&&(!Number.isFinite(altura)||altura<2||altura>60))throw Error("Altura entre 2 e 60 mm.");
 if(linear&&largura!==null&&(!Number.isFinite(largura)||largura<5||largura>40))throw Error("Largura entre 5 e 40 mm.");
 if(linear&&(!Number.isFinite(numeros)||numeros<7||numeros>40))throw Error("Tamanho dos números entre 7 e 40 px.");
 const codigo = document.createElement('canvas')
 const legenda = legendaNumerica(value.trim(),digitosComVerificador[format] ?? 0)
 const alturaLegenda = legenda ? numeros+6 : 0
 for (const scale of linear ? [3,2,1] : [1]) {
  const op={
   bcid:format, text:value, scale, padding:10, backgroundcolor:'FFFFFF',
   includetext:linear&&!legenda, ...(linear?{height:altura,textsize:Math.max(1,numeros/scale)}:{}),
   ...(legenda?{paddingheight:1}:{}), ...(format==='itf14'?{showborder:false}:{})
  }
  bwipjs.toCanvas(codigo,op)
  if(linear&&largura!==null){
   const alvo=Math.round(largura*300/25.4)
   const unidades=codigo.width/scale
   const fator=Math.max(1,Math.floor(alvo/unidades))
   bwipjs.toCanvas(codigo,{...op,scaleX:fator,scaleY:scale})
  }
  if (codigo.width>480 || codigo.height+alturaLegenda>240) continue

  canvas.width=codigo.width
  canvas.height=codigo.height+alturaLegenda
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='white'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(codigo,0,0)
  if (legenda) {
   const pixels=ctx.getImageData(0,0,codigo.width,codigo.height).data
   let esquerda=codigo.width, direita=-1
   for(let y=0;y<codigo.height;y++) {
    for(let x=0;x<codigo.width;x++) {
     if(pixels[(y*codigo.width+x)*4]<128) {
      esquerda=Math.min(esquerda,x)
      direita=Math.max(direita,x)
     }
    }
   }
   if(direita<esquerda) throw Error('O código foi gerado sem barras.')
   const larguraBarras=direita+1-esquerda
   ctx.fillStyle='black'
   ctx.textBaseline='top'
   ctx.textAlign='left'
   ctx.font=Math.min(numeros,larguraBarras/legenda.length*1.25)+'px Arial'
   const primeiro=ctx.measureText(legenda[0])
   const ultimo=ctx.measureText(legenda.at(-1))
   const inicio=esquerda+primeiro.actualBoundingBoxLeft
   const fim=direita+1-ultimo.actualBoundingBoxRight
   const passo=(fim-inicio)/(legenda.length-1)
   for(const [i,digito] of [...legenda].entries()) {
    ctx.fillText(digito,inicio+i*passo,codigo.height)
   }
  }
  return
 }
 throw Error('Código excede 480 × 240 px.')
}

export default function GeradorCodigos({onCopy,onUse,onBack,disabled}) {
 const ref=useRef(null), picker=useRef(null), original=useRef(null);
 const [value,V]=useState(''),[format,F]=useState('qrcode'),[ready,R]=useState(false),[status,S]=useState(''),[scale,T]=useState(1);
 const [temPrevia,PP]=useState(false);
 const [altura,A]=useState('12'),[largura,L]=useState(''),[numeros,N]=useState('14');
 const linear=!['qrcode','datamatrix','pdf417'].includes(format);
 const btn={background:'#1035cf',color:'white',border:0,borderRadius:6,padding:'11px 5px',fontWeight:700,fontSize:12};
 const row={display:'flex',gap:5,flexWrap:'wrap'};
 const button=(label,fn,off=false)=><button type="button" style={{...btn,flex:1,opacity:off?.45:1}} disabled={off} onClick={fn}>{label}</button>;
 function resize(n){const o=original.current;if(!o)return;const c=ref.current;if(o.width*n>480||o.height*n>240){S('Limite de 480 × 240 px.');return}c.width=o.width*n;c.height=o.height*n;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(o,0,0,c.width,c.height);T(n);R(true);PP(true);S(`${c.width} × ${c.height} px | ${(c.width*25.4/300).toFixed(2)} mm de largura a 300 DPI`)}
 function generate(config=null){R(false);original.current=null;try{if(!value.trim())throw Error('Digite o conteúdo do código.');const c=document.createElement('canvas');renderizarCodigo(c,format,value,linear,config||{altura:Number(altura),largura:largura.trim()?Number(largura):null,numeros:Number(numeros)});original.current=c;resize(1)}catch(e){S(e.message)}}
 function otimizar(){if(!linear)return;L('');N('16');generate({altura:Number(altura),largura:null,numeros:16})}
 function mudarMedida(campo,setter,v){
  setter(v)
  if(!value.trim()||!temPrevia)return
  const a=campo==='altura'?v:altura,l=campo==='largura'?v:largura,n=campo==='numeros'?v:numeros
  const config={altura:Number(a),largura:l.trim()?Number(l):null,numeros:Number(n)}
  generate(config)
 }
 function clear(){V('');R(false);PP(false);T(1);S('');original.current=null}
 async function importar(e){const f=e.target.files?.[0];e.target.value='';if(!f)return;try{const u=URL.createObjectURL(f);try{const im=new Image();im.src=u;await im.decode();if(im.width>480||im.height>240)throw Error('BMP excede 480 × 240 px.');const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0);original.current=c;resize(1)}finally{URL.revokeObjectURL(u)}}catch(e){S(e.message)}}
 async function exportar(){try{const c=ref.current,w=c.width,h=c.height,stride=Math.ceil(w/32)*4,b=new Uint8Array(62+stride*h),v=new DataView(b.buffer),d=c.getContext('2d').getImageData(0,0,w,h).data;b[0]=66;b[1]=77;v.setUint32(2,b.length,true);v.setUint32(10,62,true);v.setUint32(14,40,true);v.setInt32(18,w,true);v.setInt32(22,h,true);v.setUint16(26,1,true);v.setUint16(28,1,true);v.setUint32(34,stride*h,true);v.setUint32(46,2,true);b.set([255,255,255,0],58);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4]>127)b[62+(h-1-y)*stride+(x>>3)]|=128>>(x%8);const f=new File([b],format+'.bmp',{type:'image/bmp'});if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return}const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}catch(e){if(e.name!=='AbortError')S(e.message)}}
 return <div style={{display:'flex',flexDirection:'column',gap:8}}><div style={{minHeight:150,background:'white',border:'1px solid #ccd5df',borderRadius:6,display:'flex',alignItems:'center',justifyContent:'center'}}><canvas ref={ref} style={{display:temPrevia?'block':'none',maxWidth:'100%',maxHeight:220,objectFit:'contain',imageRendering:'pixelated'}}/></div><textarea placeholder="Conteúdo do código" value={value} onChange={e=>{V(e.target.value);R(false);PP(false)}}/><select value={format} onChange={e=>{F(e.target.value);R(false);PP(false)}}>{formats.map(([label,id])=><option key={id} value={id}>{label}</option>)}</select><div style={row}>{button('GERAR CÓDIGO',()=>generate(),disabled)}{button('COPIAR',()=>{if(ready)onCopy(ref.current,format+'.bmp');else navigator.clipboard.writeText(value).catch(e=>S(e.message))},disabled)}{button('COLAR',async()=>{try{V(await navigator.clipboard.readText());R(false);PP(false)}catch(e){S(e.message)}},disabled)}{button('LIMPAR',clear)}</div><label>Escala do código: {scale}×<input type="range" min="1" max="8" step="1" value={scale} disabled={!ready} onChange={e=>resize(+e.target.value)} style={{width:'100%'}}/></label><div style={row}>{button('−',()=>resize(Math.max(1,scale-1)),!ready)}{button('ZERAR',()=>resize(1),!ready)}{button('+',()=>resize(scale+1),!ready)}</div>{linear&&<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))',gap:6,alignItems:'end'}}><label>Altura das barras (mm)<input type="number" min="2" max="60" step="0.1" value={altura} onChange={e=>mudarMedida('altura',A,e.target.value)} style={{width:'100%'}}/></label><label>Largura do código (mm)<input type="number" min="5" max="40" step="0.1" placeholder="Auto" value={largura} onChange={e=>mudarMedida('largura',L,e.target.value)} style={{width:'100%'}}/></label><label>Tamanho dos números (px)<input type="number" min="7" max="40" step="1" value={numeros} onChange={e=>mudarMedida('numeros',N,e.target.value)} style={{width:'100%'}}/></label>{button('OTIMIZAR DEFINIÇÃO',otimizar,disabled||!value.trim())}</div>}<input ref={picker} type="file"  accept=".bmp,image/bmp" hidden onChange={importar}/><div style={row}>{button('IMPORTAR BMP',()=>picker.current.click(),disabled)}{button('EXPORTAR BMP',exportar,!ready)}</div><div style={row}>{button('USAR NA ÁREA DE TRABALHO',()=>onUse(ref.current,format+'.bmp'),!ready||disabled)}{button('VOLTAR',onBack)}</div><small role="status">{status}</small></div>
}
