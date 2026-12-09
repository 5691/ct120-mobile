import {useRef,useState} from 'react'
import bwipjs from 'bwip-js'

const formats=[['QR Code','qrcode'],['Data Matrix','datamatrix'],['Code 128','code128'],['GS1-128','gs1-128'],['EAN-13','ean13'],['EAN-8','ean8'],['EAN-14','itf14'],['UPC-A','upca'],['Code 39','code39'],['Code 93','code93'],['Interleaved 2 of 5','interleaved2of5'],['PDF417','pdf417']]
const digitosComVerificador={ean13:13,ean8:8,itf14:14,upca:12}
const ehLinear=format=>!['qrcode','datamatrix','pdf417'].includes(format)
const numerosPadrao={fonte:'Arial',numeros:24,larguraTexto:100,espaco:0,posicao:0,alinhamento:'center',negrito:false}
const padrao={scale:0,altura:12,largura:null,compensacao:0,...numerosPadrao}
const limitar=(v,min,max)=>Math.max(min,Math.min(max,v))
const mm=v=>v.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})

function legendaNumerica(value,total){
 if(!/^\d+$/.test(value)||![total-1,total].includes(value.length))
  throw Error('Informe '+(total-1)+' dígitos (verificador automático) ou '+total+' dígitos completos.')
 const base=value.slice(0,total-1),soma=[...base].reverse().reduce((acc,d,i)=>acc+Number(d)*(i%2===0?3:1),0)
 const digito=(10-soma%10)%10
 if(value.length===total&&Number(value.at(-1))!==digito)throw Error('Dígito verificador inválido. O correto é '+digito+'.')
 return base+digito
}

function barrasNaLinha(data,w,y){
 const runs=[];let inicio=-1
 for(let x=0;x<=w;x++){
  const i=(y*w+x)*4,preto=x<w&&data[i+3]>127&&data[i]<128
  if(preto&&inicio<0)inicio=x
  if(!preto&&inicio>=0){runs.push([inicio,x]);inicio=-1}
 }
 return runs
}
function tornarMonocromatico(c){
 const x=c.getContext('2d'),im=x.getImageData(0,0,c.width,c.height),d=im.data
 for(let i=0;i<d.length;i+=4){const v=d[i+3]>127&&(.299*d[i]+.587*d[i+1]+.114*d[i+2])<128?0:255;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}
 x.putImageData(im,0,0)
}
function conferirDimensoes(w,h){
 if(w<1||h<1||w>1920||h>960)throw Error('Código excede 1920 × 960 px. Reduza as dimensões ou a escala.')
}

// Motor bwip-js do EXE: a compensação ocorre no raster de barras, antes da legenda.
function renderizarCodigo(canvas,format,value,a){
 const text=value.trim(),linear=ehLinear(format)
 if(!text)throw Error('Digite o conteúdo do código.')
 if(text.length>4096)throw Error('Conteúdo muito longo.')
 if(linear&&(!Number.isFinite(a.altura)||a.altura<2||a.altura>60))throw Error('Altura entre 2 e 60 mm.')
 if(linear&&a.largura!==null&&(!Number.isFinite(a.largura)||a.largura<5||a.largura>40))throw Error('Largura entre 5 e 40 mm.')
 const legenda=digitosComVerificador[format]?legendaNumerica(text,digitosComVerificador[format]):text
 const codigo=document.createElement('canvas')
 const op={bcid:format,text,scale:a.scale||1,padding:10,backgroundcolor:'FFFFFF',includetext:false,
  ...(linear?{scaleY:1,height:a.altura*300/72}:{}),...(digitosComVerificador[format]?{paddingheight:1}:{}),...(format==='itf14'?{showborder:false}:{})}
 // AUTO: escolhe a maior quantidade inteira de pontos por módulo que cabe
 // na CT120, sem aumentar a altura das barras junto com a escala horizontal.
 if(linear&&a.scale===0){
  for(const escala of [3,2,1]){
   bwipjs.toCanvas(codigo,{...op,scale:escala})
   if(a.largura!==null||codigo.width<=480)break
  }
 }else bwipjs.toCanvas(codigo,op)
 if(!linear){
  conferirDimensoes(codigo.width,codigo.height)
  canvas.width=codigo.width;canvas.height=codigo.height
  canvas.getContext('2d').drawImage(codigo,0,0)
  tornarMonocromatico(canvas)
  return {minimo:0,ajustado:false}
 }
 const w0=codigo.width,h0=codigo.height
 conferirDimensoes(w0,h0)
 const src=codigo.getContext('2d').getImageData(0,0,w0,h0).data
 const delta=limitar(Math.round(a.compensacao),-10,10)
 let minPx=1,left=w0,right=-1
 // Conservar cada barra/espaço em cada linha, inclusive as barras de guarda.
 const rows=[]
 for(let y=0;y<h0;y++){
  const runs=barrasNaLinha(src,w0,y);rows.push(runs)
  for(let i=0;i<runs.length;i++){
   const [l,r]=runs[i]
   minPx=Math.max(minPx,Math.ceil((1+Math.max(0,-delta))*w0/(r-l)))
   if(i+1<runs.length)minPx=Math.max(minPx,Math.ceil((1+Math.max(0,delta))*w0/(runs[i+1][0]-r)))
   else if(delta>0&&r<w0)minPx=Math.max(minPx,Math.ceil((1+delta)*w0/(w0-r)))
  }
 }
 if(!rows.some(r=>r.length))throw Error('Código sem barras.')
 const minMm=Math.max(5,Math.ceil(minPx*25.4/300*10)/10)
 const pedido=a.largura===null?w0:Math.round(a.largura*300/25.4)
 if(a.largura!==null&&minMm>40)throw Error('A compensação exige mais de 40 mm. Use AUTO ou diminua a compensação.')
 const w=Math.max(pedido,minPx)
 // A legenda começa abaixo do último pixel preto, não abaixo da margem do BWIP.
 // Barras de guarda e todos os pixels das barras são preservados.
 let fimBarras=h0
 while(fimBarras>0&&!rows[fimBarras-1].length)fimBarras--
 const barras=[]
 for(let y=0;y<fimBarras;y++){
  let ultimo=-1
  const linha=[]
  for(const [l0,r0] of rows[y]){
   const l=Math.round(l0*w/w0),r=Math.round(r0*w/w0)+delta
   if(l<=ultimo||r<=l||r>w)throw Error('Barras ou espaços muito finos. Aumente a largura.')
   linha.push([l,r]);ultimo=r
   left=Math.min(left,l);right=Math.max(right,r)
  }
  barras.push(linha)
 }
 // Rasteriza a fonte em uma grade 8x e calcula a cobertura real de cada ponto
 // de impressão. Não depende da interpolação do Safari para gerar o BMP.
 const linhasFonte=Math.ceil(a.numeros*2+8),ss=Math.max(4,Math.min(8,Math.floor(Math.sqrt(8000000/(w*linhasFonte)))))
 const hi=document.createElement('canvas');hi.width=w*ss;hi.height=linhasFonte*ss
 const hx=hi.getContext('2d',{willReadFrequently:true})
 hx.scale(ss,ss);hx.fillStyle='white';hx.fillRect(0,0,w,linhasFonte);hx.fillStyle='black'
 const fallback=a.fonte==='OCR-B'||a.fonte==='Courier New'?'monospace':'Arial, sans-serif'
 hx.font=(a.negrito||a.fonte==='Arial Black'?'bold ':'normal ')+a.numeros+'px "'+a.fonte+'", '+fallback
 hx.textBaseline='alphabetic';hx.textAlign='left'
 const chars=Array.from(legenda),widths=chars.map(ch=>hx.measureText(ch).width),gaps=widths.map(n=>Math.max(1-n,a.espaco))
 const natural=widths.reduce((n,v)=>n+v,0)+gaps.slice(0,-1).reduce((n,v)=>n+v,0)
 const fator=Math.min(a.larguraTexto/100,(right-left)/Math.max(1,natural)),total=natural*fator
 const x=a.alinhamento==='left'?left:a.alinhamento==='right'?right-total:(left+right-total)/2
 // Ajusta a posição dos caracteres à grade final sem modificar a largura das barras.
 hx.save();hx.scale(fator,1);let pos=0
 chars.forEach((ch,i)=>{hx.fillText(ch,Math.round(x+pos*fator)/fator,a.numeros+3);pos+=widths[i]+gaps[i]});hx.restore()
 const srcTexto=hx.getImageData(0,0,hi.width,hi.height).data
 let topoFonte=hi.height,baseFonte=-1
 for(let y=0;y<hi.height;y++){
  for(let x=0;x<hi.width;x++)if(srcTexto[4*(y*hi.width+x)]<200){
   topoFonte=Math.min(topoFonte,y);baseFonte=y;break
  }
 }
 if(baseFonte<topoFonte)throw Error('Números muito pequenos. Aumente a altura ou a largura dos números.')
 // A altura selecionada representa a altura efetiva dos números, em pontos de impressão.
 const alturaAlvo=Math.round(a.numeros),faixa=(baseFonte-topoFonte+1)/alturaAlvo
 const pontos=new Uint8Array(w*alturaAlvo)
 let topo=alturaAlvo,base=-1
 for(let y=0;y<alturaAlvo;y++){
  const ini=topoFonte+y*faixa,fim=topoFonte+(y+1)*faixa
  for(let x=0;x<w;x++){
   let tinta=0
   for(let sy=Math.floor(ini);sy<Math.ceil(fim);sy++){
    const peso=Math.max(0,Math.min(fim,sy+1)-Math.max(ini,sy))
    if(!peso||sy>=hi.height)continue
    for(let dx=0;dx<ss;dx++)tinta+=(255-srcTexto[4*(sy*hi.width+x*ss+dx)])*peso
   }
   if(tinta>=0.43*255*ss*faixa){pontos[y*w+x]=1;topo=Math.min(topo,y);base=Math.max(base,y)}
  }
 }
 if(base<topo)throw Error('Números muito pequenos. Aumente a altura ou a largura dos números.')
 const gap=Math.max(0,2+a.posicao),alturaTexto=base-topo+1
 const h=fimBarras+gap+alturaTexto+2
 conferirDimensoes(w,h)
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.fillStyle='black'
 for(let y=0;y<fimBarras;y++)for(const [l,r] of barras[y])ctx.fillRect(l,y,r-l,1)
 for(let y=topo;y<=base;y++)for(let x=0;x<w;x++)if(pontos[y*w+x])ctx.fillRect(x,fimBarras+gap+y-topo,1,1)
 // A tela usa uma prévia independente de alta definição; a impressão continua
 // no canvas monocromático original, com as mesmas medidas e posição.
 const prev=document.createElement('canvas')
 // Reserva fixa para o deslocamento: a prévia não muda de escala ao mover a legenda.
 // O espaço reservado existe apenas na tela, não no BMP.
 const alturaPrevia=fimBarras+2+60+alturaTexto+2
 const zoom=Math.max(1,Math.min(4,Math.floor(Math.sqrt(8000000/(w*alturaPrevia)))))
 prev.width=w*zoom;prev.height=alturaPrevia*zoom
 const px=prev.getContext('2d')
 px.fillStyle='white';px.fillRect(0,0,prev.width,prev.height)
 px.fillStyle='black';px.scale(zoom,zoom)
 for(let y=0;y<fimBarras;y++)for(const [l,r] of barras[y])px.fillRect(l,y,r-l,1)
 px.imageSmoothingEnabled=true;px.imageSmoothingQuality='high'
 px.drawImage(hi,0,topoFonte+topo*faixa,hi.width,alturaTexto*faixa,0,fimBarras+gap,w,alturaTexto)
 return {minimo:minMm,ajustado:w>pedido,larguraReal:w*25.4/300,preview:prev}
}

function bmpMonocromatico(c){
 const w=c.width,h=c.height,stride=Math.ceil(w/32)*4,b=new Uint8Array(62+stride*h),v=new DataView(b.buffer),d=c.getContext('2d').getImageData(0,0,w,h).data
 b[0]=66;b[1]=77;v.setUint32(2,b.length,true);v.setUint32(10,62,true);v.setUint32(14,40,true);v.setInt32(18,w,true);v.setInt32(22,h,true);v.setUint16(26,1,true);v.setUint16(28,1,true);v.setUint32(34,stride*h,true);v.setInt32(38,11811,true);v.setInt32(42,11811,true);v.setUint32(46,2,true)
 b.set([255,255,255,0],58)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4]>127)b[62+(h-1-y)*stride+(x>>3)]|=128>>(x%8)
 return b
}

export default function GeradorCodigos({onCopy,onUse,onBack,disabled}){
 const ref=useRef(null),previewRef=useRef(null),picker=useRef(null),original=useRef(null),configRef=useRef({...padrao}),gerado=useRef(false),importToken=useRef(0),medidas=useRef({minimo:0,larguraReal:0})
 const [value,V]=useState(''),[format,F]=useState('qrcode'),[ready,R]=useState(false),[status,S]=useState(''),[temPrevia,PP]=useState(false),[erro,E]=useState(false)
 const [config,C]=useState({...padrao}),[aba,T]=useState('codigo'),[minimo,M]=useState(0),[aplicavel,U]=useState(false),[importado,I]=useState(false)
 const linear=ehLinear(format)&&!importado
 const nome=()=>original.current?.nome||format+'.bmp'
 const azul='#1035cf'
 const btn={background:azul,color:'white',border:0,borderRadius:6,padding:'10px 6px',fontWeight:700,fontSize:12,minHeight:38,touchAction:'manipulation',boxSizing:'border-box'}
 const row={display:'flex',gap:5,flexWrap:'wrap',alignItems:'stretch'}
 const button=(label,fn,off=false,extra={})=><button type="button" style={{...btn,flex:1,minWidth:0,opacity:off?.45:1,...extra}} disabled={off} onClick={fn}>{label}</button>
 const label={fontSize:12,fontWeight:600,color:azul}
 const selectStyle={width:'100%',minHeight:38,boxSizing:'border-box',fontSize:16}
 const updateConfig=a=>{configRef.current=a;C(a)}
 function invalidar(msg='Gere o código para visualizar.'){
  importToken.current++;gerado.current=false;original.current=null;medidas.current={minimo:0,larguraReal:0};M(0);R(false);PP(false);U(false);I(false);E(false);S(msg)
 }
 function publicar(c,medida={}){
  const dest=ref.current
  dest.width=c.width;dest.height=c.height;dest.getContext('2d').drawImage(c,0,0)
  const tela=previewRef.current,imagem=medida.preview||c
  tela.width=imagem.width;tela.height=imagem.height;tela.getContext('2d').drawImage(imagem,0,0)
  const ok=c.width<=480&&c.height<=240
  U(ok);R(true);PP(true);E(false)
  medidas.current={minimo:medida.minimo||0,larguraReal:c.width*25.4/300};M(medida.minimo||0)
  S((medida.ajustado?'Largura ajustada ao mínimo seguro de pixels. ':'')+c.width+' × '+c.height+' px | '+(c.width*25.4/300).toFixed(2)+' mm a 300 DPI'+(!ok?' • somente exportação (limite de envio: 480 × 240 px)':''))
 }
 function gerar(a=configRef.current){
  R(false);U(false)
  try{
   const c=document.createElement('canvas')
   if(original.current){
    const o=original.current.canvas,w=o.width*(a.scale||1),h=o.height*(a.scale||1)
    conferirDimensoes(w,h);c.width=w;c.height=h
    const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(o,0,0,w,h);tornarMonocromatico(c);publicar(c)
   }else{
    const result=renderizarCodigo(c,format,value,a)
    if(result.ajustado&&a.largura!==null){const nova=Math.max(result.minimo,Math.ceil(result.larguraReal*10)/10);if(nova<=40)updateConfig({...a,largura:nova})}
    publicar(c,result)
   }
  }catch(e){E(true);S((e.message||String(e))+' • Ajuste antes de aplicar.')}
 }
 function mudar(changes){
  const a={...configRef.current,...changes};updateConfig(a)
  if(gerado.current||original.current)gerar(a)
 }
 function generate(){
  importToken.current++;original.current=null;I(false);gerado.current=true;gerar()
 }
 function clear(){V('');updateConfig({...padrao});T('codigo');invalidar('')}
 function step(titulo,field,min,max,passo=1,opts={}){
  const v=config[field],display=opts.format?opts.format(v):String(v)
  function deslocar(sinal){
   let atual=configRef.current[field]
   if(atual===null)atual=medidas.current.larguraReal||5
   const baseMin=field==='largura'?Math.min(max,Math.max(min,medidas.current.minimo)):min
   mudar({[field]:limitar(Math.round((atual+sinal*passo)*10)/10,baseMin,max)})
  }
  return <div style={{marginBottom:5}}><div style={label}>{titulo}</div><div style={{display:'flex',alignItems:'center',gap:6,marginTop:3}}>
    <button type="button" aria-label={'Diminuir '+titulo} disabled={disabled} style={{...btn,width:46,fontSize:18,flexShrink:0}} onClick={()=>deslocar(-1)}>−</button>
    <output style={{flex:1,minWidth:0,textAlign:'center',padding:'8px 4px',color:azul,fontWeight:700,border:'1px solid #d5ddec',borderRadius:6}}>{display}</output>
    <button type="button" aria-label={'Aumentar '+titulo} disabled={disabled} style={{...btn,width:46,fontSize:18,flexShrink:0}} onClick={()=>deslocar(1)}>+</button>
    {Object.prototype.hasOwnProperty.call(opts,'reset')&&button(opts.reset===null?'AUTO':'ZERAR',()=>mudar({[field]:opts.reset}),disabled,{flex:'0 0 64px',fontSize:11})}
  </div></div>
 }
 async function importar(e){
  const f=e.target.files?.[0];e.target.value='';if(!f)return
  const token=++importToken.current
  try{
   if(f.size>10485760)throw Error('BMP maior que 10 MB.')
   const header=new Uint8Array(await f.slice(0,2).arrayBuffer())
   if(header[0]!==66||header[1]!==77)throw Error('Arquivo BMP inválido.')
   const u=URL.createObjectURL(f)
   try{
    const im=new Image();im.src=u;await im.decode()
    if(token!==importToken.current)return
    conferirDimensoes(im.width,im.height)
    const c=document.createElement('canvas');c.width=im.width;c.height=im.height
    const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0);tornarMonocromatico(c)
    gerado.current=false;original.current={canvas:c,nome:f.name};I(true);T('codigo');updateConfig({...padrao});gerar(padrao)
   }finally{URL.revokeObjectURL(u)}
  }catch(e){if(token===importToken.current){E(true);S(e.message)}}
 }
 async function exportar(){
  if(!ready)return
  try{
   const f=new File([bmpMonocromatico(ref.current)],nome(),{type:'image/bmp'})
   if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return}
   const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)
  }catch(e){if(e.name!=='AbortError'){E(true);S(e.message)}}
 }
 function trocarFormato(v){F(v);T('codigo');invalidar()}
 const trocarAba=id=>T(id==='numeros'&&!linear?'barras':id)
 const panelStyle={maxHeight:'clamp(120px, calc(100dvh - 460px), 300px)',overflowY:'auto',overflowX:'hidden',minWidth:0,overscrollBehavior:'contain',padding:'2px 1px'}
 return <div style={{display:'flex',flexDirection:'column',gap:6,minWidth:0}}>
  <div style={{background:'white',display:'flex',flexDirection:'column',gap:5}}>
   <div style={{height:'clamp(100px, 22vh, 180px)',background:'white',border:'1px solid #ccd5df',borderRadius:6,display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
    <canvas ref={ref} style={{display:'none'}}/>
    <canvas ref={previewRef} aria-label="Prévia do código" style={{display:temPrevia?'block':'none',width:'auto',height:'auto',maxWidth:'100%',maxHeight:'100%',objectFit:'contain',imageRendering:linear?'auto':'pixelated'}}/>
   </div>
   <div role="tablist" aria-label="Ajustes do código" style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:5}}>
    {[['codigo','CÓDIGO'],['barras','BARRAS'],['numeros','NÚMEROS']].map(([id,n])=><button key={id} type="button" role="tab" aria-selected={aba===id} disabled={id==='numeros'&&!linear} onClick={()=>trocarAba(id)} style={{...btn,background:aba===id?azul:'#e9eefb',color:aba===id?'white':azul,opacity:id==='numeros'&&!linear?.45:1}}>{n}</button>)}
   </div>
  </div>
  <div role="tabpanel" style={panelStyle}>
   {aba==='codigo'&&<div style={{display:'flex',flexDirection:'column',gap:5}}>
    <label style={label}>Formato do código<select value={format} disabled={disabled} onChange={e=>trocarFormato(e.target.value)} style={selectStyle}>{formats.map(([n,id])=><option key={id} value={id}>{n}</option>)}</select></label>
    <textarea placeholder="Conteúdo do código" aria-label="Conteúdo do código" value={value} disabled={disabled} onChange={e=>{V(e.target.value);invalidar()}} style={{width:'100%',minHeight:65,boxSizing:'border-box',fontSize:16}}/>
    <div style={row}>{button('GERAR CÓDIGO',generate,disabled)}{button('COPIAR',()=>{if(ready){if(aplicavel)onCopy(ref.current,nome());else S('Código acima de 480 × 240 px. Exporte o BMP ou reduza as dimensões.')}else if(!gerado.current&&!original.current)navigator.clipboard.writeText(value).catch(e=>S(e.message))},disabled||(!ready&&(gerado.current||!!original.current)))}</div>
    <div style={row}>{button('COLAR',async()=>{try{const v=await navigator.clipboard.readText();V(v);invalidar()}catch(e){S(e.message)}},disabled)}{button('LIMPAR',clear,disabled)}</div>
    <input ref={picker} type="file" accept=".bmp,image/bmp,image/x-ms-bmp" hidden onChange={importar}/>
    <div style={row}>{button('IMPORTAR BMP',()=>picker.current.click(),disabled)}{button('EXPORTAR BMP',exportar,!ready||disabled)}</div>
   </div>}
   {aba==='barras'&&<div>
    {step('Escala do código','scale',0,4,1,{format:n=>n===0?'Auto':n+'×',reset:0})}
    {linear&&<>
     {step('Altura das barras (mm)','altura',2,60,.1,{format:n=>mm(n)+' mm'})}
     {step('Largura do código (mm)','largura',5,40,.1,{format:n=>n===null?'Auto':mm(n)+' mm',reset:null})}
     {minimo>0&&<small style={{color:azul}}>Mínimo nesta configuração: {mm(minimo)} mm</small>}
     {step('Compensação das barras (px)','compensacao',-10,10,1,{format:n=>(n>0?'+':'')+n+' px',reset:0})}
     <small style={{color:azul}}>Passo de 1 px • 300 DPI.</small>
     <div style={{...row,marginTop:5}}>{button('RESTAURAR PADRÃO',()=>mudar({...padrao}),disabled)}{button('OTIMIZAR DEFINIÇÃO',()=>mudar({scale:0,largura:null,numeros:numerosPadrao.numeros}),disabled)}</div>
    </>}
   </div>}
   {aba==='numeros'&&linear&&<div>
    <label style={label}>Fonte<select value={config.fonte} disabled={disabled} onChange={e=>mudar({fonte:e.target.value})} style={selectStyle}>{['Arial','Arial Black','OCR-B','Courier New','Verdana'].map(n=><option key={n}>{n}</option>)}</select></label>
    {step('Altura dos números (px)','numeros',7,80)}
    {step('Largura dos números (%)','larguraTexto',25,250)}
    {step('Espaçamento (px)','espaco',-3,20)}
    {step('Posição vertical (px)','posicao',-2,60,1,{reset:0})}
    <label style={label}>Alinhamento<select value={config.alinhamento} disabled={disabled} onChange={e=>mudar({alinhamento:e.target.value})} style={selectStyle}><option value="center">Centro</option><option value="left">Esquerda</option><option value="right">Direita</option></select></label>
    <label style={{display:'flex',alignItems:'center',padding:'7px 0',gap:6,fontSize:14}}><input type="checkbox" checked={config.negrito} disabled={disabled} onChange={e=>mudar({negrito:e.target.checked})}/>Negrito</label>
    <div style={row}>{button('RESTAURAR NÚMEROS',()=>mudar(numerosPadrao),disabled)}</div>
   </div>}
  </div>
  {temPrevia&&linear&&<small style={{color:'#52647c'}}>Prévia em alta definição • BMP de impressão em 300 DPI.</small>}
  <small role="status" style={{color:erro?'#b91c1c':azul,minHeight:15,lineHeight:1.3}}>{status}</small>
  <div style={{...row,flexWrap:'nowrap'}}>{button('USAR NA ÁREA DE TRABALHO',()=>onUse(ref.current,nome()),!ready||!aplicavel||disabled,{flex:3})}{button('VOLTAR',onBack,false,{flex:1})}</div>
 </div>
}
