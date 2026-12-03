import EditorDesenhoPRO from './EditorDesenhoPRO';
import {Capacitor} from '@capacitor/core';
import {Directory, Filesystem} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';
import {useEffect,useRef,useState} from 'react';

function EditorImagemLegado({onBitmap,encodeBitmap,onSelectBmp,preview,disabled,imagemParaEditar,onEditStart,universalAction,onUniversalAction,universalTabs,onUniversalClose}){
const source=useRef(null), loadId=useRef(0), ref=useRef(null), original=useRef(null), history=useRef([]), future=useRef([]), drawing=useRef(false);const [open,S]=useState(false),[status,T]=useState(''),[pen,P]=useState(false),[size,Z]=useState(3),[zoom,Q]=useState(1),[mode,M]=useState('normal'),[brightness,B]=useState(0),[contrast,C]=useState(0),[sharp,H]=useState(0);
const [manual,setManual]=useState(false);
 const direct=universalAction==='image'; const [imageTool,setImageTool]=useState('Modo');
 const [overlayText,setOverlayText]=useState(''),[overlaySize,setOverlaySize]=useState(24);
 const [drawPanel,setDrawPanel]=useState('lapis');
 const chooseDraw=(tool)=>{finishPoly();setSelectionMode(tool==='select');setNavigating(false);P(true);E(['borracha','bucketWhite'].includes(tool));if(tool!=='select')setManualTool(tool);};
const [savedBmp,setSavedBmp]=useState(null);
const [savingBmp,setSavingBmp]=useState(false);
const savingBmpRef=useRef(false);
const [manualTool,setManualTool]=useState('lapis');
const [navigating,setNavigating]=useState(false);
const shapeStart=useRef(null);
 const poly=useRef(null), dragNode=useRef(-1), objects=useRef([]), vectorBase=useRef(null), moveObject=useRef(null);
 const [selectionMode,setSelectionMode]=useState(false);
 const [more,setMore]=useState(false),[grid,setGrid]=useState(false),[snapGrid,setSnapGrid]=useState(false),[multi,setMulti]=useState(false),[marked,setMarked]=useState([]);
 const groupId=useRef(0);
 function pathObject(c,o){c.beginPath();const p=o.points;if(!p.length)return;c.moveTo(...p[0]);if(o.curve&&p.length===4)c.bezierCurveTo(...p[1],...p[2],...p[3]);else p.slice(1).forEach(v=>c.lineTo(...v));if(o.closed)c.closePath();}
 function members(){const o=poly.current;return !o?[]:o.group?objects.current.filter(v=>v.group===o.group):[o];}
 function centerObject(axis){const a=members();if(!a.length)return;recordHistory();const v=a.flatMap(o=>o.points.map(p=>p[axis]));const d=(axis?ref.current.height:ref.current.width)/2-(Math.min(...v)+Math.max(...v))/2;a.forEach(o=>o.points=o.points.map(p=>p.map((x,i)=>x+(i===axis?d:0))));renderPoly();}
 function layer(front){const a=members();if(!a.length)return;recordHistory();const b=objects.current.filter(o=>!a.includes(o));objects.current=front?[...b,...a]:[...a,...b];renderPoly();}
 function groupObjects(){const a=objects.current.filter((o,i)=>marked.includes(i));if(a.length<2)return;recordHistory();const id=++groupId.current;const old=new Set(a.map(o=>o.group).filter(Boolean));objects.current.forEach(o=>{if(a.includes(o)||old.has(o.group))o.group=id;});setMarked([]);setMulti(false);poly.current=a[0];renderPoly();}
 function ungroup(){const a=members();if(!a.length)return;recordHistory();a.forEach(o=>delete o.group);renderPoly();}
 async function saveProject(){try{const d=vectorBase.current||snap();const name=prompt('Nome do projeto','desenho');if(!name)return;const filename=name.replace(/[^a-zA-Z0-9 _-]/g,'_')+'.ctdraw.json';const data=JSON.stringify({version:1,width:d.width,height:d.height,pixels:Array.from(d.data),objects:cloneObjects()});if(Capacitor.isNativePlatform()){const {uri}=await Filesystem.writeFile({path:filename,data,encoding:'utf8',directory:Directory.Cache});await Share.share({files:[uri]});}else{const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}}catch(e){setError('Erro ao salvar projeto: '+e.message);}}
 async function openProject(e){const f=e.target.files?.[0];e.target.value='';if(!f)return;try{if(f.size>20000000)throw Error('Arquivo muito grande');const d=JSON.parse(await f.text());if(d.version!==1||!Number.isInteger(d.width)||!Number.isInteger(d.height)||d.width<1||d.width>1000||d.height<1||d.height>480||!Array.isArray(d.pixels)||d.pixels.length!==d.width*d.height*4||!Array.isArray(d.objects)||d.objects.length>1000)throw Error('Projeto inválido');const a=d.objects.map(o=>{if(!Array.isArray(o.points)||o.points.length>10000||!o.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))||!Number.isFinite(o.size)||o.size<1||o.size>20)throw Error('Objeto inválido');return {points:o.points,size:o.size,closed:!!o.closed,filled:!!o.filled,curve:!!o.curve,group:Number.isSafeInteger(o.group)?o.group:undefined};});const base=new ImageData(new Uint8ClampedArray(d.pixels),d.width,d.height);recordHistory();finishPoly();put(base);vectorBase.current=base;objects.current=a;groupId.current=Math.max(groupId.current,0,...a.map(o=>o.group||0));setSelectionMode(true);setMarked([]);renderPoly();setError('');}catch(e){setError('Erro ao abrir projeto: '+e.message);}}
 function importSvg(e){const f=e.target.files?.[0];e.target.value='';if(!f)return;const url=URL.createObjectURL(f),img=new Image();img.onload=()=>{try{const c=ref.current;if(!img.width||!img.height)throw Error('SVG vazio');save();const k=Math.min(c.width/img.width,c.height/img.height,1);ctx().drawImage(img,(c.width-img.width*k)/2,(c.height-img.height*k)/2,img.width*k,img.height*k);commitPreview(snap());filter('normal',0,0,0);}catch(e){setError('Erro SVG: '+e.message);}finally{URL.revokeObjectURL(url);}};img.onerror=()=>{URL.revokeObjectURL(url);setError('SVG inválido');};img.src=url;}

 const [nodes,setNodes]=useState([]), [objectCount,setObjectCount]=useState(0), [selected,setSelected]=useState(-1);
 const cloneObjects=()=>objects.current.map(o=>({...o,points:o.points.map(p=>[...p])}));
 function renderPoly(){
   if(vectorBase.current){const c=ctx();c.putImageData(vectorBase.current,0,0);c.save();c.strokeStyle='black';c.fillStyle='black';c.lineJoin='round';c.lineCap='round';
   for(const p of objects.current){if(p.points.length<2)continue;c.lineWidth=p.size;pathObject(c,p);if(p.filled)c.fill();c.stroke();}c.restore();}
   setNodes(poly.current?.points.map(v=>[...v])||[]);setObjectCount(objects.current.length);setSelected(objects.current.indexOf(poly.current));commitPreview(snap());report();
 }
 function finishPoly(){setMarked([]);poly.current=null;dragNode.current=-1;moveObject.current=null;setNodes([]);setSelected(-1);}
 function flattenPoly(){finishPoly();objects.current=[];vectorBase.current=null;setObjectCount(0);}
 function selectObject(i){poly.current=objects.current[i]||null;dragNode.current=-1;renderPoly();}
 function hitObject(o,p,r,c){
 const x=ctx();x.save();pathObject(x,o);x.lineWidth=o.size+20*c.width/r.width;const hit=x.isPointInStroke(...p)||(o.closed&&x.isPointInPath(...p));x.restore();return hit;
 }
 function adjustObject(scale,angle){const o=poly.current;if(!o)return;recordHistory();const xs=o.points.map(p=>p[0]),ys=o.points.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2; o.points=o.points.map(([x,y])=>[cx+scale*((x-cx)*Math.cos(angle)-(y-cy)*Math.sin(angle)),cy+scale*((x-cx)*Math.sin(angle)+(y-cy)*Math.cos(angle))]);renderPoly();}
 function polyDown(e){
   const c=ref.current,r=c.getBoundingClientRect();const p=point(e).map((v,i)=>Math.max(0,Math.min(i?c.height-1:c.width-1,v)));
   if(selectionMode){
 const o=poly.current;const hit=o?.points.findIndex(([x,y],i)=>(o.points.length!==64||i%8===0)&&Math.hypot((x-p[0])*r.width/c.width,(y-p[1])*r.height/c.height)<12)??-1;
 if(hit>=0){recordHistory();dragNode.current=hit;e.currentTarget.setPointerCapture(e.pointerId);return;}
 let i=objects.current.length-1;while(i>=0&&!hitObject(objects.current[i],p,r,c))i--;selectObject(i);if(multi){if(i>=0)setMarked(a=>a.includes(i)?a.filter(v=>v!==i):[...a,i]);return;}if(i>=0){recordHistory();moveObject.current={start:p,items:members().map(o=>({o,points:o.points.map(v=>[...v])}))};e.currentTarget.setPointerCapture(e.pointerId);}return;
 }
 if(!poly.current){recordHistory();if(!vectorBase.current)vectorBase.current=snap();poly.current={points:[],size,closed:false,filled:false,curve:manualTool==='bezier'};objects.current.push(poly.current);}
   const obj=poly.current;const hit=obj.points.findIndex(([x,y])=>Math.hypot((x-p[0])*r.width/c.width,(y-p[1])*r.height/c.height)<12);
   if(hit>=0){recordHistory();dragNode.current=hit;e.currentTarget.setPointerCapture(e.pointerId);return;}
   if((obj.curve&&obj.points.length>=4)||obj.closed||manualTool==='selectPoly')return; if(obj.points.length)recordHistory();obj.points.push(p);renderPoly();
 }
 function polyMove(e){if(moveObject.current&&poly.current){const p=point(e),m=moveObject.current;m.items.forEach(({o,points})=>o.points=points.map(([x,y])=>[x+p[0]-m.start[0],y+p[1]-m.start[1]]));renderPoly();return;}if(!poly.current||dragNode.current<0)return;const c=ref.current;poly.current.points[dragNode.current]=point(e).map((v,i)=>Math.max(0,Math.min(i?c.height-1:c.width-1,v)));renderPoly();}
 function polyClose(filled){const p=poly.current;if(!p||p.points.length<3)return;recordHistory();p.closed=true;p.filled=filled;renderPoly();}
 function polyRemove(){const p=poly.current;if(!p)return;recordHistory();p.points.pop();if(p.points.length<3){p.closed=false;p.filled=false;}if(!p.points.length){objects.current=objects.current.filter(o=>o!==p);poly.current=null;}renderPoly();}
 function deleteObject(){if(!poly.current)return;recordHistory();objects.current=objects.current.filter(o=>!members().includes(o));poly.current=null;renderPoly();}
 function duplicateObject(){if(!poly.current)return;recordHistory();const p=poly.current,c=ref.current;poly.current={...p,group:undefined,points:p.points.map(([x,y])=>[Math.min(c.width-1,x+8),Math.min(c.height-1,y+8)])};objects.current.push(poly.current);renderPoly();}
 const editRequest=useRef(null);
const [bitmapName,setBitmapName]=useState('');
useEffect(()=>{
  if(!imagemParaEditar||editRequest.current===imagemParaEditar)return;
  editRequest.current=imagemParaEditar;
  decode(imagemParaEditar.preview,undefined,false,imagemParaEditar.nome);
  onEditStart();
});

useEffect(()=>{if(universalAction==='image'&&ref.current){++loadId.current;init(null,false);ref.current.height=150;ctx().fillStyle='white';ctx().fillRect(0,0,480,150);original.current=snap();commitPreview(original.current);report();}else if(universalAction==='draw'&&ref.current){++loadId.current;init(null,true);onUniversalAction?.();}},[universalAction]);
 const [tools,showTools]=useState(false),[favorites,showFavorites]=useState(false),[error,setError]=useState('');
const [crop,K]=useState(false),[fill,F]=useState(false),[erase,E]=useState(false),[compare,V]=useState(false),[fav,U]=useState(()=>{try{return JSON.parse(localStorage.getItem("ctdestroyer-favoritos")||"[]")}catch{return []}});const start=useRef(null);
const ctx=()=>ref.current.getContext('2d',{willReadFrequently:true});const snap=()=>ctx().getImageData(0,0,ref.current.width,ref.current.height);function put(d){ref.current.width=d.width;ref.current.height=d.height;ctx().putImageData(d,0,0);report()}function report(){const d=snap();setDimensions({width:d.width,height:d.height});let n=0;for(let i=0;i<d.data.length;i+=4)if(d.data[i]<128)n++;T(`${d.width} × ${d.height} px | Cobertura: ${(100*n/(d.width*d.height)).toFixed(1)}%`)}function commitPreview(image){source.current=image;M("normal");B(0);C(0);H(0)}
const resizeReference=useRef(null);
const sliderActive=useRef(false);
const [dimensions,setDimensions]=useState({width:1,height:1});
function capture(){return {image:snap(),source:source.current,mode,brightness,contrast,sharp,resizeReference:resizeReference.current,objects:cloneObjects(),vectorBase:vectorBase.current}}
function restore(state){resizeReference.current=state.resizeReference||null;source.current=state.source;M(state.mode);B(state.brightness);C(state.contrast);H(state.sharp);put(state.image);objects.current=state.objects||[];vectorBase.current=state.vectorBase||null;finishPoly();setObjectCount(objects.current.length)}
function recordHistory(){history.current.push(capture());resizeReference.current=null;if(history.current.length>20)history.current.shift();future.current=[]}
function save(){recordHistory();flattenPoly();}
function undo(){finishPoly();if(history.current.length){future.current.push(capture());restore(history.current.pop())}}
function redo(){finishPoly();if(future.current.length){history.current.push(capture());restore(future.current.pop())}}
function init(img, draw=false, name=''){
 flattenPoly();
  const c=ref.current;
  const scale=img?Math.min(1000/img.width,480/img.height,1):1;
  c.width=img?Math.max(1,Math.round(img.width*scale)):480;
  c.height=img?Math.max(1,Math.round(img.height*scale)):240;
  ctx().fillStyle='white';
  ctx().fillRect(0,0,c.width,c.height);
  if(img)ctx().drawImage(img,0,0,c.width,c.height);
  resizeReference.current=null;
  original.current=snap();
  source.current=original.current;
  history.current=[];
  future.current=[];
  drawing.current=false;
  start.current=null;
  M('normal'); B(0); C(0); H(0); Q(1);
  setMore(false);setGrid(false);setSnapGrid(false);setMulti(false);setMarked([]);setSelectionMode(false);setBitmapName(name); setManual(draw); setDrawPanel('lapis'); setManualTool('lapis'); setNavigating(false); shapeStart.current=null; Z(3);
  P(draw); K(false); F(false); E(false); V(false); showTools(false);
  setError('');
  filter('normal',0,0,0);
  S(true);
}
function decode(url,release=()=>{},draw=false,name=''){
  const id=++loadId.current;
  const image=new Image();
  image.onload=()=>{
    try{if(id===loadId.current&&ref.current)init(image,draw,name);}
    catch{setError('Não foi possível preparar a imagem.');}
    finally{release();}
  };
  image.onerror=()=>{
    release();
    if(id===loadId.current)setError('Não foi possível abrir esta imagem. Tente um JPG ou PNG.');
  };
  image.src=url;
}
function load(e){
  const file=e.target.files?.[0];
  e.target.value='';
  if(file){
    const url=URL.createObjectURL(file);
    decode(url,()=>URL.revokeObjectURL(url));
  }
}
// Recorta somente a cópia destinada ao BMP, sem alterar o projeto editável.
function canvasParaExportar(){
  const c=ref.current;
  if(!manual)return c;
  const d=snap(),w=d.width,h=d.height;
  let l=w,r=-1,t=h,b=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(d.data[(y*w+x)*4]<128){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
  }
  if(r<0){setError('Desenho vazio. Crie um objeto antes de aplicar ou salvar.');return null;}
  const out=document.createElement('canvas');
  out.width=r-l+1;out.height=b-t+1;
  out.getContext('2d').putImageData(ctx().getImageData(l,t,out.width,out.height),0,0);
  return out;
}
async function exportBitmap(proCanvas){
  if(savingBmpRef.current)return;
  finishPoly();
  const canvas=proCanvas instanceof HTMLCanvasElement?proCanvas:canvasParaExportar();
  if(!canvas)return;
  const answer=prompt('Nome do arquivo BMP',(bitmapName || (manual?'desenho.bmp':'imagem_convertida.bmp')));
  if(answer===null)return;
  const stem=answer.trim().replace(/\.bmp$/i,'').replace(/[\\/:*?"<>|]/g,'_').trim();
  if(!stem){setError('Informe um nome para o arquivo.');return;}
  const name=stem+'.bmp';
  setError('');
  savingBmpRef.current=true;
  setSavingBmp(true);
  try{
    const bytes=encodeBitmap(canvas);
    const file=new File([bytes],name,{type:'image/bmp'});
    if(Capacitor.getPlatform()==='ios'){
      const savedCanvas=document.createElement('canvas');
      savedCanvas.width=canvas.width;
      savedCanvas.height=canvas.height;
      savedCanvas.getContext('2d').drawImage(canvas,0,0);
      const data=btoa(Array.from(bytes,byte=>String.fromCharCode(byte)).join(''));
      await Filesystem.writeFile({
        path:'Imagens/'+name,
        data,
        directory:Directory.Documents,
        recursive:true
      });
      setSavedBmp({name, canvas:savedCanvas, url:savedCanvas.toDataURL()});
      S(false);
      return;
    }
    if(Capacitor.isNativePlatform()){
      const data=btoa(Array.from(bytes,byte=>String.fromCharCode(byte)).join(''));
      const {uri}=await Filesystem.writeFile({path:name,data,directory:Directory.Cache});
      await Share.share({files:[uri]});
    }else if(navigator.canShare?.({files:[file]})){
      await navigator.share({files:[file]});
    }else{
      const url=URL.createObjectURL(file);
      const link=document.createElement('a');
      link.href=url; link.download=name;
      document.body.append(link); link.click(); link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    }
    onBitmap(canvas,name,'imagens');
    S(false);
  }catch(err){
    if(err.name!=='AbortError')setError('Não foi possível exportar o BMP. '+(err.message||''));
  }finally{
    savingBmpRef.current=false;
    setSavingBmp(false);
  }
}
function filter(mode,brightness,contrast,sharp){resizeReference.current=null;const src=source.current;const d=new ImageData(new Uint8ClampedArray(src.data),src.width,src.height),w=d.width,h=d.height,a=d.data,g=new Float32Array(w*h),cl=v=>Math.max(0,Math.min(255,v));for(let i=0;i<g.length;i++)g[i]=cl((.299*a[i*4]+.587*a[i*4+1]+.114*a[i*4+2]-128)*(1+contrast/100)+128+brightness);const at=(x,y)=>g[Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x))];const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=y*w+x,v=g[i];if(sharp)v=cl(v+sharp/100*(4*v-at(x-1,y)-at(x+1,y)-at(x,y-1)-at(x,y+1)));if(mode==='tracado')v=Math.hypot(at(x+1,y)-at(x-1,y),at(x,y+1)-at(x,y-1))>35?0:255;else if(mode==='negativo')v=255-v;else if(mode.startsWith('reticula')){let s=mode==='reticula grossa'?3:mode==='reticula media'?2:1;v=v>(bayer[(Math.floor(y/s)%4)*4+Math.floor(x/s)%4]+.5)*16?255:0}else if(mode==='floyd'){let q=v>=128?255:0,err=v-q;v=q;for(const [dx,dy,k] of [[1,0,7],[-1,1,3],[0,1,5],[1,1,1]])if(x+dx>=0&&x+dx<w&&y+dy<h)g[(y+dy)*w+x+dx]+=err*k/16}else if(['engrossar','afinar','suavizar','ruido'].includes(mode)){let ns=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)ns.push(at(x+dx,y+dy));v=mode==='engrossar'?Math.min(...ns):mode==='afinar'?Math.max(...ns):mode==='ruido'?ns.sort((a,b)=>a-b)[4]:ns.reduce((a,b)=>a+b,0)/9}v=v>=128?255:0;a[i*4]=a[i*4+1]=a[i*4+2]=v;a[i*4+3]=255}put(d)}
function transform(kind){save();const c=ref.current,t=document.createElement('canvas');t.width=c.width;t.height=c.height;t.getContext('2d').drawImage(c,0,0);if(kind==='girar'){let s=Math.min(1,1000/t.height,480/t.width);c.width=Math.max(1,Math.round(t.height*s));c.height=Math.max(1,Math.round(t.width*s));ctx().translate(c.width,0);ctx().rotate(Math.PI/2);ctx().drawImage(t,0,0,c.height,c.width)}else{ctx().save();ctx().translate(c.width,0);ctx().scale(-1,1);ctx().drawImage(t,0,0);ctx().restore()}ctx().setTransform(1,0,0,1,0,0);report()}
function trim(){const d=snap();let l=d.width,r=-1,t=d.height,b=-1;for(let y=0;y<d.height;y++)for(let x=0;x<d.width;x++)if(d.data[(y*d.width+x)*4]<128){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}if(r<0)return;save();put(ctx().getImageData(l,t,r-l+1,b-t+1))}
function resize(){const c=ref.current;const w=Number(prompt('Largura em pixels (1–1000)',c.width)),h=Number(prompt('Altura em pixels (1–480)',c.height));if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>1000||h>480)return;save();const t=document.createElement('canvas');t.width=w;t.height=h;const x=t.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(c,0,0,w,h);put(x.getImageData(0,0,w,h))}
function resizeStep(direction){
 finishPoly();
  const c=ref.current;
  if(!c||!c.width||!c.height)return;
  const base=resizeReference.current||snap();
  const currentScale=c.width/base.width;
  const maxScale=Math.min(1000/base.width,480/base.height);
  const minScale=Math.min(0.5,maxScale);
  const nextScale=direction>0?Math.min(maxScale,currentScale*2):Math.max(minScale,currentScale/2);
  const w=Math.max(1,Math.round(base.width*nextScale)),h=Math.max(1,Math.round(base.height*nextScale));
  if(w===c.width&&h===c.height){if(direction<0)T('Tamanho mínimo da referência. Use REDIMENSIONAR para reduzir mais.');return;}
  applyResize(base,w,h);
}
function applyResize(base,w,h,record=true){
  if(record)save();
  resizeReference.current=base;
  const t=document.createElement('canvas');t.width=base.width;t.height=base.height;
  t.getContext('2d').putImageData(base,0,0);
  const out=document.createElement('canvas');out.width=w;out.height=h;
  const x=out.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(t,0,0,w,h);
  const d=x.getImageData(0,0,w,h);put(d);commitPreview(d);
}
function resizeSlider(value){
 finishPoly();
  const c=ref.current;
  if(!c)return;
  const base=resizeReference.current||snap();
  const scale=Math.max(Math.min(0.5,1000/base.width,480/base.height),Math.min(1000/base.width,480/base.height,value/base.width));
  const w=Math.max(1,Math.round(base.width*scale)),h=Math.max(1,Math.round(base.height*scale));
  if(w===c.width&&h===c.height)return;
  applyResize(base,w,h,!sliderActive.current);
  sliderActive.current=true;
}
const sliderBase=resizeReference.current||dimensions;
const sliderMax=Math.max(1,Math.round(sliderBase.width*Math.min(1000/sliderBase.width,480/sliderBase.height)));
const sliderMin=Math.max(1,Math.round(sliderBase.width*Math.min(0.5,1000/sliderBase.width,480/sliderBase.height)));
function margins(){const n=Number(prompt('Margem branca em pixels',6)),c=ref.current;if(!Number.isInteger(n)||n<1||c.width+2*n>1000||c.height+2*n>480){T('Margem fora do limite. Redimensione primeiro.');return}save();const d=snap();c.width=d.width+2*n;c.height=d.height+2*n;ctx().fillStyle='white';ctx().fillRect(0,0,c.width,c.height);ctx().putImageData(d,n,n);report()}
function background(){save();const d=snap();for(let i=0;i<d.data.length;i+=4){const a=d.data;const v=Math.min(a[i],a[i+1],a[i+2]);if(v>205)a[i]=a[i+1]=a[i+2]=255}put(d)}
function flood(x,y){const d=snap(),w=d.width,h=d.height,a=d.data;x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=w||y>=h)return;const target=a[(y*w+x)*4]<128;if(target===!erase)return;save();const seen=new Uint8Array(w*h),q=[y*w+x];while(q.length){const i=q.pop();if(seen[i])continue;seen[i]=1;if((a[i*4]<128)!==target)continue;const v=erase?255:0;a[i*4]=a[i*4+1]=a[i*4+2]=v;a[i*4+3]=255;const xx=i%w;if(xx>0)q.push(i-1);if(xx<w-1)q.push(i+1);if(i>=w)q.push(i-w);if(i<w*(h-1))q.push(i+w)}put(d)}
function favorite(){try{const name=prompt('Nome do favorito','Imagem '+(fav.length+1));if(!name)return;const next=[...fav,{name,url:ref.current.toDataURL('image/png')}];localStorage.setItem('ctdestroyer-favoritos',JSON.stringify(next));U(next)}catch{T('Não foi possível salvar o favorito.')}}
function removeFav(i){try{const next=fav.filter((_,j)=>j!==i);localStorage.setItem('ctdestroyer-favoritos',JSON.stringify(next));U(next)}catch{T('Não foi possível remover o favorito.')}}
function openFav(f){decode(f.url)}
function originalUrl(){if(!original.current)return '';const c=document.createElement('canvas');c.width=original.current.width;c.height=original.current.height;c.getContext('2d').putImageData(original.current,0,0);return c.toDataURL()}
function point(e){const c=ref.current,r=c.getBoundingClientRect();const p=[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height];return manual&&snapGrid?p.map(v=>Math.round(v/10)*10):p}
function drawShape(end){
 const [x,y]=shapeStart.current,[a,b]=end,w=a-x,h=b-y; if(Math.hypot(w,h)<1)return;
 recordHistory();if(!vectorBase.current)vectorBase.current=snap();let points=[[x,y],[a,b]],closed=false,filled=false;
 if(['rectangle','filled'].includes(manualTool)){points=[[x,y],[a,y],[a,b],[x,b]];closed=true;filled=manualTool==='filled';}
 if(['circle','circleFilled','ellipse'].includes(manualTool)){const ellipse=manualTool==='ellipse',cx=ellipse?(x+a)/2:x,cy=ellipse?(y+b)/2:y,rx=ellipse?Math.abs(w)/2:Math.hypot(w,h),ry=ellipse?Math.abs(h)/2:rx;points=Array.from({length:64},(_,i)=>[cx+rx*Math.cos(i*Math.PI/32),cy+ry*Math.sin(i*Math.PI/32)]);closed=true;filled=manualTool==='circleFilled';}
 if(manualTool==='triangle'){points=[[(x+a)/2,y],[a,b],[x,b]];closed=true;}
 if(manualTool==='arrow'){const t=Math.atan2(h,w),l=Math.min(Math.hypot(w,h)/2,Math.max(12,size*4));points=[[x,y],[a,b],[a-l*Math.cos(t-.5),b-l*Math.sin(t-.5)],[a,b],[a-l*Math.cos(t+.5),b-l*Math.sin(t+.5)]];}
 objects.current.push({points,size,closed,filled});finishPoly();renderPoly();
}
function manualAction(action){action();commitPreview(snap());}
function clearDrawing(){if(!window.confirm('Limpar todo o desenho?'))return;save();ctx().fillStyle='white';ctx().fillRect(0,0,ref.current.width,ref.current.height);commitPreview(snap());report();}
function invertDrawing(){save();const d=snap();for(let i=0;i<d.data.length;i+=4){for(let j=0;j<3;j++)d.data[i+j]=255-d.data[i+j];}put(d);commitPreview(d);}
function flipVertical(){save();const c=ref.current,t=document.createElement('canvas');t.width=c.width;t.height=c.height;t.getContext('2d').drawImage(c,0,0);const x=ctx();x.save();x.translate(0,c.height);x.scale(1,-1);x.drawImage(t,0,0);x.restore();commitPreview(snap());report();}
const modes=[['normal','Normal'],['tracado','Traçado'],['negativo','Invertido'],['reticula fina','Retícula fina'],['reticula media','Retícula média'],['reticula grossa','Retícula grossa'],['floyd','Floyd-Steinberg'],['engrossar','Engrossar'],['afinar','Afinar'],['suavizar','Suavizar'],['ruido','Reduzir ruído']];
return <div className="ct-image-panel">
  {!direct&&<><button className="btn btn-full" disabled={disabled} onClick={onSelectBmp}>SELECIONAR IMAGEM BMP</button>
  <label className="btn btn-full">CONVERTER IMAGEM PARA BMP<input type="file" accept="image/*" onChange={load} disabled={disabled} hidden/></label>
  <button className="btn btn-full" onClick={()=>showFavorites(!favorites)} aria-expanded={favorites}>FAVORITOS</button>
  {favorites&&<div>{!fav.length&&<p>Nenhum favorito salvo.</p>}{fav.map((f,i)=><div key={i} className="edit-actions"><button className="btn" onClick={()=>openFav(f)}>{f.name}</button><button className="btn" onClick={()=>removeFav(i)}>Excluir</button></div>)}</div>}
  <button className="btn btn-full" disabled={disabled} onClick={()=>{++loadId.current;init(null,true)}}>CRIAR DESENHO</button>
  {savedBmp ? <>
    <img className="ct-image-result" src={savedBmp.url} alt="Prévia do BMP salvo"/>
    <p role="status">BMP salvo: {savedBmp.name}<br/>Arquivos · No Meu iPhone · Lucenaart CT120 · Imagens</p>
    <button className="btn btn-full" disabled={disabled} onClick={()=>{
      onBitmap(savedBmp.canvas,savedBmp.name);
      setSavedBmp(null);
    }}>USAR NA ÁREA DE TRABALHO</button>
  </> : preview&&<img className="ct-image-result" src={preview} alt="Imagem tratada"/>}
  {!open&&error&&<p role="alert">{error}</p>}</>}
  {open&&manual&&<EditorDesenhoPRO universalTabs={universalTabs} onApply={c=>{onBitmap(c,'desenho.bmp');S(false)}} onSave={exportBitmap} onClose={()=>{S(false);onUniversalClose?.()}}/>}
  <div className="modal-overlay ct-image-overlay" hidden={!open||manual}>
  <div className="ct-image-editor" style={manual?{overflowY:'auto',overflowX:'hidden'}:undefined} role="dialog" aria-modal="true" aria-label={manual?"Editor manual":"Tratamento de imagem"}>
  <h3 style={{color:"#173bd4"}}>{manual?"EDITOR DE DESENHO PRO":direct?"EDITOR DE IMAGEM PRO":"TRATAMENTO DE IMAGEM"}</h3>{universalTabs}
  {!manual&&!direct&&<select aria-label="Efeito" value={mode} onChange={e=>{save(); M(e.target.value);filter(e.target.value,brightness,contrast,sharp)}}>{modes.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select>}
  <div style={{overflow:'auto',background:'#eee',padding:4,...(manual?{maxHeight:'36dvh',flex:'0 0 auto'}:{})}}>
<div style={{position:"relative",width:`${zoom*100}%`}}><canvas ref={ref} style={{width:"100%",display:"block",height:'auto',maxHeight:manual?'none':undefined,imageRendering:'pixelated',touchAction:!navigating&&(pen||crop||fill)?'none':'auto'}} onPointerDown={e=>{
  if(manual&&navigating)return;
 if(manual&&(selectionMode||['polyline','bezier'].includes(manualTool))){polyDown(e);return;}
  if(manual&&['bucket','bucketWhite'].includes(manualTool)){flood(...point(e));commitPreview(snap());return;}
   if(manual&&manualTool!=='lapis'&&manualTool!=='borracha'){
    shapeStart.current=point(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    return;
  }
  if(crop){start.current=point(e);e.currentTarget.setPointerCapture(e.pointerId);return}if(fill){flood(...point(e));commitPreview(snap());return}if(!pen)return;save();drawing.current=true;e.currentTarget.setPointerCapture(e.pointerId);const [x,y]=point(e);ctx().fillStyle=erase?'white':'black';ctx().fillRect(x-size/2,y-size/2,size,size);ctx().beginPath();ctx().moveTo(x,y)}} onPointerMove={e=>{if(manual&&(selectionMode||['polyline','bezier'].includes(manualTool))){polyMove(e);return;}if(!drawing.current)return;const [x,y]=point(e);const c=ctx();c.strokeStyle=erase?'white':'black';c.lineWidth=size;c.lineCap='round';c.lineTo(x,y);c.stroke();c.beginPath();c.moveTo(x,y)}} onPointerUp={e=>{dragNode.current=-1;moveObject.current=null;if(manual&&(selectionMode||['polyline','bezier'].includes(manualTool)))return;if(shapeStart.current){drawShape(point(e));shapeStart.current=null;report();return}let cropped=false;if(crop&&start.current){const [x,y]=start.current,[xx,yy]=point(e),c=ref.current;const l=Math.max(0,Math.floor(Math.min(x,xx))),t=Math.max(0,Math.floor(Math.min(y,yy))),r=Math.min(c.width,Math.ceil(Math.max(x,xx))),b=Math.min(c.height,Math.ceil(Math.max(y,yy)));if(r>l&&b>t){save();put(ctx().getImageData(l,t,r-l,b-t));cropped=true}start.current=null;K(false)}if(drawing.current||cropped)commitPreview(snap());drawing.current=false;report()}} onPointerCancel={()=>{dragNode.current=-1;moveObject.current=null;shapeStart.current=null;if(drawing.current)commitPreview(snap());drawing.current=false;report()}}/>{manual&&grid&&<div style={{position:'absolute',inset:0,pointerEvents:'none',backgroundImage:'linear-gradient(to right,#1684d344 1px,transparent 1px),linear-gradient(to bottom,#1684d344 1px,transparent 1px)',backgroundSize:`${1000/dimensions.width}% ${1000/dimensions.height}%`}}/>}{manual&&(selectionMode||['polyline','bezier'].includes(manualTool))&&nodes.map(([x,y],i)=>nodes.length===64&&i%8!==0?null:<span key={i} style={{position:'absolute',left:`${100*x/dimensions.width}%`,top:`${100*y/dimensions.height}%`,width:12,height:12,borderRadius:'50%',background:'#1645dc',border:'2px solid white',transform:'translate(-50%,-50%)',pointerEvents:'none',boxSizing:'border-box'}}/>)}</div></div>
 {manual&&<>
 <p className="ct-image-stats">{status}</p>
 <div style={{display:'flex',overflowX:'auto',flexShrink:0,gap:5,padding:'5px 0',touchAction:'pan-x'}}>{[['select','↖','Selecionar'],['image','▧','Imagem'],['lapis','✎','Lápis'],['borracha','▱','Borracha'],['formas','◇','Formas'],['curvas','∿','Curvas'],['fill','◩','Preencher'],['layers','▤','Camadas'],['align','☰','Alinhar'],['group','▦','Agrupar'],['dimensions','↔','Dimensões'],['margins','▣','Margens'],['rotate','↻','Girar'],['mirror','⇆','Espelhar'],['invert','◐','Inverter'],['grid','▦','Grade'],['zoom','⊕','Zoom'],['clear','×','Limpar']].map(([id,icon,label])=><button key={id} type="button" onClick={()=>{setDrawPanel(id);if(['select','lapis','borracha'].includes(id))chooseDraw(id);}} style={{flex:'0 0 76px',minHeight:58,border:'1px solid #cbd5e1',borderRadius:7,background:drawPanel===id?'#123bd4':'#f1f5fa',color:drawPanel===id?'white':'#1056a5',fontSize:11,fontWeight:700}}><span style={{display:'block',fontSize:22}}>{icon}</span>{label}</button>)}</div>
 <div style={{display:'grid',gap:6,flexShrink:0}}>
 {['lapis','borracha','formas','curvas'].includes(drawPanel)&&<><label>Espessura: {size} px<input style={{width:'100%'}} type="range" min={1} max={20} value={size} onChange={e=>Z(+e.target.value)}/></label><div className="edit-actions"><button className="btn" onClick={()=>Z(v=>Math.max(1,v-1))}>−</button><button className="btn" onClick={()=>Z(3)}>ZERAR</button><button className="btn" onClick={()=>Z(v=>Math.min(20,v+1))}>+</button></div></>}
 {drawPanel==='formas'&&<div className="image-tool-grid">{[['line','Linha'],['rectangle','Retângulo'],['filled','Retângulo cheio'],['circle','Círculo'],['circleFilled','Círculo cheio'],['ellipse','Elipse'],['triangle','Triângulo'],['arrow','Seta']].map(([id,n])=><button key={id} className="btn" aria-pressed={manualTool===id&&!selectionMode} onClick={()=>chooseDraw(id)}>{n}</button>)}</div>}
 {drawPanel==='curvas'&&<div className="edit-actions"><button className="btn" onClick={()=>chooseDraw('polyline')}>Polilinha</button><button className="btn" onClick={()=>chooseDraw('bezier')}>Bézier</button></div>}
 {drawPanel==='fill'&&<div className="edit-actions"><button className="btn" onClick={()=>chooseDraw('bucket')}>Preto</button><button className="btn" onClick={()=>chooseDraw('bucketWhite')}>Branco</button></div>}
 {drawPanel==='image'&&<label className="btn btn-full">IMPORTAR IMAGEM<input hidden type="file" accept="image/*" onChange={importSvg}/></label>}
 {drawPanel==='layers'&&<div className="edit-actions"><button className="btn" disabled={selected<0} onClick={()=>layer(true)}>Frente</button><button className="btn" disabled={selected<0} onClick={()=>layer(false)}>Trás</button></div>}
 {drawPanel==='align'&&<div className="edit-actions"><button className="btn" disabled={selected<0} onClick={()=>centerObject(0)}>Centralizar H</button><button className="btn" disabled={selected<0} onClick={()=>centerObject(1)}>Centralizar V</button></div>}
 {drawPanel==='group'&&<><button className="btn" onClick={()=>{chooseDraw('select');setMulti(v=>!v);setMarked([])}}>{multi?'Cancelar seleção múltipla':'Seleção múltipla'}</button>{multi&&objects.current.map((o,i)=><label key={i}><input type="checkbox" checked={marked.includes(i)} onChange={e=>setMarked(a=>e.target.checked?[...a,i]:a.filter(v=>v!==i))}/>Objeto {i+1}</label>)}<div className="edit-actions"><button className="btn" disabled={marked.length<2} onClick={groupObjects}>Agrupar</button><button className="btn" disabled={selected<0} onClick={ungroup}>Desagrupar</button></div></>}
 {drawPanel==='dimensions'&&<button className="btn" onClick={()=>manualAction(resize)}>Dimensões em pixels</button>}
 {drawPanel==='margins'&&<div className="edit-actions"><button className="btn" onClick={()=>manualAction(trim)}>Tirar margens</button><button className="btn" onClick={()=>manualAction(margins)}>Adicionar margens</button></div>}
 {drawPanel==='rotate'&&<button className="btn" onClick={()=>selected>=0?adjustObject(1,Math.PI/12):manualAction(()=>transform('girar'))}>Girar {selected>=0?'15°':'90°'}</button>}
 {drawPanel==='mirror'&&<div className="edit-actions"><button className="btn" onClick={()=>manualAction(()=>transform('espelhar'))}>Horizontal</button><button className="btn" onClick={flipVertical}>Vertical</button></div>}
 {drawPanel==='invert'&&<button className="btn" onClick={invertDrawing}>Inverter desenho</button>}
 {drawPanel==='clear'&&<button className="btn" onClick={clearDrawing}>Limpar desenho</button>}
 {drawPanel==='grid'&&<><label><input type="checkbox" checked={grid} onChange={e=>setGrid(e.target.checked)}/>Grade auxiliar</label><label><input type="checkbox" checked={snapGrid} onChange={e=>setSnapGrid(e.target.checked)}/>Ajustar à grade</label></>}
 {drawPanel==='zoom'&&<><label>Zoom: {zoom}×<input type="range" min={1} max={8} value={zoom} onChange={e=>Q(+e.target.value)}/></label><label><input type="checkbox" checked={navigating} onChange={e=>setNavigating(e.target.checked)}/>Navegar pela imagem</label></>}
 </div></>}
 {manual&&(selectionMode||['polyline','bezier'].includes(manualTool))&&<><p>{selectionMode?'Toque na figura e arraste para mover. Arraste os pontos azuis para editar.':'Toque para criar pontos. Arraste os pontos azuis para editar.'}</p>{selectionMode&&selected>=0&&<div className="image-tool-grid" style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:4}}><button className="btn" onClick={()=>adjustObject(1.1,0)}>+ AUMENTAR OBJETO</button><button className="btn" onClick={()=>adjustObject(1/1.1,0)}>− DIMINUIR OBJETO</button><button className="btn" onClick={()=>adjustObject(1,Math.PI/12)}>GIRAR 15°</button><button className="btn" onClick={duplicateObject}>DUPLICAR</button><button className="btn" onClick={deleteObject}>EXCLUIR OBJETO</button></div>}{!selectionMode&&<div className="image-tool-grid" style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:4}}><button className="btn" disabled={!nodes.length} onClick={polyRemove}>DESFAZER PONTO</button><button className="btn" disabled={nodes.length<3} onClick={()=>polyClose(false)}>FECHAR FORMA</button><button className="btn" disabled={nodes.length<3} onClick={()=>polyClose(true)}>PREENCHER FORMA</button><button className="btn" disabled={!nodes.length} onClick={finishPoly}>FINALIZAR LINHA</button></div>}</>}

 {!manual&&<p className="ct-image-stats">{status}</p>}{manual&&objectCount>0&&<p>Ferramentas de pixels e alterações gerais de imagem incorporam os objetos ao BMP. Desfazer recupera os objetos editáveis.</p>}
  {((!manual&&!direct)||drawPanel==='dimensions')&&<label style={{display:"block",flex:"0 0 auto"}}>Tamanho da imagem: {dimensions.width} × {dimensions.height} px<input aria-label="Tamanho da imagem" style={{display:"block",width:"100%"}} type="range" min={sliderMin} max={sliderMax} step={1} value={dimensions.width} onPointerDown={()=>{sliderActive.current=false}} onPointerUp={()=>{sliderActive.current=false}} onPointerCancel={()=>{sliderActive.current=false}} onBlur={()=>{sliderActive.current=false}} onKeyDown={()=>{sliderActive.current=false}} onChange={e=>resizeSlider(+e.target.value)}/></label>}
  {((!manual&&!direct)||drawPanel==='dimensions')&&<div className="edit-actions"><button className="btn" onClick={()=>resizeStep(-1)}>− DIMINUIR</button><button className="btn" onClick={()=>resizeStep(1)}>+ AUMENTAR</button></div>}
 {manual&&<div style={{display:'flex',overflowX:'auto',gap:5,flexShrink:0}}><button className="btn" style={{flexShrink:0}} onClick={saveProject}>Salvar projeto</button><label className="btn" style={{flexShrink:0}}>Abrir projeto<input type="file" accept=".json" hidden onChange={openProject}/></label><label className="btn" style={{flexShrink:0}}>Importar SVG<input type="file" accept=".svg,image/svg+xml" hidden onChange={importSvg}/></label></div>}
  {!direct&&<div className="edit-actions"><button className="btn" onClick={undo}>DESFAZER</button><button className="btn" onClick={redo}>REFAZER</button></div>}
  {direct&&<><label className="btn btn-full">Importar imagem<input hidden type="file" accept="image/*,.bmp" onChange={load}/></label><div style={{display:'flex',overflowX:'auto',gap:5,flexShrink:0}}>{[['Selecionar objeto','↖'],['Modo','◐'],['Efeitos','✧'],['Reticulado','▦'],['Retícula fina','▦'],['Retícula média','▦'],['Retícula grossa','▦'],['Floyd-Steinberg','▧'],['Invertido / Fotolito','◧'],['Intensidade','✳'],['Brilho','☀'],['Contraste','◑'],['Nitidez','△'],['Espessura','≡'],['Limpar ruído','◇'],['Suavizar','∿'],['GIRAR 90°','↻'],['ESPELHAR H','⇆'],['ESPELHAR V','↕'],['REDIMENSIONAR','↔'],['RECORTAR','⌑'],['Remover margens','▣'],['Adicionar margens','⊞'],['Original','↶'],['Comparar','◫'],['ZOOM','⌕'],['Favoritos','☆'],['Margens da imagem','⊞'],['Margens gerais','⊞'],['Texto livre','T']].map(([n,i])=><button key={n} onClick={()=>{setImageTool(n);K(false);P(false);F(false);const m={'Reticulado':'reticula fina','Retícula fina':'reticula fina','Retícula média':'reticula media','Retícula grossa':'reticula grossa','Floyd-Steinberg':'floyd','Invertido / Fotolito':'negativo','Limpar ruído':'ruido','Suavizar':'suavizar'}[n];if(m){save();M(m);filter(m,brightness,contrast,sharp)}}} style={{flex:'0 0 72px',minHeight:54,border:'1px solid #ccd4e0',borderRadius:7,background:imageTool===n?'#173bd4':'white',color:imageTool===n?'white':'#173bd4',fontSize:10}}><span style={{display:'block',fontSize:21}}>{i}</span>{n}</button>)}</div></>}
  {!manual&&<div className="ct-image-options">
  {direct&&['Modo','Efeitos'].includes(imageTool)&&<select value={mode} onChange={e=>{save();M(e.target.value);filter(e.target.value,brightness,contrast,sharp)}}>{modes.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select>}{direct&&[['GIRAR 90°',()=>manualAction(()=>transform('girar'))],['ESPELHAR H',()=>manualAction(()=>transform('espelhar'))],['ESPELHAR V',flipVertical],['REDIMENSIONAR',()=>manualAction(resize)],['RECORTAR',()=>{K(true);P(false);F(false)}]].filter(([n])=>n===imageTool).map(([n,f])=><button key={n} className="btn btn-full" onClick={f}>{n}</button>)}{compare&&<div><p>Original</p><img src={originalUrl()} style={{maxWidth:'100%'}} alt="Original"/></div>}
  {[
    ['Brilho',brightness,B,-100,100,v=>filter(mode,v,contrast,sharp)],
    ['Contraste',contrast,C,-100,100,v=>filter(mode,brightness,v,sharp)],
    ['Nitidez',sharp,H,-100,100,v=>filter(mode,brightness,contrast,v)]
  ].filter(([n])=>!direct||imageTool===n).map(([n,v,f,min,max,render])=><label key={n}>{n}: {v}<input type="range" min={min} max={max} value={v} onPointerDown={save} onChange={e=>{const value=+e.target.value;f(value);render(value)}}/></label>)}
  {direct&&<div style={{display:'grid',gap:5}}>
  {imageTool==='Intensidade'&&<label>Intensidade: {100-brightness}%<input type="range" min={0} max={200} value={100-brightness} onPointerDown={save} onChange={e=>{const v=100-Number(e.target.value);B(v);filter(mode,v,contrast,sharp)}}/></label>}
  {imageTool==='Espessura'&&<div className="edit-actions">{[['Afinar','afinar'],['ZERAR','normal'],['Engrossar','engrossar']].map(([n,m])=><button key={n} className="btn" onClick={()=>{save();M(m);filter(m,brightness,contrast,sharp)}}>{n}</button>)}</div>}
  {imageTool==='ZOOM'&&<label>Zoom: {Math.round(zoom*100)}%<input type="range" min={1} max={5} step={.1} value={zoom} onChange={e=>Q(+e.target.value)}/></label>}
  {imageTool==='Selecionar objeto'&&<div className="edit-actions"><button className="btn" onClick={clearDrawing}>Excluir imagem</button><button className="btn" onClick={()=>manualAction(margins)}>Ampliar área de trabalho</button></div>}
  {imageTool==='Original'&&<button className="btn" onClick={()=>{save();source.current=original.current;M('normal');B(0);C(0);H(0);filter('normal',0,0,0)}}>Restaurar original</button>}
  {imageTool==='Favoritos'&&<div><button className="btn" onClick={favorite}>Salvar nos favoritos</button>{fav.map((f,i)=><div key={i}><button className="btn" onClick={()=>openFav(f)}>{f.name}</button><button className="btn" onClick={()=>removeFav(i)}>Excluir</button></div>)}</div>}
  {imageTool==='Texto livre'&&<div><label>Texto livre<input value={overlayText} onChange={e=>setOverlayText(e.target.value)}/></label><label>Tamanho (px)<input type="number" min="6" max="150" value={overlaySize} onChange={e=>setOverlaySize(+e.target.value)}/></label><button className="btn" onClick={()=>{if(!overlayText.trim())return;save();const x=ctx();x.fillStyle='black';x.font=`${Math.max(6,Math.min(150,overlaySize))}px Arial`;x.textBaseline='top';x.fillText(overlayText,4,4);commitPreview(snap());report()}}>Inserir texto</button></div>}

  {['Lápis','Borracha','Preencher'].includes(imageTool)&&<><button className="btn" onClick={()=>{E(imageTool==='Borracha');P(imageTool!=='Preencher');F(imageTool==='Preencher');K(false)}}>Ativar {imageTool}</button><label>Espessura: {size} px<input type="range" min={1} max={20} value={size} onChange={e=>Z(+e.target.value)}/></label></>}
  { [['Remover margens',trim],['Adicionar margens',margins],['Margens da imagem',margins],['Margens gerais',margins],['Remover fundo claro',background],['Comparar',()=>V(!compare)]].filter(([n])=>n===imageTool).map(([n,f])=><button key={n} className="btn" onClick={()=>{f();if(n!=='Comparar')commitPreview(snap())}}>{n}</button>)}
  </div>}
  {tools&&!direct&&<>
    {[[ 'Zoom pixel a pixel',zoom,Q,1,3],['Pincel',size,Z,1,20]].map(([n,v,f,min,max])=><label key={n}>{n}: {v}<input type="range" min={min} max={max} value={v} onChange={e=>f(+e.target.value)}/></label>)}
    <div className="image-tool-grid">{[
      ['GIRAR',()=>transform('girar')],['ESPELHAR',()=>transform('espelhar')],['TIRAR MARGENS',trim],['ADICIONAR MARGENS',margins],['REDIMENSIONAR',resize],
      ['ORIGINAL',()=>{save();source.current=original.current;M('normal');B(0);C(0);H(0);filter('normal',0,0,0)}],
      [pen?'PARAR DESENHO':'LÁPIS',()=>{E(false);P(!pen);K(false);F(false)}],
      ['RECORTAR',()=>{K(!crop);P(false);F(false);T('Arraste sobre a região desejada')}],
      [fill?'PARAR PREENCHIMENTO':'PREENCHER',()=>{F(!fill);K(false);P(false)}],
      ['BORRACHA',()=>{E(true);P(true);K(false);F(false)}],
      ['REMOVER FUNDO CLARO',background],['COMPARAR',()=>V(!compare)],['SALVAR NOS FAVORITOS',favorite]
    ].map(([n,f])=><button key={n} className="btn" onClick={()=>{const before=snap();f();const after=snap();if(n!=='ORIGINAL'&&(before.width!==after.width||before.height!==after.height||before.data.some((pixel,i)=>pixel!==after.data[i])))commitPreview(after)}}>{n}</button>)}</div>
  </>}
  </div>}
  {error&&<p role="alert">{error}</p>}
  {direct&&<div style={{display:'grid',gridTemplateColumns:'repeat(5,minmax(0,1fr))',gap:4}}><button className="btn" onClick={undo}>Desfazer</button><button className="btn" onClick={redo}>Refazer</button><button className="btn" onClick={()=>{save();source.current=original.current;M('normal');B(0);C(0);H(0);filter('normal',0,0,0)}}>Restaurar ajustes</button><button className="btn" onClick={clearDrawing}>Limpar tudo</button><button className="btn" onClick={clearDrawing}>Excluir imagem</button></div>}
  {direct&&<div style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:4}}><label className="btn">IMPORTAR BMP<input hidden type="file" accept=".bmp" onChange={load}/></label><button className="btn" onClick={async()=>{try{const bytes=encodeBitmap(ref.current);const name='imagem.bmp';if(Capacitor.isNativePlatform()){const data=btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(''));const {uri}=await Filesystem.writeFile({path:name,data,directory:Directory.Cache});await Share.share({files:[uri]});}else{const u=URL.createObjectURL(new Blob([bytes],{type:'image/bmp'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);}}catch(e){setError(e.message)}}}>EXPORTAR BMP</button><label className="btn">IMPORTAR JSON<input hidden type="file" accept=".json" onChange={openProject}/></label><button className="btn" onClick={saveProject}>EXPORTAR JSON</button></div>}
  {!manual&&<button className="btn btn-full" disabled={disabled||savingBmp} onClick={()=>{
    onBitmap(ref.current,'imagem_convertida.bmp');
    S(false);
  }}>{direct?"APLICAR FORMATADO (BMP)":"USAR NA ÁREA DE TRABALHO"}</button>}
  <footer className="ct-image-footer">
    {manual
      ? <button className="btn" disabled={disabled||savingBmp} onClick={()=>{finishPoly();const canvas=canvasParaExportar();if(!canvas)return;onBitmap(canvas,bitmapName||'desenho.bmp');S(false)}}>APLICAR</button>
      : !direct&&<button className="btn" onClick={()=>showTools(!tools)} aria-expanded={tools}>FERRAMENTAS</button>}
    {!direct&&<button className="btn" disabled={disabled||savingBmp} onClick={exportBitmap}>{manual?"SALVAR BMP":"CONVERTER E SALVAR"}</button>}
    <button className="btn" disabled={savingBmp} onClick={()=>{setError('');S(false);onUniversalClose?.()}}>{direct?'VOLTAR':'FECHAR'}</button>
  </footer>
  </div></div></div>
}

const HTML="<div id=\"ctImgStage\"><canvas id=\"ctImgCanvas\"></canvas><canvas id=\"ctImgOriginal\" hidden></canvas></div><p id=\"ctImgInfo\"></p><div id=\"ctImgContext\"><label id=\"ctModeLabel\">Modo <select id=\"ctImgMode\"></select></label><div id=\"ctImgRanges\"></div></div><div id=\"ctImgTools\"></div><div id=\"ctImgButtons\" class=\"cttools\"></div><input type=\"file\" id=\"pickPro\" hidden><button id=\"ctFav\" hidden></button><div class=\"cttools\"><button id=\"proUndo\">DESFAZER</button><button id=\"proRedo\">REFAZER</button><button id=\"proReset\">RESTAURAR AJUSTES</button><button id=\"proClear\">LIMPAR TUDO</button></div><div class=\"cttools\"><button id=\"proImportBmp\">IMPORTAR BMP</button><button id=\"proExportBmp\">EXPORTAR BMP</button><button id=\"proImportJson\">IMPORTAR JSON</button><button id=\"proExportJson\">EXPORTAR JSON</button></div><div class=\"cttools proFinal\"><button id=\"ctImgApply\">APLICAR FORMATADO (BMP)</button><button id=\"ctImgCancel\">VOLTAR</button></div><div style=\"text-align:center;font-size:10px;font-weight:600;padding:5px\">Desenvolvido por Cássio Lucena • CEO Lucenaart</div>";
const CSS=".image-pro-native .proFinal #ctImgApply{flex:3}.image-pro-native .proFinal #ctImgCancel{flex:1}  .image-pro-native [hidden]{display:none!important}.image-pro-native #ctImgStage{height:clamp(130px,30vh,300px);position:relative;display:flex;align-items:center;justify-content:center;overflow:auto;background:#f0f3f9;border:1px solid #bcc9dc;border-radius:8px}.image-pro-native canvas{image-rendering:pixelated;flex:none;background:white;touch-action:none}.image-pro-native #ctImgTools{display:flex;overflow-x:auto;gap:5px;padding:8px 0}.image-pro-native #ctImgTools button{flex:0 0 76px;min-height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f4f7fc;color:#1246bc;border:1px solid #d6e0ef;font-size:10px;padding:4px;white-space:normal}.image-pro-native #ctImgTools svg{width:23px;height:23px}.image-pro-native button.active,.image-pro-native button.reticle-selected{outline:2px solid #1539ce}.image-pro-native .cttools{display:flex;gap:5px;flex-wrap:wrap;margin:6px 0}.image-pro-native .cttools button{flex:1;min-width:65px;font-size:10px}.image-pro-native button{background:#1539ce;color:white;border:0;border-radius:6px;padding:8px;font-weight:600}.image-pro-native label{display:block;margin:5px 0}.image-pro-native input:not([type=checkbox]),.image-pro-native select,.image-pro-native textarea{max-width:100%;width:100%;box-sizing:border-box}.image-pro-native .imgStepRow{display:flex;align-items:center;gap:6px}.image-pro-native .imgStepRow input{flex:1;min-width:0}.image-pro-native .imgPercent{font-size:19px;color:#1539ce;font-weight:bold;text-align:center}.image-pro-native .imgRangeWrap{text-align:center}.image-pro-native #ctImgInfo{font-size:12px}.image-pro-native #ctImgRanges label>span{display:none}.image-pro-native #ctImgButtons{display:none}";

export default function EditorImagem(props){return props.universalAction==='image'&&props.universalTabs?<ImagemProNova {...props}/>:<EditorImagemLegado {...props}/>;}
function ImagemProNova(props){const host=useRef(null), latest=useRef(props);latest.current=props;useEffect(()=>{const root=host.current;root.innerHTML=HTML;const $=id=>root.querySelector('#'+id);const el=(tag,cls,content)=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=content;return e;};
 const ic=$('ctImgCanvas'), oc=$('ctImgOriginal'), mk=()=>document.createElement('canvas'), base=mk();let original=null, history=[],redo=[],drawing=false,eraser=false,down=false;
 function fitImagePreview(){const stage=$('ctImgStage');if(ic.style.maxHeight==='none')return;const availableW=(stage.clientWidth-24)/(oc.hidden?1:2),availableH=stage.clientHeight-20;for(const c of [ic,oc]){const scale=Math.max(0.01,Math.min(availableW/c.width,availableH/c.height));c.style.width=Math.floor(c.width*scale)+'px';c.style.height=Math.floor(c.height*scale)+'px';}}const ro=new ResizeObserver(fitImagePreview);ro.observe($('ctImgStage'));
 let photoNegative=false; let photoButton; const modes=['Normal','Traçado','Reticulado','Invertido','Contraste','Retícula fina','Retícula média','Retícula grossa','Floyd-Steinberg','Remover fundo uniforme','Preencher desenho fechado','Vazado — contorno','Reticulado fino — imagem'];modes.forEach((m,i)=>$('ctImgMode').add(new Option(m,i)));
 const ranges=[['Intensity','Intensidade',0,200,100],['Bright','Brilho',-100,100,0],['Contrast','Contraste',0,200,100],['Sharp','Nitidez',-100,100,0],['Stroke','Espessura',-2,2,0]];for(const [id,label,min,max,val] of ranges){const l=el('label','',`${label} <input id="ctI${id}" type="range" min="${min}" max="${max}" value="${val}"><span id="ctV${id}">${val}</span> `);$('ctImgRanges').append(l);}
 $('ctImgRanges').insertAdjacentHTML('beforeend','<label><input id="ctNoise" type="checkbox"> Limpar pontos isolados</label> <label><input id="ctSmooth" type="checkbox"> Suavizar contornos</label>');
 const toolLabels=[['◐ Modo',$('ctModeLabel')],...ranges.map(([id,label])=>[label,$('ctI'+id).parentElement]),['Limpar ruído',$('ctNoise').parentElement],['Suavizar',$('ctSmooth').parentElement]];
 const toolButtons=[];function selectImageTool(i){toolLabels.forEach(([,node],j)=>node.hidden=i!==j);toolButtons.forEach((b,j)=>b.classList.toggle('active',i===j));}toolLabels.forEach(([name],i)=>{const b=el('button','',name);b.type='button';b.onclick=()=>selectImageTool(i);$('ctImgTools').append(b);toolButtons.push(b);});selectImageTool(0);
 const clone=c=>{const n=mk();n.width=c.width;n.height=c.height;n.getContext('2d').drawImage(c,0,0);return n;}, put=(dst,src)=>{dst.width=src.width;dst.height=src.height;dst.getContext('2d').drawImage(src,0,0);}, val=id=>+$('ctI'+id).value, reset=()=>{ranges.forEach(([id,l,a,b,v])=>$('ctI'+id).value=v);$('ctImgMode').value=0;photoNegative=false;$('ctNoise').checked=$('ctSmooth').checked=false;};
 function snap(){return {b:clone(base),r:ranges.map(([id])=>val(id)),m:$('ctImgMode').value,negative:photoNegative,n:$('ctNoise').checked,s:$('ctSmooth').checked};}function record(){history.push(snap());if(history.length>30)history.shift();redo=[];}function restore(s){put(base,s.b);ranges.forEach(([id],i)=>$('ctI'+id).value=s.r[i]);$('ctImgMode').value=s.m;photoNegative=!!s.negative;$('ctNoise').checked=s.n;$('ctSmooth').checked=s.s;render();}
 function render(){const w=base.width,h=base.height;ic.width=w;ic.height=h;const ctx=ic.getContext('2d'),d=base.getContext('2d').getImageData(0,0,w,h),g=Float32Array.from({length:w*h},(_,i)=>Math.max(0,Math.min(255,((.299*d.data[4*i]+.587*d.data[4*i+1]+.114*d.data[4*i+2])-128)*val('Contrast')/100+128+val('Bright'))));const at=(x,y)=>g[Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x))],mode=+$('ctImgMode').value,t=val('Intensity'),lim=Math.max(1,Math.min(254,28+t)),mat=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];let p=new Uint8Array(w*h),seen=new Uint8Array(w*h);if(mode===9||mode===10){const bg=(g[0]+g[w-1]+g[(h-1)*w]+g[w*h-1])/4,q=[];const add=i=>{if(!seen[i]&&(mode===9?Math.abs(g[i]-bg)<=Math.max(5,Math.min(80,t/3)):g[i]>=lim)){seen[i]=1;q.push(i);}};for(let x=0;x<w;x++){add(x);add((h-1)*w+x);}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1);}for(let j=0;j<q.length;j++){const i=q[j],x=i%w,y=i/w|0;if(x)add(i-1);if(x<w-1)add(i+1);if(y)add(i-w);if(y<h-1)add(i+w);}}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,v=g[i],avg=(at(x-1,y)+at(x+1,y)+at(x,y-1)+at(x,y+1))/4,sharp=v+(v-avg)*val('Sharp')/100;let black=sharp<lim;if(mode===1){const dx=at(x+1,y-1)+2*at(x+1,y)+at(x+1,y+1)-at(x-1,y-1)-2*at(x-1,y)-at(x-1,y+1),dy=at(x-1,y+1)+2*at(x,y+1)+at(x+1,y+1)-at(x-1,y-1)-2*at(x,y-1)-at(x+1,y-1);black=Math.abs(dx)+Math.abs(dy)>Math.max(20,420-t*2);}else if(mode===2||mode>=5&&mode<=7){const s=mode===2?1:mode-4;black=v+100-t<mat[((y/s|0)%4)*4+(x/s|0)%4]*16+8;}else if(mode===3)black=v>=lim;else if(mode===4)black=v+(v-avg)*t/100<128;else if(mode===8){black=v+100-t<128;const e=v+100-t-(black?0:255);if(x+1<w)g[i+1]+=e*7/16;if(y+1<h){if(x)g[i+w-1]+=e*3/16;g[i+w]+=e*5/16;if(x+1<w)g[i+w+1]+=e/16;}}else if(mode===9||mode===10)black=!seen[i];p[i]=+black;}
 const filter=(kind)=>{const n=p.slice();for(let y=0;y<h;y++)for(let x=0;x<w;x++){let count=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)count+=p[Math.max(0,Math.min(h-1,y+dy))*w+Math.max(0,Math.min(w-1,x+dx))];const i=y*w+x;n[i]=kind===1?+(count>0):kind===-1?+(count===9):kind===2?(count<=1?0:count>=8?1:p[i]):+(count>=5);}p=n;};if($('ctNoise').checked)filter(2);if($('ctSmooth').checked)filter(3);for(let i=0;i<Math.abs(val('Stroke'));i++)filter(Math.sign(val('Stroke')));if(mode===11){const src=p.slice();filter(-1);for(let i=0;i<p.length;i++)p[i]=src[i]&&!p[i]?1:0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x===0||y===0||x===w-1||y===h-1)p[y*w+x]=src[y*w+x];}if(mode===12){for(let y=0;y<h;y++)for(let x=0;x<w;x++)if((x+y)%2)p[y*w+x]=0;}if(photoNegative)for(let i=0;i<p.length;i++)p[i]=1-p[i];let count=0;for(let i=0;i<p.length;i++){const v=p[i]?0:255;count+=p[i];d.data.set([v,v,v,255],4*i);}ctx.putImageData(d,0,0);fitImagePreview();$('ctImgInfo').textContent=`${w} × ${h} px | Cobertura: ${(100*count/p.length).toFixed(1)}%`;ranges.forEach(([id])=>$('ctV'+id).textContent=(val(id)-(id==='Intensity'||id==='Contrast'?100:0)));}
 function openImage(src,embedded=false){put(base,src);original=clone(base);put(oc,original);oc.hidden=true;ic.style.width='';ic.style.height='';ic.style.maxHeight='';ic.style.maxWidth='';selectImageTool(0);reset();history=[];redo=[];drawing=false;render();record();fitImagePreview();}async function loadImage(url,embedded=false){const im=new Image();im.src=url;await im.decode();if(!root.isConnected||!root.contains(ic))return;const c=mk(),s=Math.min(1,480/im.width,240/im.height);c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,c.width,c.height);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);openImage(c,embedded);}
 $('ctImgRanges').oninput=render;$('ctImgRanges').onchange=record;$('ctImgMode').onchange=()=>{render();record();};const btn=(name,fn)=>{const b=el('button','',name);b.onclick=fn;$('ctImgButtons').append(b);};const commit=c=>{put(base,c);render();record();};
 btn('DESFAZER',()=>{if(history.length>1){redo.push(history.pop());restore(history.at(-1));}});btn('REFAZER',()=>{if(redo.length){const s=redo.pop();history.push(s);restore(s);}});btn('GIRAR 90°',()=>{const c=mk();c.width=base.height;c.height=base.width;const x=c.getContext('2d');x.translate(c.width,0);x.rotate(Math.PI/2);x.drawImage(base,0,0);const s=Math.min(1,480/c.width,240/c.height);if(s<1){const n=mk();n.width=Math.round(c.width*s);n.height=Math.round(c.height*s);n.getContext('2d').drawImage(c,0,0,n.width,n.height);commit(n);}else commit(c);});for(const horizontal of [true,false])btn('ESPELHAR '+(horizontal?'H':'V'),()=>{const c=clone(base),x=c.getContext('2d');x.translate(horizontal?c.width:0,horizontal?0:c.height);x.scale(horizontal?-1:1,horizontal?1:-1);x.drawImage(base,0,0);commit(c);});
 btn('REDIMENSIONAR',()=>{const w=+prompt('Largura (1–480)',base.width),h=+prompt('Altura (1–240)',base.height);if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||w>480||h<1||h>240)return;const c=mk();c.width=w;c.height=h;c.getContext('2d').drawImage(base,0,0,w,h);commit(c);});function crop(l,t,w,h){if(w<1||h<1)return;const c=mk();c.width=w;c.height=h;c.getContext('2d').drawImage(base,l,t,w,h,0,0,w,h);commit(c);}btn('RECORTAR',()=>{const a=prompt('Esquerda, topo, direita, base (pixels)','0,0,0,0');if(a===null)return;const v=a.split(',').map(Number);if(v.length===4&&v.every(n=>Number.isInteger(n)&&n>=0))crop(v[0],v[1],base.width-v[0]-v[2],base.height-v[1]-v[3]);});btn('REMOVER MARGENS BRANCAS',()=>{const w=ic.width,h=ic.height,d=ic.getContext('2d').getImageData(0,0,w,h).data;let l=w,t=h,r=-1,b=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!d[(y*w+x)*4]){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}if(r>=l)crop(l,t,r-l+1,b-t+1);});btn('ADICIONAR MARGENS',()=>{const m=+prompt('Margem em pixels',4);if(!Number.isInteger(m)||m<0||base.width+2*m>480||base.height+2*m>240)return;const c=mk();c.width=base.width+2*m;c.height=base.height+2*m;const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,c.width,c.height);x.drawImage(base,m,m);commit(c);});btn('RESTAURAR ORIGINAL',()=>{reset();commit(original);});btn('COMPARAR ORIGINAL / TRATADA',()=>{oc.hidden=!oc.hidden;fitImagePreview();});btn('ZOOM',()=>{const zoom=ic.style.maxHeight==='none';ic.style.maxHeight=zoom?'100%':'none';ic.style.maxWidth=zoom?'100%':'none';ic.style.width=zoom?'auto':(ic.width*4)+'px';ic.style.height=zoom?'auto':(ic.height*4)+'px';if(zoom)fitImagePreview();});btn('LÁPIS',()=>{drawing=true;eraser=false;});btn('BORRACHA',()=>{drawing=true;eraser=true;});btn('SAIR DO DESENHO',()=>drawing=false);
 let last=null;function pixel(e){const r=ic.getBoundingClientRect(),x=Math.max(0,Math.min(base.width-1,Math.floor((e.clientX-r.left)*base.width/r.width))),y=Math.max(0,Math.min(base.height-1,Math.floor((e.clientY-r.top)*base.height/r.height)));const c=base.getContext('2d');c.fillStyle=eraser?'white':'black';const a=last||[x,y],n=Math.max(1,Math.abs(x-a[0]),Math.abs(y-a[1]));for(let i=0;i<=n;i++)c.fillRect(Math.round(a[0]+(x-a[0])*i/n),Math.round(a[1]+(y-a[1])*i/n),1,1);last=[x,y];render();}ic.onpointerdown=e=>{if(drawing){down=true;last=null;ic.setPointerCapture(e.pointerId);pixel(e);}};ic.onpointermove=e=>{if(down)pixel(e);};ic.onpointerup=ic.onpointercancel=()=>{if(down){down=false;last=null;record();}};
 const favs=()=>JSON.parse(localStorage.getItem('ctImageFavorites')||'{}');btn('SALVAR NOS FAVORITOS',()=>{const n=prompt('Nome do favorito');if(!n?.trim())return;try{const f=favs();f[n]=ic.toDataURL();localStorage.setItem('ctImageFavorites',JSON.stringify(f));}catch(e){alert('Não foi possível salvar favorito');}});$('ctFav').onclick=async()=>{const f=favs(),keys=Object.keys(f);if(!keys.length)return alert('Nenhum favorito salvo');const n=prompt(keys.map((k,i)=>`${i+1}. ${k}`).join('\n')+'\nDigite o número (negativo para excluir)');const i=Number(n);if(i<0&&keys[-i-1]&&confirm('Excluir favorito?')){delete f[keys[-i-1]];localStorage.setItem('ctImageFavorites',JSON.stringify(f));}else if(keys[i-1])await loadImage(f[keys[i-1]]);};
 const imgIcons={Modo:'<circle cx="12" cy="12" r="8"/><path d="M12 4v16"/>',Intensidade:'<path d="M12 3v18M5 6l14 12M5 18 19 6"/>',Brilho:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',Contraste:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/>',Nitidez:'<path d="m12 3 9 18H3z"/>',Espessura:'<path d="M4 6h16M4 12h16M4 18h16"/>','Limpar ruído':'<path d="m4 16 10-12 6 5-10 12H7zM10 21h11"/>',Suavizar:'<path d="M3 17Q7 3 12 12t9-5"/>','GIRAR 90°':'<path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/>','ESPELHAR H':'<path d="M12 3v18M3 7l6 5-6 5zm18 0-6 5 6 5z"/>','ESPELHAR V':'<path d="M3 12h18M7 3l5 6 5-6zm0 18 5-6 5 6z"/>',REDIMENSIONAR:'<path d="M4 4h16v16H4zM8 16l8-8m-5 0h5v5"/>',RECORTAR:'<path d="M6 3v15h15M3 6h15v15"/>','REMOVER MARGENS BRANCAS':'<path d="M3 3h18v18H3zM7 7h10v10H7z"/>','ADICIONAR MARGENS':'<path d="M3 3h18v18H3zM12 7v10M7 12h10"/>','RESTAURAR ORIGINAL':'<path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/>','COMPARAR ORIGINAL / TRATADA':'<path d="M3 5h18v14H3zM12 5v14"/>',ZOOM:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>','LÁPIS':'<path d="m4 20 2-6L17 3l4 4-11 11z"/>',BORRACHA:'<path d="m3 15 11-12 7 7-10 11H8z"/>','SAIR DO DESENHO':'<path d="M5 5h14v14H5z"/>','SALVAR NOS FAVORITOS':'<path d="m12 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>',DESFAZER:'<path d="M9 5 3 11l6 6M3 11h12a5 5 0 0 1 5 5"/>',REFAZER:'<path d="m15 5 6 6-6 6m6-6H9a5 5 0 0 0-5 5"/>'};
 function imageIconButton(b,name){b.title=name;b.setAttribute('aria-label',name);b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(imgIcons[name]||imgIcons.Modo)+'</svg><span></span>';b.querySelector('span').textContent=({'REMOVER MARGENS BRANCAS':'Remover margens','ADICIONAR MARGENS':'Adicionar margens','COMPARAR ORIGINAL / TRATADA':'Comparar','SALVAR NOS FAVORITOS':'Favoritos','RESTAURAR ORIGINAL':'Original','SAIR DO DESENHO':'Sair desenho'})[name]||name;}
 toolButtons.forEach((b,i)=>imageIconButton(b,toolLabels[i][0].replace('◐ ','')));
 const imageBar=$('ctImgTools'), imageActionBar=$('ctImgButtons');
 [...imageActionBar.querySelectorAll('button')].forEach(b=>{const name=b.textContent.trim();imageIconButton(b,name);if(name!=='DESFAZER'&&name!=='REFAZER'){const action=b.onclick;b.onclick=function(e){action.call(this,e);syncImageRanges();};imageBar.append(b);}else{b.dataset.imageHistory=name;}});
 const imageEffectLabel=el('label','','Efeito de imagem <select id="ctImageEffect"><option value="0">Normal — imagem preta</option><option value="3">Negativo — fundo preto</option><option value="11">Vazado — contorno</option><option value="12">Reticulado fino</option><option value="other" disabled>Outro modo de imagem</option></select>');
 $('ctImgContext').append(imageEffectLabel);imageEffectLabel.hidden=true;
 const imageEffectIndex=toolLabels.length;toolLabels.push(['Efeitos',imageEffectLabel]);
 const imageEffectButton=el('button','','Efeitos');imageEffectButton.type='button';imgIcons.Efeitos='<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>';imageIconButton(imageEffectButton,'Efeitos');toolButtons.push(imageEffectButton);imageBar.insertBefore(imageEffectButton,toolButtons[1]);imageEffectButton.onclick=()=>selectImageTool(imageEffectIndex);
 $('ctImageEffect').onchange=()=>{photoNegative=false;$('ctImgMode').value=$('ctImageEffect').value;render();record();};
 const reticleButtons=[];
 const reticleIcons={2:'<path d="M4 4h16v16H4z"/><path d="M4 8h16M4 16h16M8 4v16M16 4v16"/>',5:'<path d="M4 4h16v16H4z"/>'+Array.from({length:16},(_,i)=>`<circle cx="${6+i%4*4}" cy="${6+Math.floor(i/4)*4}" r=".65" fill="currentColor"/>`).join(''),6:'<path d="M4 4h16v16H4z"/><circle cx="8" cy="8" r="1.5" fill="currentColor"/><circle cx="16" cy="8" r="1.5" fill="currentColor"/><circle cx="8" cy="16" r="1.5" fill="currentColor"/><circle cx="16" cy="16" r="1.5" fill="currentColor"/>',7:'<path d="M4 4h16v16H4z"/><circle cx="8" cy="8" r="2.6" fill="currentColor"/><circle cx="16" cy="16" r="2.6" fill="currentColor"/>',8:'<path d="M4 4h16v16H4zM7 7h1m7 0h1M11 10h1m6 3h1M6 15h1m7 2h1"/>'};
 for(const i of [2,5,6,7,8]){const name=modes[i],b=el('button','',name);b.type='button';imgIcons[name]=reticleIcons[i];imageIconButton(b,name);b.onclick=()=>{selectImageTool(1);$('ctImgMode').value=String(i);$('ctImgMode').dispatchEvent(new Event('change',{bubbles:true}));};imageBar.insertBefore(b,toolButtons[1]);reticleButtons.push([i,b]);}
 photoButton=el('button','','Invertido / Fotolito');photoButton.type='button';imgIcons['Invertido / Fotolito']='<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7z" fill="currentColor"/>';imageIconButton(photoButton,'Invertido / Fotolito');photoButton.onclick=()=>{photoNegative=!photoNegative;render();record();};imageBar.insertBefore(photoButton,toolButtons[1]);
 function syncReticles(){const effectMode=$('ctImgMode').value;$('ctImageEffect').value=photoNegative?'other':['0','3','11','12'].includes(effectMode)?effectMode:'other';photoButton.classList.toggle('reticle-selected',photoNegative);photoButton.setAttribute('aria-pressed',String(photoNegative));for(const [i,b] of reticleButtons){const active=+$('ctImgMode').value===i;b.classList.toggle('reticle-selected',active);b.setAttribute('aria-pressed',String(active));}}
 const imgRangeViews=[];
 for(const [id,label,min,max,neutral] of ranges){const r=$('ctI'+id),parent=r.parentElement;const wrap=el('div','imgRangeWrap',''),percent=el('div','imgPercent',''),row=el('div','imgStepRow',''),minus=el('button','','−'),plus=el('button','','+'),zero=el('button','','ZERAR');minus.type=plus.type=zero.type='button';row.append(minus,r,plus);wrap.append(percent,row,zero);parent.append(wrap);function update(v){r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}));syncImageRanges();}minus.onclick=()=>update(Math.max(min,+r.value-1));plus.onclick=()=>update(Math.min(max,+r.value+1));zero.onclick=()=>update(neutral);imgRangeViews.push({r,percent,min,max,neutral,id});}
 function syncImageRanges(){for(const {r,percent,min,max,neutral,id} of imgRangeViews){const d=+r.value-neutral,span=d<0?neutral-min:max-neutral,p=span?Math.round(100*d/span):0;percent.textContent=(p>0?'+':'')+p+'%'+(id==='Stroke'?' · '+d+' px':'');}}
 // Margens de imagem e gerais: controles independentes, com vínculo opcional.
 let imageMarginSource=null, imageMarginValues=[0,0,0,0], marginMode=0;
 const imageMarginPanel=el('div','lucenaCompactMargins',''), imageMarginControls=[];
 imageMarginPanel.hidden=true;$('ctImgContext').append(imageMarginPanel);
 const imageMarginButton=el('button','','Margens da imagem'), generalMarginButton=el('button','','Margens gerais');
 for(const b of [imageMarginButton,generalMarginButton]){b.type='button';imgIcons[b.textContent]=imgIcons['ADICIONAR MARGENS'];imageIconButton(b,b.textContent);imageBar.append(b);}
 const marginTitle=el('strong','','Margens da imagem'), linkLabel=el('label','',''), linkMargins=document.createElement('input');linkMargins.type='checkbox';linkLabel.append(linkMargins,document.createTextNode(' Vincular quatro margens'));imageMarginPanel.append(marginTitle,linkLabel,el('div','','Ao atingir 480 × 240 px, a imagem é reduzida proporcionalmente para acomodar as margens.'));
 const originalSelectImageTool=selectImageTool;
 function closeMargins(){imageMarginPanel.hidden=true;for(const b of [imageMarginButton,generalMarginButton])b.classList.remove('active');imageMarginSource=null;}
 selectImageTool=function(i){closeMargins();originalSelectImageTool(i);};
 function imageMarginLimits(i){const dim=i<2?imageMarginSource.width:imageMarginSource.height;return [marginMode===1?0:-Math.floor((dim-1)/2),100];}
 function syncImageMargins(){if(!imageMarginSource)return;for(let i=0;i<4;i++){const {r,v}=imageMarginControls[i], [lo,hi]=imageMarginLimits(i);r.min=lo;r.max=hi;r.value=imageMarginValues[i];const n=imageMarginValues[i],span=n<0?-lo:hi;v.textContent=(span?Math.round(100*n/span):0)+'% · '+n+' px';}}
 function paintMargins(save){const [l,r,t,b]=imageMarginValues,c=mk(),sw=imageMarginSource.width,sh=imageMarginSource.height;const cw=sw+Math.min(0,l)+Math.min(0,r),ch=sh+Math.min(0,t)+Math.min(0,b),pl=Math.max(0,l),pr=Math.max(0,r),pt=Math.max(0,t),pb=Math.max(0,b);const scale=Math.min(1,(480-pl-pr)/cw,(240-pt-pb)/ch),dw=Math.max(1,Math.floor(cw*scale)),dh=Math.max(1,Math.floor(ch*scale));c.width=dw+pl+pr;c.height=dh+pt+pb;const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,c.width,c.height);x.drawImage(imageMarginSource,Math.max(0,-l),Math.max(0,-t),cw,ch,pl,pt,dw,dh);put(base,c);syncImageMargins();render();if(save)record();}
 function applyImageMargins(i,value,save){if(!imageMarginSource)return;if(linkMargins.checked){const lo=Math.max(...[0,1,2,3].map(j=>imageMarginLimits(j)[0]));imageMarginValues.fill(Math.max(lo,Math.min(100,value)));}else{const [lo,hi]=imageMarginLimits(i);imageMarginValues[i]=Math.max(lo,Math.min(hi,value));}syncImageMargins();paintMargins(save);}
 linkMargins.onchange=()=>{if(linkMargins.checked&&imageMarginSource)applyImageMargins(0,imageMarginValues[0],true);};
 for(const [i,name] of ['Esquerda','Direita','Superior','Inferior'].entries()){const label=el('div','',''),heading=el('div','',''),v=el('div','imgPercent','0 px'),row=el('div','imgStepRow',''),r=el('input','',''),minus=el('button','','−'),plus=el('button','','+'),zero=el('button','','ZERAR');heading.textContent=name+' (px)';r.type='range';r.step=1;minus.type=plus.type=zero.type='button';row.append(minus,r,plus);label.append(heading,v,row,zero);label.style.cssText='padding:6px;text-align:center';imageMarginPanel.append(label);imageMarginControls.push({r,v});r.oninput=()=>applyImageMargins(i,+r.value,false);r.onchange=()=>record();minus.onclick=()=>applyImageMargins(i,imageMarginValues[i]-1,true);plus.onclick=()=>applyImageMargins(i,imageMarginValues[i]+1,true);zero.onclick=()=>applyImageMargins(i,0,true);}
 const zeroAll=el('button','','ZERAR MARGENS');zeroAll.type='button';zeroAll.onclick=()=>{if(imageMarginSource){imageMarginValues.fill(0);paintMargins(true);}};imageMarginPanel.append(zeroAll);
 function openMargins(mode){if(!imageMarginPanel.hidden&&marginMode===mode)return;closeMargins();originalSelectImageTool(-1);marginMode=mode;imageMarginSource=mk();put(imageMarginSource,base);imageMarginValues=[0,0,0,0];linkMargins.checked=false;marginTitle.textContent=mode?'Margens gerais — adicionar espaço':'Margens da imagem — recortar ou adicionar';imageMarginPanel.hidden=false;[imageMarginButton,generalMarginButton][mode].classList.add('active');syncImageMargins();}
 imageMarginButton.onclick=()=>openMargins(0);generalMarginButton.onclick=()=>openMargins(1);
 for(const b of imageBar.querySelectorAll('button'))if(b!==imageMarginButton&&b!==generalMarginButton)b.addEventListener('click',()=>{if(!imageMarginPanel.hidden){closeMargins();originalSelectImageTool(0);}},true);
 for(const id of ['proUndo','proRedo','proRestore','proClear','proReset'])$(id)?.addEventListener('click',()=>{if(!imageMarginPanel.hidden)selectImageTool(0);},true);
 // Correções funcionais do editor de imagem no Electron: sem prompt nativo.
 const imgAction=name=>[...imageBar.querySelectorAll('button')].find(b=>b.title===name);
 const imgForm=el('div','','');imgForm.hidden=true;$('ctImgContext').append(imgForm);
 const imgNotice=el('div','','');imgNotice.style.cssText='font-size:12px;color:#1246bc;padding:4px';$('ctImgContext').append(imgNotice);
 function imgFields(title,fields,apply){imgForm.replaceChildren();imgForm.hidden=false;originalSelectImageTool(-1);const h=el('strong','',title);imgForm.append(h);const inputs=fields.map(([name,value,max])=>{const l=el('label','',name+' '),i=document.createElement('input');i.type=max?'number':'text';i.value=value;if(max){i.min=0;i.max=max;i.step=1;}l.append(i);imgForm.append(l);return i;});const ok=el('button','','APLICAR'),cancel=el('button','','CANCELAR');ok.type=cancel.type='button';imgForm.append(ok,cancel);ok.onclick=()=>{try{apply(inputs.map(i=>i.value));imgForm.hidden=true;}catch(e){imgNotice.textContent=e.message;}};cancel.onclick=()=>{imgForm.hidden=true;};}
 const integer=(v,min,max)=>{const n=Number(v);if(v===''||!Number.isInteger(n)||n<min||n>max)throw Error('Valor permitido: '+min+' a '+max+' px');return n;};
 function imageDimensions(w,h){if(w<1||h<1||w>480||h>240)throw Error('Dimensões permitidas: 1–480 × 1–240 px. Reduza a imagem antes de acrescentar margens.');}
 imgAction('REDIMENSIONAR').onclick=()=>imgFields('Redimensionar',[['Largura',base.width,480],['Altura',base.height,240]],v=>{const w=integer(v[0],1,480),h=integer(v[1],1,240),c=mk();c.width=w;c.height=h;c.getContext('2d').drawImage(base,0,0,w,h);commit(c);});
 imgAction('RECORTAR').onclick=()=>imgFields('Recortar em pixels',[['Esquerda',0,479],['Superior',0,239],['Direita',0,479],['Inferior',0,239]],v=>{const [l,t,r,b]=v.map((n,i)=>integer(n,0,i%2?239:479));imageDimensions(base.width-l-r,base.height-t-b);crop(l,t,base.width-l-r,base.height-t-b);});
 imgAction('ADICIONAR MARGENS').onclick=()=>imgFields('Adicionar margem branca',[['Margem em pixels',4,239]],v=>{const m=integer(v[0],0,239);imageDimensions(base.width+2*m,base.height+2*m);const c=mk();c.width=base.width+2*m;c.height=base.height+2*m;const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,c.width,c.height);x.drawImage(base,m,m);commit(c);});
 const removeMargin=imgAction('REMOVER MARGENS BRANCAS'),oldRemoveMargin=removeMargin.onclick;removeMargin.onclick=function(e){const w=base.width,h=base.height;oldRemoveMargin.call(this,e);imgNotice.textContent=w===base.width&&h===base.height?'Nenhuma margem branca externa encontrada.':'Margens removidas: '+base.width+' × '+base.height+' px';};
 imgAction('SALVAR NOS FAVORITOS').onclick=()=>imgFields('Salvar favorito',[['Nome','',0]],v=>{const n=v[0].trim();if(!n)throw Error('Digite o nome do favorito.');const f=favs();f[n]=ic.toDataURL();localStorage.setItem('ctImageFavorites',JSON.stringify(f));imgNotice.textContent='Favorito salvo: '+n;});
 function drawMode(mode){drawing=mode!==0;eraser=mode===2;down=false;last=null;ic.style.cursor=drawing?'crosshair':'default';for(const [n,m] of [['LÁPIS',1],['BORRACHA',2],['SAIR DO DESENHO',0]])imgAction(n).classList.toggle('active',mode===m&&mode!==0);imgNotice.textContent=mode===1?'Lápis ativo: arraste sobre a imagem.':mode===2?'Borracha ativa: arraste sobre a imagem.':'Modo desenho encerrado.';}
 imgAction('LÁPIS').onclick=()=>drawMode(1);imgAction('BORRACHA').onclick=()=>drawMode(2);imgAction('SAIR DO DESENHO').onclick=()=>drawMode(0);
 ic.style.pointerEvents='auto';ic.style.touchAction='none';ic.style.webkitAppRegion='no-drag';ic.onpointerdown=e=>{if(!drawing)return;e.preventDefault();e.stopPropagation();down=true;last=null;ic.setPointerCapture(e.pointerId);pixel(e);};
 for(const b of imageBar.querySelectorAll('button'))b.addEventListener('click',()=>{imgForm.hidden=true;imgNotice.textContent='';if(drawing&&!['LÁPIS','BORRACHA','SAIR DO DESENHO'].includes(b.title))drawMode(0);},true);
 // Remover ferramentas de desenho somente da faixa do editor de imagens.
 for(const name of ['LÁPIS','BORRACHA','SAIR DO DESENHO']){const b=imgAction(name);b.hidden=true;b.style.setProperty('display','none','important');}
 const imgRenderBase=render;render=function(){imgRenderBase();syncImageRanges();syncReticles();};syncImageRanges();
 let imageTexts=[], imageTextSelected=-1, imageTextDrag=null;
 const textOverlayPanel=el('div','','<strong>Texto livre sobre a imagem</strong><div class="cttools"><button type="button" id="itAdd">+ ADICIONAR TEXTO</button><button type="button" id="itDelete">EXCLUIR TEXTO</button></div><label>Selecionar texto<select id="itSelect"></select></label><label>Conteúdo<textarea id="itValue" rows="2"></textarea></label><div class="cttools"><label>Fonte<select id="itFont"></select></label><label>Tamanho (px)<input id="itSize" type="number" min="6" max="150" value="24"></label><label>Rotação (°)<input id="itAngle" type="number" min="-360" max="360" value="0"></label></div><label>Efeito<select id="itEffect"><option>Preto</option><option>Branco</option><option>Negativo</option><option>Vazado</option><option>Reticulado fino</option></select></label><label><input id="itBold" type="checkbox"> Negrito</label><label><input id="itItalic" type="checkbox"> Itálico</label><p>Arraste o texto diretamente na imagem. Use as margens para criar espaço adicional.</p>');
 textOverlayPanel.hidden=true;$('ctImgContext').append(textOverlayPanel);
 const textOverlayButton=el('button','','');textOverlayButton.type='button';textOverlayButton.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 5h16M12 5v15M8 20h8M4 5v3m16-3v3"/></svg><span>Texto livre</span>';imageBar.append(textOverlayButton);
 for(const f of ['Arial','Verdana','Tahoma','Calibri','Georgia','Times New Roman','Courier New','Impact','Segoe UI','Arial Black'])$('itFont').add(new Option(f,f));
 function syncOverlay(){const s=$('itSelect');s.replaceChildren();imageTexts.forEach((o,i)=>s.add(new Option((i+1)+'. '+o.text.slice(0,35),i)));s.value=String(imageTextSelected);const o=imageTexts[imageTextSelected];for(const id of ['itValue','itFont','itSize','itAngle','itEffect','itBold','itItalic','itDelete'])$(id).disabled=!o;if(o){$('itValue').value=o.text;$('itFont').value=o.font;$('itSize').value=o.size;$('itAngle').value=o.angle;$('itEffect').value=o.effect;$('itBold').checked=o.bold;$('itItalic').checked=o.italic;}}
 function hideOverlay(){textOverlayPanel.hidden=true;textOverlayButton.classList.remove('active');}
 for(const b of imageBar.querySelectorAll('button'))if(b!==textOverlayButton)b.addEventListener('click',hideOverlay);
 textOverlayButton.onclick=()=>{closeMargins();imgForm.hidden=true;originalSelectImageTool(-1);textOverlayPanel.hidden=false;textOverlayButton.classList.add('active');syncOverlay();};
 const overlayRenderBase=render;
 function overlayFont(o){return `${o.italic?'italic ':''}${o.bold?'bold ':''}${o.size}px "${o.font}"`;}
 function overlayBounds(g,o){g.font=overlayFont(o);const lines=o.text.split('\n');return [Math.max(4,...lines.map(t=>g.measureText(t).width+4)),Math.max(4,lines.length*o.size*1.2+4)];}
 render=function(){overlayRenderBase();updateBitmapInkBounds();if(workspaceW||bitmapObject.deleted||bitmapObject.x||bitmapObject.y||bitmapObject.sx!==1||bitmapObject.sy!==1){const source=mk();source.width=ic.width;source.height=ic.height;source.getContext('2d').drawImage(ic,0,0);if(workspaceW){ic.width=Math.max(source.width,workspaceW);ic.height=Math.max(source.height,workspaceH);}const g=ic.getContext('2d');g.setTransform(1,0,0,1,0,0);g.fillStyle='white';g.fillRect(0,0,ic.width,ic.height);if(!bitmapObject.deleted){g.imageSmoothingEnabled=false;g.drawImage(source,bitmapObject.x,bitmapObject.y,source.width*bitmapObject.sx,source.height*bitmapObject.sy);}}const layer=mk();layer.width=ic.width;layer.height=ic.height;const g=layer.getContext('2d'),out=ic.getContext('2d');for(const o of imageTexts){g.clearRect(0,0,layer.width,layer.height);g.save();g.translate(o.x,o.y);g.rotate(o.angle*Math.PI/180);g.scale(o.sx||1,o.sy||1);const [w,h]=overlayBounds(g,o);g.textBaseline='top';g.fillStyle='black';g.strokeStyle='black';g.lineWidth=1;if(o.effect==='Negativo'){g.fillRect(0,0,w,h);g.fillStyle='white';}else if(o.effect==='Branco')g.fillStyle='white';o.text.split('\n').forEach((t,i)=>{const y=2+i*o.size*1.2;if(o.effect==='Vazado')g.strokeText(t,2,y);else g.fillText(t,2,y);});g.restore();const d=g.getImageData(0,0,layer.width,layer.height),a=d.data;for(let i=0;i<a.length;i+=4){if(a[i+3]<128||(o.effect==='Reticulado fino'&&((i/4%layer.width|0)+(i/4/layer.width|0))%2)){a[i+3]=0;continue;}const v=a[i]<128?0:255;a.set([v,v,v,255],i);}g.putImageData(d,0,0);out.drawImage(layer,0,0);}const a=out.getImageData(0,0,ic.width,ic.height).data;let black=0;for(let i=0;i<a.length;i+=4)if(a[i]<128)black++;$('ctImgInfo').textContent=`${ic.width} × ${ic.height} px | Cobertura: ${(100*black/(a.length/4)).toFixed(1)}%`;};
 $('itAdd').onclick=()=>{imageTexts.push({text:'Novo texto',x:2,y:2,size:Math.min(24,Math.max(6,Math.floor(ic.height/3))),font:'Arial',angle:0,effect:'Preto',bold:false,italic:false});imageTextSelected=imageTexts.length-1;syncOverlay();render();$('itValue').focus();$('itValue').select();};
 $('itDelete').onclick=()=>{if(imageTextSelected<0)return;imageTexts.splice(imageTextSelected,1);imageTextSelected=imageTexts.length-1;syncOverlay();render();};$('itSelect').onchange=()=>{imageTextSelected=+$('itSelect').value;syncOverlay();};
 for(const [id,key] of [['itValue','text'],['itFont','font'],['itSize','size'],['itAngle','angle'],['itEffect','effect'],['itBold','bold'],['itItalic','italic']])$(id).addEventListener('input',()=>{const o=imageTexts[imageTextSelected];if(!o)return;const e=$(id);o[key]=e.type==='checkbox'?e.checked:e.type==='number'?Math.max(+e.min,Math.min(+e.max,+e.value)):e.value;if(key==='text')$('itSelect').options[imageTextSelected].textContent=(imageTextSelected+1)+'. '+o.text.slice(0,35);render();});
 function overlayPoint(e){const r=ic.getBoundingClientRect();return [(e.clientX-r.left)*ic.width/r.width,(e.clientY-r.top)*ic.height/r.height];}
 // Seleção visual independente do bitmap exportado.
 const selectionTool=el('button','','↖ Selecionar objeto');selectionTool.type='button';imageBar.prepend(selectionTool);
 const selectionPanel=el('div','','<button type="button" id="itDeleteObject" style="background:#c62828!important;color:white!important">✕ EXCLUIR OBJETO</button>');selectionPanel.hidden=true;$('ctImgContext').append(selectionPanel);const expandArea=el('button','','AMPLIAR ÁREA DE TRABALHO');expandArea.type='button';expandArea.style.marginLeft='8px';selectionPanel.append(expandArea);expandArea.onclick=()=>{const stage=$('ctImgStage'),ratio=Math.max(1,(stage.clientWidth-24)/Math.max(1,stage.clientHeight-20));const targetW=Math.min(4096,Math.max(ic.width+64,Math.ceil(ic.height*ratio),Math.ceil(ic.width*1.5)));const targetH=Math.min(4096,ic.height+Math.max(8,Math.ceil(ic.height*.1)));const dx=Math.floor((targetW-ic.width)/2),dy=Math.floor((targetH-ic.height)/2);if(targetW===ic.width&&targetH===ic.height)return alert('Limite da área de trabalho atingido.');workspaceW=targetW;workspaceH=targetH;bitmapObject.x+=dx;bitmapObject.y+=dy;for(const o of imageTexts){o.x+=dx;o.y+=dy;}render();};
 let selectingImageObject=false,objectGesture=null, bitmapSelected=false;
 let workspaceW=0,workspaceH=0;
 const bitmapObject={x:0,y:0,sx:1,sy:1,angle:0,deleted:false};
 function currentImageObject(){return bitmapSelected?bitmapObject:imageTexts[imageTextSelected];}
 let bitmapInk={x:0,y:0,w:1,h:1};
 function updateBitmapInkBounds(){const w=ic.width,h=ic.height,a=ic.getContext('2d').getImageData(0,0,w,h).data;let l=w,t=h,r=-1,b=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(a[i+3]>127&&a[i]<128){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}}bitmapInk=r<0?{x:0,y:0,w,h}:{x:l,y:t,w:r-l+1,h:b-t+1};}
 function objectBounds(o){return o===bitmapObject?[bitmapInk.w,bitmapInk.h]:overlayBounds(ic.getContext('2d'),o);}
 function visibleOrigin(o){return o===bitmapObject?{x:o.x+bitmapInk.x*o.sx,y:o.y+bitmapInk.y*o.sy}:{x:o.x,y:o.y};}
 function resetBitmapObject(){workspaceW=workspaceH=0;Object.assign(bitmapObject,{x:0,y:0,sx:1,sy:1,angle:0,deleted:false});bitmapSelected=false;}
 const outline=document.createElement('div');outline.style.cssText='position:absolute;pointer-events:none;overflow:visible;z-index:5;display:none;background:transparent!important;box-shadow:none!important;border:0!important;padding:0;margin:0';const selectionWrap=$('ctImgStage');selectionWrap.append(outline);outline.style.setProperty('background','transparent','important');

 function selectionActive(){return selectingImageObject||!textOverlayPanel.hidden;}
 function updateObjectOutline(){const o=currentImageObject(),r=ic.getBoundingClientRect(),stage=selectionWrap,sr=stage.getBoundingClientRect();outline.style.display=selectionActive()&&o&&r.width&&r.height?'block':'none';$('itDeleteObject').disabled=!o;if(outline.style.display==='none')return;const sx=r.width/ic.width,sy=r.height/ic.height;const [w,h]=objectBounds(o),origin=visibleOrigin(o);outline.style.left=(r.left-sr.left-stage.clientLeft+stage.scrollLeft+origin.x*sx)+'px';outline.style.top=(r.top-sr.top-stage.clientTop+stage.scrollTop+origin.y*sy)+'px';outline.style.width=w*(o.sx||1)*sx+'px';outline.style.height=h*(o.sy||1)*sy+'px';outline.style.transformOrigin='0 0';outline.style.transform='rotate('+o.angle+'deg)';outline.replaceChildren();const border=document.createElement('div');border.style.cssText='position:absolute;inset:0;border:1px dashed #193bd1;background:transparent!important;pointer-events:none;box-shadow:none';outline.append(border);for(const [x,y] of [[0,0],[.5,0],[1,0],[0,.5],[1,.5],[0,1],[.5,1],[1,1]]){const h=document.createElement('span');h.dataset.handle=x+','+y;h.style.cssText='position:absolute;width:8px;height:8px;background:#193bd1!important;border:1px solid white;box-sizing:border-box;transform:translate(-50%,-50%);pointer-events:auto;cursor:crosshair;touch-action:none';h.style.left=x*100+'%';h.style.top=y*100+'%';outline.append(h);}}
 const renderWithObjects=render;render=function(){renderWithObjects();if(workspaceW)fitImagePreview();updateObjectOutline();};
 const ro2=new ResizeObserver(updateObjectOutline);ro2.observe(ic);$('ctImgStage').addEventListener('scroll',updateObjectOutline);
 function stopSelection(){bitmapSelected=false;selectingImageObject=false;selectionPanel.hidden=true;selectionTool.classList.remove('active');updateObjectOutline();}
 for(const b of imageBar.querySelectorAll('button'))if(b!==selectionTool)b.addEventListener('click',stopSelection);
 selectionTool.onclick=()=>{hideOverlay();closeMargins();imgForm.hidden=true;originalSelectImageTool(-1);drawing=false;selectingImageObject=true;selectionPanel.hidden=false;selectionTool.classList.add('active');objectGesture=null;down=false;updateObjectOutline();requestAnimationFrame(updateObjectOutline);};
 $('itDeleteObject').onclick=()=>{if(bitmapSelected){bitmapObject.deleted=true;bitmapSelected=false;render();}else $('itDelete').click();updateObjectOutline();};
 const oldSyncOverlay=syncOverlay;syncOverlay=function(){oldSyncOverlay();updateObjectOutline();};
 function localPoint(o,x,y){const a=-o.angle*Math.PI/180,dx=x-o.x,dy=y-o.y;return [dx*Math.cos(a)-dy*Math.sin(a),dx*Math.sin(a)+dy*Math.cos(a)];}
 ic.addEventListener('pointerdown',e=>{if(!selectionActive()||drawing)return;const [x,y]=overlayPoint(e);bitmapSelected=false;imageTextSelected=-1;for(let i=imageTexts.length-1;i>=0;i--){const o=imageTexts[i],[u,v]=localPoint(o,x,y),[w,h]=overlayBounds(ic.getContext('2d'),o);if(u>=0&&v>=0&&u<=w*(o.sx||1)&&v<=h*(o.sy||1)){imageTextSelected=i;objectGesture={kind:'move',x,y,o:{...o}};ic.setPointerCapture(e.pointerId);e.preventDefault();break;}}if(imageTextSelected<0&&selectingImageObject&&!bitmapObject.deleted){const o=bitmapObject;const v=visibleOrigin(o);if(x>=v.x&&y>=v.y&&x<=v.x+bitmapInk.w*o.sx&&y<=v.y+bitmapInk.h*o.sy){bitmapSelected=true;objectGesture={kind:'move',x,y,o:{...o}};ic.setPointerCapture(e.pointerId);e.preventDefault();}}syncOverlay();});
 outline.addEventListener('pointerdown',e=>{const handle=e.target.dataset.handle,o=currentImageObject();if(!handle||!o)return;const [hx,hy]=handle.split(',').map(Number),[w,h]=objectBounds(o);objectGesture={kind:'resize',hx,hy,w,h,o:{...o,...visibleOrigin(o)}};ic.setPointerCapture(e.pointerId);e.preventDefault();});
 ic.addEventListener('pointermove',e=>{const d=objectGesture,o=currentImageObject();if(!d||!o)return;if(!(e.buttons&1)){objectGesture=null;return;}const [x,y]=overlayPoint(e);if(d.kind==='move'){const [w,h]=objectBounds(o);const ox=o===bitmapObject?bitmapInk.x*o.sx:0,oy=o===bitmapObject?bitmapInk.y*o.sy:0;o.x=Math.max(0,Math.min(Math.max(0,ic.width-w*(o.sx||1)),d.o.x+ox+x-d.x))-ox;o.y=Math.max(0,Math.min(Math.max(0,ic.height-h*(o.sy||1)),d.o.y+oy+y-d.y))-oy;}else{const [u,v]=localPoint(d.o,x,y),W=d.w*(d.o.sx||1),H=d.h*(d.o.sy||1);let nw=d.hx===.5?W:Math.max(4,d.hx===0?W-u:u),nh=d.hy===.5?H:Math.max(4,d.hy===0?H-v:v);if(d.hx!==.5&&d.hy!==.5){const scale=Math.max(.05,Math.min(nw/W,nh/H));nw=W*scale;nh=H*scale;}o.sx=nw/d.w;o.sy=nh/d.h;const dx=d.hx===0?W-nw:0,dy=d.hy===0?H-nh:0,a=d.o.angle*Math.PI/180;o.x=d.o.x+dx*Math.cos(a)-dy*Math.sin(a);o.y=d.o.y+dx*Math.sin(a)+dy*Math.cos(a);if(o===bitmapObject){o.x-=bitmapInk.x*o.sx;o.y-=bitmapInk.y*o.sy;}}render();});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])ic.addEventListener(ev,()=>objectGesture=null);
 const overlayOpenImage=openImage;openImage=function(...args){resetBitmapObject();imageTexts=[];imageTextSelected=-1;hideOverlay();stopSelection();return overlayOpenImage(...args);};
const picker=$('pickPro');function pick(accept,fn){picker.accept=accept;picker.onchange=async()=>{const f=picker.files[0];picker.value='';if(f)try{await fn(f)}catch(e){alert(e.message)}};picker.click();}async function importImage(f){const u=URL.createObjectURL(f);try{await loadImage(u,true)}finally{URL.revokeObjectURL(u)}}
const imp=el('button','','Importar imagem');$('ctImgTools').before(imp);imp.onclick=()=>pick('image/*',importImage);$('ctImgTools').after($('ctImgContext'));$('proUndo').onclick=()=>imageActionBar.querySelector('[data-image-history="DESFAZER"]').click();$('proRedo').onclick=()=>imageActionBar.querySelector('[data-image-history="REFAZER"]').click();$('proReset').onclick=()=>{reset();render();record()};$('proClear').onclick=()=>{const c=mk();c.width=480;c.height=150;c.getContext('2d').fillStyle='white';c.getContext('2d').fillRect(0,0,480,150);openImage(c,true)};
$('ctImgApply').onclick=()=>{if(!latest.current.disabled)latest.current.onBitmap(ic,'imagem_tratada.bmp','imagens')};$('ctImgCancel').onclick=()=>latest.current.onUniversalClose?.();$('proImportBmp').onclick=()=>pick('.bmp',importImage);
async function saveFile(name,data,type){if(Capacitor.isNativePlatform()){const blob=new Blob([data],{type});const encoded=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(blob)});const {uri}=await Filesystem.writeFile({path:name,data:encoded,directory:Directory.Cache});await Share.share({files:[uri]});}else{const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}}
$('proExportBmp').onclick=()=>saveFile('imagem.bmp',latest.current.encodeBitmap(ic),'image/bmp').catch(e=>alert(e.message));$('proExportJson').onclick=()=>saveFile('imagem.json',JSON.stringify({type:'CT120-image-pro',version:1,base:base.toDataURL(),original:original.toDataURL(),r:ranges.map(([id])=>val(id)),m:$('ctImgMode').value,negative:photoNegative,n:$('ctNoise').checked,s:$('ctSmooth').checked,texts:imageTexts,bitmap:bitmapObject,workspaceW,workspaceH}),'application/json').catch(e=>alert(e.message));$('proImportJson').onclick=()=>pick('.json',async f=>{const j=JSON.parse(await f.text());if(j.type!=='CT120-image-pro'||j.version!==1)throw Error('Projeto de imagem inválido');await loadImage(j.base,true);const im=new Image();im.src=j.original;await im.decode();original=mk();original.width=im.width;original.height=im.height;original.getContext('2d').drawImage(im,0,0);put(oc,original);ranges.forEach(([id],i)=>$('ctI'+id).value=j.r[i]);$('ctImgMode').value=j.m;photoNegative=j.negative;$('ctNoise').checked=j.n;$('ctSmooth').checked=j.s;imageTexts=j.texts||[];Object.assign(bitmapObject,j.bitmap);workspaceW=j.workspaceW||0;workspaceH=j.workspaceH||0;render();record()});$('proClear').click();let active=true;const selectedPreview=latest.current.preview;if(selectedPreview){loadImage(selectedPreview,true).catch(()=>{if(active)alert('Não foi possível carregar a imagem selecionada.');});}const finalRow=$('ctImgApply').parentElement;finalRow.classList.add('ct-pro-final');const scrollArea=document.createElement('div');scrollArea.className='ct-pro-scroll';for(const node of Array.from(root.childNodes)){if(node!==finalRow)scrollArea.append(node);}root.prepend(scrollArea);return()=>{active=false;ro.disconnect();ro2.disconnect();root.replaceChildren()};},[]);return <div className="modal-overlay ct-pro-overlay"><div className="variable-modal effect-modal ct-universal ct-pro-shell">{props.universalTabs}<h2 style={{color:'#1539ce'}}>EDITOR DE IMAGEM PRO</h2><style>{CSS}</style><div className="image-pro-native" ref={host}/></div></div>;}
