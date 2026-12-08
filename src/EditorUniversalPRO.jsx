import {useEffect,useRef,useState} from 'react'
import editorHTML from './EditorUniversalPRO.html?raw'

// A tela principal pertence ao App.jsx; o iframe exibe apenas os diálogos do editor.
const embeddedHTML=editorHTML.replace(/<head>/i,'<head><style>body > .container{visibility:hidden!important;pointer-events:none!important}body{overflow:hidden!important}dialog[open]{visibility:visible!important;pointer-events:auto!important}</style>')

export default function EditorUniversalPRO({preview,editableImage,onBitmap,onClose}){
 const frame=useRef(null), [error,setError]=useState(''),[opened,setOpened]=useState(false)
 const callbacks=useRef({onBitmap,onClose,preview,editableImage}); callbacks.current={onBitmap,onClose,preview,editableImage}
 const start=()=>frame.current?.contentWindow?.postMessage({ctUniversalStart:true,preview:callbacks.current.preview,editableImage:callbacks.current.editableImage},'*')
 useEffect(()=>{
  let alive=true
  async function receive(e){
   if(e.source!==frame.current?.contentWindow||e.data?.ctUniversal!==true)return
   const m=e.data
   try{
    if(m.type==='ready')start()
    else if(m.type==='opened')setOpened(true)
    else if(m.type==='close')callbacks.current.onClose()
    else if(m.type==='error')setError(m.message)
    else if(m.type==='apply'){
     const im=new Image();im.src='data:image/bmp;base64,'+m.data;await im.decode()
     if(!alive)return
     const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight
     const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0)
     callbacks.current.onBitmap(c,m.name||'universal.bmp',m.editableImage||null)
    }
   }catch(err){if(alive)setError(String(err.message||err))}
  }
  window.addEventListener('message',receive)
  const timer=setInterval(()=>start(),500)
  const deadline=setTimeout(()=>{if(alive)setError('Não foi possível iniciar o Editor Universal. Volte e tente novamente.')},15000)
  function stop(e){if(e.source===frame.current?.contentWindow&&e.data?.ctUniversal===true&&['opened','error','close'].includes(e.data.type)){clearInterval(timer);clearTimeout(deadline)}}
  window.addEventListener('message',stop)
  return()=>{alive=false;clearInterval(timer);clearTimeout(deadline);window.removeEventListener('message',receive);window.removeEventListener('message',stop)}
 },[])
 return <div role="dialog" aria-label="Editor Universal PRO" style={{position:'fixed',inset:0,zIndex:10000,background:opened||error?'white':'transparent',pointerEvents:opened||error?'auto':'none',display:'flex',flexDirection:'column',padding:'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'}}>
  <iframe ref={frame} title="Editor Universal PRO" srcDoc={embeddedHTML} onLoad={start} style={{border:0,width:'100%',flex:1,minHeight:0,visibility:opened?'visible':'hidden'}}/>
  {error&&<div style={{padding:8,color:'#a00'}}>{error}<button onClick={onClose}>VOLTAR</button></div>}
 </div>
}
