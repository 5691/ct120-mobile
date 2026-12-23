import EditorUniversalPRO from './EditorUniversalPRO.jsx'
import { flushSync } from 'react-dom'
import { organizarLeitura } from './organizarLeitura.mjs'
import GeradorCodigos from './GeradorCodigos.jsx'
import TesteImpressao from './TesteImpressao.jsx'
import { Fragment, useEffect, useRef, useState } from 'react'
import { BleClient } from '@capacitor-community/bluetooth-le'
import { CapacitorBarcodeScanner, CapacitorBarcodeScannerTypeHint } from '@capacitor/barcode-scanner'
import './App.css'

const SERVICE_UUID = '0000fff0-0000-1000-8000-00805f9b34fb'
const NOTIFY_UUID  = '0000fff1-0000-1000-8000-00805f9b34fb'
const WRITE_UUID   = '0000fff2-0000-1000-8000-00805f9b34fb'

const RELE_NAME = 'LUCENAART-PRINT'
const RELE_SERVICE_UUID = '0000fff0-0000-1000-8000-00805f9b34fb'
const RELE_WRITE_UUID = '0000fff2-0000-1000-8000-00805f9b34fb'

const nomeImagemVisivel = nome => String(nome || '').replace(/\.bmp$/i, '') || 'Imagem'

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

const iconPaths = {"save": "M4 3h14l3 3v15H3V3h1 M7 3v7h10V3 M7 21v-8h10v8", "folder": "M3 6h7l2 3h9v11H3z", "send": "M3 10l18-7-7 18-4-8z M10 13L21 3", "trash": "M4 6h16 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7", "texto": "M5 5h14 M12 5v14 M8 19h8 M5 5v3 M19 5v3", "variaveis": "M9 3H7l-1 7-3 2 3 2 1 7h2 M15 3h2l1 7 3 2-3 2-1 7h-2", "codigos": "M3 4v16 M6 4v16 M10 4v16 M12 4v16 M16 4v16 M21 4v16", "imagens": "M3 3h18v18H3z M3 17l6-6 4 4 3-3 5 5 M7 7h2v2H7z", "grid": "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z", "novo": "M5 3h10l4 4v7 M5 3v18h8 M15 3v5h4 M8 12h7 M18 15v8 M14 19h8", "printer": "M6 8V3h12v5 M6 17H3V8h18v9h-3 M6 14h12v7H6z M17 11h1"}
Object.assign(iconPaths,{link:'M10 13l4-4 M8 16l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0 M16 8l2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0',list:'M9 6h12 M9 12h12 M9 18h12 M3 6l1 1 2-2 M3 12l1 1 2-2 M3 18l1 1 2-2',settings:'M12 2v4 M12 18v4 M2 12h4 M18 12h4 M5 5l3 3 M16 16l3 3 M5 19l3-3 M16 8l3-3 M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8'});
Object.assign(iconPaths,{scan:'M3 8V3h5m8 0h5v5m0 8v5h-5M8 21H3v-5M7 8v8m3-8v8m4-8v8m3-8v8',camera:'M3 7h4l2-3h6l2 3h4v14H3z M12 10a4 4 0 1 0 0 8a4 4 0 1 0 0-8'})
const ctIOSLayout = typeof navigator !== 'undefined' && (/iPhone|iPod|iPad/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
const moreButton={display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:5,minHeight:72,width:'100%',minWidth:0,borderRadius:7,whiteSpace:'normal',fontSize:11,lineHeight:1.15,padding:'6px 3px',background:'linear-gradient(#244ce8,#1035cf)'};
function Icon({name}) { return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={iconPaths[name] || iconPaths.grid}/></svg> }


const gruposIconesPRO = {'Setas e direção':'← ↑ → ↓ ↔ ↕ ↖ ↗ ↘ ↙','Marcação e formas':'✓ ✗ ★ ☆ ● ○ ▲ △ ■ □ ◆ ◇','Embalagem e manuseio':'⚠ ♻ ☂ ↑↑ ⚡','Segurança e indústria':'⚠ ⚡ ☠ ☢ ☣ ⊘ !','Embalagem adicional':'♻ ☂ ↑↑ ☀ ❄ ♨ ⌛','Unidades e medidas':'° °C ± Ø × µ ² ³ ≤ ≥','Identificação':'№ # © ® ™ %'}
const nomesIconesPRO = {'←':'Esquerda','↑':'Acima','→':'Direita','↓':'Abaixo','↔':'Horizontal','↕':'Vertical','↖':'Diagonal superior esquerda','↗':'Diagonal superior direita','↘':'Diagonal inferior direita','↙':'Diagonal inferior esquerda','✓':'Correto','✗':'Incorreto','★':'Estrela cheia','☆':'Estrela vazada','●':'Círculo cheio','○':'Círculo vazado','▲':'Triângulo cheio','△':'Triângulo vazado','■':'Quadrado cheio','□':'Quadrado vazado','◆':'Losango cheio','◇':'Losango vazado','⚠':'Atenção','♻':'Reciclagem','☂':'Proteger da umidade','↑↑':'Este lado para cima','⚡':'Risco elétrico','☠':'Tóxico','☢':'Radioatividade','☣':'Risco biológico','⊘':'Proibido','!':'Atenção','☀':'Sol','❄':'Frio','♨':'Calor','⌛':'Tempo','°':'Grau','°C':'Graus Celsius','±':'Mais ou menos','Ø':'Diâmetro','×':'Multiplicação','µ':'Micro','²':'Quadrado','³':'Cubo','≤':'Menor ou igual','≥':'Maior ou igual','№':'Número','#':'Identificação','©':'Direitos autorais','®':'Marca registrada','™':'Marca comercial','%':'Porcentagem'}
function IconesPRO({onSymbol,onBitmap,disabled,onBack}) {
 const [categoria,C]=useState('Todos'),[busca,B]=useState(''),[sel,S]=useState(null),[pct,P]=useState(100),[prev,V]=useState(null),[erro,E]=useState('');
 const [meus,M]=useState(()=>{try{const a=JSON.parse(localStorage.getItem('ct120.meusIcones.v1')||'[]');return Array.isArray(a)?a:[]}catch{return []}});
 const file=useRef(null),canvas=useRef(null);
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const select=i=>{S(i);P(100);V(null);E('')};
 const persist=a=>{try{localStorage.setItem('ct120.meusIcones.v1',JSON.stringify(a));M(a);return true}catch(e){E(e.message);return false}};
 const draw=async(i,n)=>{const c=document.createElement('canvas'),x=c.getContext('2d');let im,w,h;if(i.preview){im=new Image();im.src=i.preview;await im.decode();w=im.naturalWidth;h=im.naturalHeight}else{x.font='48px Arial, sans-serif';w=Math.ceil(x.measureText(i.symbol).width)+8;h=64}const f=Math.min(n/100,480/w,240/h);c.width=Math.max(1,Math.round(w*f));c.height=Math.max(1,Math.round(h*f));x.fillStyle='white';x.fillRect(0,0,c.width,c.height);if(im){x.imageSmoothingEnabled=false;x.drawImage(im,0,0,c.width,c.height)}else{x.scale(c.width/w,c.height/h);x.font='48px Arial, sans-serif';x.fillStyle='black';x.textBaseline='middle';x.fillText(i.symbol,4,h/2)}const d=x.getImageData(0,0,c.width,c.height);for(let j=0;j<d.data.length;j+=4){const v=.299*d.data[j]+.587*d.data[j+1]+.114*d.data[j+2]<128?0:255;d.data.set([v,v,v,255],j)}x.putImageData(d,0,0);return c};
 useEffect(()=>{let active=true;canvas.current=null;V(null);if(sel)draw(sel,pct).then(c=>{if(active){canvas.current=c;V({url:c.toDataURL(),w:c.width,h:c.height})}}).catch(e=>{if(active)E(e.message)});return()=>{active=false}},[sel,pct]);
 async function importar(e){const f=e.target.files?.[0];e.target.value='';if(!f)return;let u;try{if(f.size>10485760)throw Error('Limite de 10 MB');u=URL.createObjectURL(f);const c=await draw({preview:u},100);select({nome:f.name.replace(/\.[^.]+$/,'.bmp'),preview:c.toDataURL()})}catch(e){E('Não foi possível importar: '+e.message)}finally{if(u)URL.revokeObjectURL(u)}}
 function salvar(){const nome=window.prompt('Nome do ícone',sel.nome.replace(/\.bmp$/i,''));if(!nome?.trim())return;const item={id:sel.id||crypto.randomUUID(),nome:nome.trim().replace(/\.bmp$/i,'')+'.bmp',preview:sel.id?sel.preview:canvas.current.toDataURL()};if(persist([...meus.filter(i=>i.id!==item.id),item])){select(item);C('Meus ícones');B('')}}
 async function usar(){try{onBitmap(await draw(sel,pct),sel.nome.replace(/\.bmp$/i,'')+'.bmp')}catch(e){E(e.message)}}
 async function exportar(){try{const c=await draw(sel,pct),w=c.width,h=c.height,stride=Math.ceil(w/32)*4,b=new Uint8Array(62+stride*h),v=new DataView(b.buffer),d=c.getContext('2d').getImageData(0,0,w,h).data;b[0]=66;b[1]=77;v.setUint32(2,b.length,true);v.setUint32(10,62,true);v.setUint32(14,40,true);v.setInt32(18,w,true);v.setInt32(22,h,true);v.setUint16(26,1,true);v.setUint16(28,1,true);v.setUint32(34,stride*h,true);v.setUint32(46,2,true);b.set([255,255,255,0],58);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4]>127)b[62+(h-1-y)*stride+(x>>3)]|=128>>(x%8);const f=new File([b],sel.nome.replace(/\.bmp$/i,'')+'.bmp',{type:'image/bmp'});if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return}const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}catch(e){if(e.name!=='AbortError')E(e.message)}}
 const cats=['Todos',...Object.keys(gruposIconesPRO),'Meus ícones'];const entries=[...Object.entries(gruposIconesPRO).map(([g,s])=>[g,s.split(' ').map(symbol=>({symbol,nome:nomesIconesPRO[symbol]||symbol}))]),['Meus ícones',meus]];
 const btn={background:'#1035cf',color:'white',border:0,borderRadius:7,padding:'10px 8px',fontWeight:700,fontSize:12};
 return <div role="dialog" aria-label="Biblioteca de ícones PRO" style={{position:'fixed',inset:0,zIndex:9999,background:'#fff',color:'#172033',display:'flex',flexDirection:'column',gap:8,padding:'calc(env(safe-area-inset-top, 0px) + 12px) 12px calc(env(safe-area-inset-bottom, 0px) + 12px)',boxSizing:'border-box'}}>
 <input type="search" placeholder="Pesquisar símbolo ou categoria" value={busca} onChange={e=>B(e.target.value)} style={{padding:10,border:'1px solid #1035cf',borderRadius:6,width:'100%',boxSizing:'border-box'}}/>
 <div style={{display:'flex',overflowX:'auto',gap:5,flexShrink:0}}>{cats.map(g=><button key={g} style={{...btn,whiteSpace:'nowrap',background:categoria===g?'#fff':'#1035cf',color:categoria===g?'#1035cf':'white',border:'1px solid #1035cf'}} onClick={()=>C(g)}>{g}</button>)}</div>
 <div style={{flex:1,minHeight:0,overflowY:'auto'}}>{entries.filter(([g])=>categoria==='Todos'||categoria===g).map(([g,items])=>{const list=items.filter(i=>norm(g+' '+i.nome+' '+(i.symbol||'')).includes(norm(busca)));return list.length>0&&<section key={g}><h3 style={{fontSize:14,color:'#1035cf',margin:'8px 0'}}>{g}</h3><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(76px,1fr))',gap:5}}>{list.map(i=><button key={i.id||i.symbol} onClick={()=>select(i)} style={{background:'white',color:'black',border:sel&&(sel.id?sel.id===i.id:sel.symbol&&sel.symbol===i.symbol)?'2px solid #1035cf':'1px solid #cbd5e1',borderRadius:6,minHeight:70,padding:5,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center'}}>{i.preview?<img src={i.preview} style={{maxWidth:'100%',maxHeight:36}}/>:<span style={{fontSize:27,fontFamily:'Arial, sans-serif'}}>{i.symbol}</span>}<span style={{fontSize:10}}>{nomeImagemVisivel(i.nome)}</span></button>)}</div></section>})}</div>
 <div style={{display:'flex',alignItems:'center',gap:8,border:'1px solid #cbd5e1',borderRadius:6,padding:6,minHeight:42}}>{prev&&<img src={prev.url} style={{maxWidth:100,maxHeight:55,imageRendering:'pixelated'}}/>}<span style={{fontSize:12}}>{sel ? nomeImagemVisivel(sel.nome) : 'Selecione um ícone'} {prev&&` • ${prev.w} × ${prev.h} px`}</span></div>
 <div style={{display:'flex',alignItems:'center',gap:5,fontSize:12}}><b>Tamanho</b><button style={btn} onClick={()=>P(n=>Math.max(10,n-5))}>−</button><input aria-label="Tamanho" type="range" min="10" max="500" step="5" value={pct} onChange={e=>P(+e.target.value)} style={{flex:1,minWidth:35}}/><button style={btn} onClick={()=>P(n=>Math.min(500,n+5))}>+</button><span>{pct}%</span><button style={btn} onClick={()=>P(100)}>Restaurar</button></div>
 {erro&&<div style={{color:'#b91c1c',fontSize:12}}>{erro}</div>}<input ref={file} type="file" accept=".bmp,.png,.jpg,.jpeg,.svg" hidden onChange={importar}/><div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:5}}>{[['IMPORTAR ÍCONE',()=>file.current.click(),false],['SALVAR',salvar,!prev||!!sel?.id],['RENOMEAR',salvar,!sel?.id],['EXCLUIR',()=>{if(confirm('Excluir '+nomeImagemVisivel(sel.nome)+'?')&&persist(meus.filter(i=>i.id!==sel.id)))select(null)},!sel?.id],['EXPORTAR IMAGEM',exportar,!prev],['VOLTAR',onBack,false],['USAR NA ÁREA DE TRABALHO',usar,!prev||disabled]].map(([label,fn,off],i)=><button key={label} disabled={off} onClick={fn} style={{...btn,opacity:off?.45:1,gridColumn:i===6?'1 / -1':undefined}}>{label}</button>)}</div></div>
}

// Biblioteca de trabalhos: IndexedDB mantém os originais sem a quota do localStorage.
async function armazenarTrabalhos(transformar) {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open('ct120_trabalhos_v2', 1)
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('projetos')) req.result.createObjectStore('projetos')
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
    req.onblocked = () => reject(new Error('Feche outras janelas do CT120 e tente novamente.'))
  })
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('projetos', 'readwrite')
      const store = tx.objectStore('projetos')
      let lista, falha
      tx.oncomplete = () => resolve(lista)
      tx.onabort = () => reject(falha || tx.error || new Error('Não foi possível gravar os trabalhos.'))
      const req = store.get('lista')
      req.onsuccess = () => {
        try {
          const migrar = req.result === undefined
          const anterior = migrar ? JSON.parse(localStorage.getItem('ct120_trabalhos') || '[]') : req.result
          if (!Array.isArray(anterior)) throw new Error('Biblioteca de trabalhos inválida.')
          lista = [...(transformar ? transformar(anterior) : anterior)].sort((a,b) => a.nome.localeCompare(b.nome))
          // A chave existente, mesmo vazia, impede reimportar trabalhos excluídos.
          // A biblioteca antiga permanece intacta como backup.
          if (migrar || transformar) store.put(lista, 'lista')
        } catch (error) {
          falha = error
          tx.abort()
        }
      }
    })
  } finally {
    db.close()
  }
}

// Medição da transmissão, sempre baseada no ACK do CT120.
function criarMedicaoEnvio(dataType, data, total, mtu) {
  const imagem = dataType === 'image'
  const dadosUteis = imagem
    ? Math.max(0, Math.floor(data.length * 3 / 4) - (data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0))
    : data.byteLength
  return {tipo:imagem?'Imagem':'Texto / Variáveis', total, mtu, dadosUteis,
    inicio:null, fim:null, estado:'Aguardando primeiro pacote', bytesEnviados:0,
    bytesConfirmados:0, pacotesEnviados:0, pacotesConfirmados:0, tentativas:0,
    repeticoes:0, falhas:0}
}
function resumoMedicaoEnvio(m, agora = performance.now()) {
  if (!m) return null
  const segundos = m.inicio === null ? 0 : Math.max(0, ( (m.fim ?? agora) - m.inicio ) / 1000)
  return {segundos, taxa:segundos>0?m.bytesConfirmados/1024/segundos:0,
    taxaUtil:segundos>0&&m.estado==='Concluído'?m.dadosUteis/1024/segundos:null}
}
function MedidorEnvio({medicaoRef}) {
  const [, atualizar] = useState(0)
  useEffect(() => {
    const timer=setInterval(()=>atualizar(n=>n+1),500)
    return ()=>clearInterval(timer)
  },[])
  const m=medicaoRef.current, r=resumoMedicaoEnvio(m)
  const fmt=n=>n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})
  if(!m) return <p>Nenhum envio medido ainda.</p>
  return <section aria-label="Medidor de envio" style={{padding:12,border:'1px solid #ccd5df',borderRadius:8,background:'#f5f8ff',color:'#172033'}}>
    <h3 style={{margin:'0 0 6px',color:'#1035cf',fontSize:15}}>MEDIDOR DE ENVIO</h3>
    <div style={{fontSize:13,fontWeight:700}}>{m.tipo} — {m.estado}</div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:8,padding:'12px 0'}}>
      <div><small>Tempo total</small><div style={{fontSize:24,fontWeight:700,color:'#1035cf'}}>{fmt(r.segundos)} s</div></div>
      <div><small>Velocidade confirmada</small><div style={{fontSize:24,fontWeight:700,color:'#1035cf'}}>{fmt(r.taxa)} <span style={{fontSize:12}}>KiB/s</span></div></div>
    </div>
    <progress max={Math.max(1,m.total)} value={m.pacotesConfirmados} style={{width:'100%'}}/>
    <div style={{fontSize:13,lineHeight:1.7}}>
      <div>Velocidade útil: {r.taxaUtil===null?'—':fmt(r.taxaUtil)+' KiB/s'}</div>
      <div>Dados úteis (arquivo/texto): {m.dadosUteis} B</div>
      <div>Dados enviados: {m.bytesEnviados} B</div>
      <div>Dados confirmados (ACK): {m.bytesConfirmados} B</div>
      <div>Pacotes enviados: {m.pacotesEnviados} / {m.total}</div>
      <div>Pacotes confirmados: {m.pacotesConfirmados} / {m.total}</div>
      <div>MTU negociado: {m.mtu===null?'Indisponível':m.mtu+' B'}</div>
      <div>Modo: {m.turbo?'TURBO':'Compatível'} • Limite de envio: {m.limite} B</div>
      <div>Intervalo após ACK: {m.intervalo} ms</div>
      <div>Escrita BLE: {m.semResposta?'Sem resposta ATT + ACK CT120':'Com resposta ATT + ACK CT120'}</div>
      <div>Tentativas: {m.tentativas} • Reenvios: {m.repeticoes}</div>
      <div>Falhas: {m.falhas}</div>
      <small>1 KiB = 1024 bytes • confirmação pelo ACK do CT120</small>
    </div>
  </section>
}

const exemploLeitor = 'Código: 12345\nObra: A-01\nCliente: Lucenaart\nPeça: 02\nDimensão: 25 mm\nLote: 00125\nValidade: 10/12/27'
function formatarLeituraUniversal(original, modo) {
  if(modo==='original') return original
  const n=Number(modo)
  if(![1,2,3].includes(n)) return original
  const linhas=original.split(/\r\n|\r|\n/).filter(l=>l.trim())
  const chaves=linhas.map(l=>l.split(':')[0].normalize('NFD').replace(/\p{M}/gu,'').replace(/\s/g,'').toLowerCase())
  const canonicas=chaves.map(k=>({codigo:'cod','n°':'nº','n.':'nº',no:'nº',numero:'nº','descricao/dimensao(mt)':'dimensao','peso(kg)':'peso','volume(m3)':'volume'}[k]||k))
  const conhecidos=/^(codigo|cod|obra|cliente|peca|nº|n°|n\.|no|numero|descricao\/dimensao\(mt\)|dimensao|peso\(kg\)|peso|volume\(m3\)|volume|lote|validade)$/
  const legacy=linhas.length>0&&linhas.every((l,i)=>l.includes(':')&&l.slice(l.indexOf(':')+1).trim()&&conhecidos.test(chaves[i]))&&new Set(canonicas).size===canonicas.length
  if(legacy) return organizarLeitura(original,n)
  // Arbitrary QR content: keep every word/field rather than discard unfamiliar fields.
  const campos=original.split(/\r\n|\r|\n|\s*\|\s*/).map(x=>x.trim()).filter(Boolean)
  const partes=campos.length>1?campos:original.trim().split(/\s+/).filter(Boolean)
  if(!partes.length)return original
  if(n===1)return partes.join(campos.length>1?' | ':' ')
  const blocos=Math.min(n,partes.length),resultado=[]
  for(let i=0;i<blocos;i++)resultado.push(partes.slice(Math.floor(i*partes.length/blocos),Math.floor((i+1)*partes.length/blocos)).join(campos.length>1?' | ':' '))
  return resultado.join('\n')
}
function App() {
  const [leituraOriginal,setLeituraOriginal]=useState(null)
  const [leituraModo,setLeituraModo]=useState('original')
  const [leituraTexto,setLeituraTexto]=useState(exemploLeitor)
  const [leituraStatus,setLeituraStatus]=useState('')
  const leitorGaleria=useRef(null),leitorArquivos=useRef(null),leitorCampo=useRef(null),leitorCopia=useRef('')
  const leitorEmCurso=useRef(false)
  function abrirLeitorUniversal(){
    setLeituraOriginal(null);setLeituraModo('original');setLeituraTexto(exemploLeitor);setLeituraStatus('');setAbaCodigo('leitor')
  }
  function receberLeitura(valor){
    const textoLido=String(valor??'')
    if(!textoLido.trim()){setLeituraStatus('Nenhum código encontrado.');return}
    setLeituraOriginal(textoLido);setLeituraModo('original');setLeituraTexto(textoLido);setLeituraStatus('Código lido. Escolha como deseja organizar.')
  }
  function mudarLinhasLeitor(modo){
    setLeituraModo(modo);setLeituraTexto(formatarLeituraUniversal(leituraOriginal??exemploLeitor,modo))
  }
  function editarLeitura(valor){
    setLeituraOriginal(valor);setLeituraTexto(valor);setLeituraModo('original')
    setLeituraStatus(valor.trim()?'Conteúdo editado. Confira antes de utilizar.':'Digite, cole ou leia um código.')
  }
  async function copiarLeitura(){
    const campo=leitorCampo.current
    const a=campo?.selectionStart??0,b=campo?.selectionEnd??0
    const texto=b>a?leituraTexto.slice(a,b):leituraTexto
    if(!texto)return
    leitorCopia.current=texto
    try {
      if(!navigator.clipboard?.writeText)throw Error('Área de transferência indisponível')
      await navigator.clipboard.writeText(texto);setLeituraStatus('Conteúdo copiado.')
    } catch {
      campo?.focus();campo?.setSelectionRange(b>a?a:0,b>a?b:leituraTexto.length)
      try { if(document.execCommand('copy')){setLeituraStatus('Conteúdo copiado.');return} } catch {}
      setLeituraStatus('Conteúdo disponível para colar no leitor. Para copiar ao sistema, use a opção Copiar do teclado.')
    }
  }
  async function colarLeitura(){
    const campo=leitorCampo.current
    const a=leituraOriginal===null?0:campo?.selectionStart??leituraTexto.length
    const b=leituraOriginal===null?leituraTexto.length:campo?.selectionEnd??a
    let texto
    try {
      if(!navigator.clipboard?.readText)throw Error('Área de transferência indisponível')
      texto=await navigator.clipboard.readText()
    } catch {
      if(leitorCopia.current)texto=leitorCopia.current
      else {campo?.focus();setLeituraStatus('Use Colar no menu do teclado para ler a área de transferência.');return}
    }
    if(!texto)return
    editarLeitura(leituraTexto.slice(0,a)+texto+leituraTexto.slice(b))
    requestAnimationFrame(()=>{campo?.focus();campo?.setSelectionRange(a+texto.length,a+texto.length)})
  }
  async function lerCameraUniversal(){
    if(leitorEmCurso.current||enviando||lendoCodigo)return
    leitorEmCurso.current=true;setLendoCodigo(true);setLeituraStatus('Abrindo câmera...')
    try{
      const resultado=await CapacitorBarcodeScanner.scanBarcode({hint:CapacitorBarcodeScannerTypeHint.ALL,scanInstructions:'Aponte a câmera para um código de barras ou QR Code'})
      if(resultado?.ScanResult)receberLeitura(resultado.ScanResult)
      else setLeituraStatus('Leitura cancelada.')
    }catch(e){setLeituraStatus(/cancel/i.test(String(e?.message||e))?'Leitura cancelada.':'Não foi possível abrir a câmera. Use Galeria ou Arquivos.')}
    finally{leitorEmCurso.current=false;setLendoCodigo(false)}
  }
  async function lerImagemUniversal(event){
    const arquivo=event.target.files?.[0];event.target.value=''
    if(!arquivo||leitorEmCurso.current||enviando||lendoCodigo)return
    leitorEmCurso.current=true;setLendoCodigo(true);setLeituraStatus('Lendo imagem...')
    let leitor
    try{
      if(arquivo.size>20*1024*1024)throw Error('Imagem maior que 20 MB.')
      const {Html5Qrcode}=await import('html5-qrcode')
      leitor=new Html5Qrcode('ctLeitorImagem',{verbose:false})
      receberLeitura(await leitor.scanFile(arquivo,false))
    }catch(e){setLeituraStatus(arquivo.size>20*1024*1024?'Imagem maior que 20 MB.':'Não foi possível localizar um código na imagem. Tente uma imagem mais nítida.')}
    finally{try{leitor?.clear()}catch{}leitorEmCurso.current=false;setLendoCodigo(false)}
  }
  useEffect(() => { document.title = "CT 120 Destroyer" }, [])
  const [efeito, setEfeito] = useState("")
  const [universalTool,setUniversalTool]=useState("Tamanho da letra")
  const [universalAction,setUniversalAction]=useState(null)
  const [universalTab,setUniversalTab]=useState(null)
  function trocarUniversal(tab){setEfeito(tab==='text'?'normal':'');setUniversalTab(tab)}
  const abasUniversal=(tab)=><div className="ct-universal-nav">{[['Editar imagem','image'],['Editar texto','text'],['Criar / editar desenho','draw']].map(([label,id])=><button key={id} className="btn" aria-pressed={tab===id} onClick={()=>trocarUniversal(id)}>{label}</button>)}</div>
  const [fonteEfeito, setFonteEfeito] = useState("Arial")
  const [boldE,setBoldE]=useState(false),[italicE,setItalicE]=useState(false),[sizeE,setSizeE]=useState(64),[strokeE,setStrokeE]=useState(1),[marginE,setMarginE]=useState(6),[fonts,setFonts]=useState(()=>{try{return JSON.parse(localStorage.getItem('ct-fonts')||'[]')}catch{return []}})
  useEffect(()=>{fonts.forEach(async f=>{try{const face=await new FontFace(f.name,`url(${f.data})`).load();document.fonts.add(face)}catch{}})},[fonts])
  async function importFont(e, destino = "efeito"){const f=e.target.files?.[0];if(!f)return;try{const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f)});const name='CTFont'+Date.now();const face=await new FontFace(name,`url(${data})`).load();document.fonts.add(face);const next=[...fonts,{name,label:f.name,data}];localStorage.setItem('ct-fonts',JSON.stringify(next));setFonts(next);if(destino === "editor") setEdicaoTexto(atual=>atual?{...atual,estilo:{...atual.estilo,fontFamily:name}}:atual);else setFonteEfeito(name)}catch{setRetorno('Não foi possível importar a fonte.');if(destino === 'editor') window.alert('Não foi possível importar a fonte.')}e.target.value=''}
  const [status, setStatus] = useState('Desconectado')
  const [texto, setTexto] = useState('')
  const [campoInicial,setCampoInicial]=useState(false)
  const [painel, setPainel] = useState('texto')
  const [modo, setModo] = useState('text')
  const [retorno, setRetorno] = useState('')
  const [editorAberto, setEditorAberto] = useState(false)
  const [etapaVariavel, setEtapaVariavel] = useState({ tipo: 'menu' })
  const [enviando, setEnviando] = useState(false)
  const [progresso, setProgresso] = useState(0)
  const medicaoEnvioRef = useRef(null)
  const mtuEnvioRef = useRef(null)
  const [detalhesEnvioAberto,setDetalhesEnvioAberto] = useState(false)
  const [turboEnvio,setTurboEnvio] = useState(true)
  function finalizarMedicaoEnvio(estado) {
    const m = medicaoEnvioRef.current
    if (m && m.fim === null) {
      if (estado==='Desconectado') m.falhas++
      m.fim=performance.now(); m.estado=estado
    }
  }
  const [origemEfeito, setOrigemEfeito] = useState(null)
  const [imagemParaEditar, setImagemParaEditar] = useState(null)
  const [imagemNome, setImagemNome] = useState('')
  const [imagemBase64, setImagemBase64] = useState('')
  const [imagemEditavel,setImagemEditavel]=useState(null)
  const [preview, setPreview] = useState('')
  const [nomeTrabalho, setNomeTrabalho] = useState('')
  const [trabalhos, setTrabalhos] = useState([])
  const [trabalhoSelecionado, setTrabalhoSelecionado] = useState('')
  const importarRef = useRef(null)
  const bmpCatalogoRef = useRef(null)
  const [codigoBmp, setCodigoBmp] = useState('')
  const [resultadoCodigoBmp, setResultadoCodigoBmp] = useState('Leia ou digite o código para vincular uma imagem.')
  const [codigoDaPrevia, setCodigoDaPrevia] = useState('')
  const [lendoCodigo, setLendoCodigo] = useState(false)


  // =========================================================
  // TRABALHOS .CT120.JSON — mesmo formato do Android/Windows
  // No iPhone a biblioteca interna fica no armazenamento do app.
  // Importar/Compartilhar usam o seletor/compartilhamento do iOS.
  // =========================================================
  useEffect(() => {
    let ativo = true
    armazenarTrabalhos().then(lista => {
      if (ativo) setTrabalhos(lista)
    }).catch(error => {
      if (ativo) setRetorno('ERRO ao carregar trabalhos: ' + error.message)
    })
    return () => { ativo = false }
  }, [])

  async function persistirTrabalhos(transformar) {
    const lista = await armazenarTrabalhos(transformar)
    setTrabalhos(lista)
  }

  const [textoAdicional, setTextoAdicional] = useState('')
  function larguraCampo(valor, minimo) {
    const comprimento = valor.split('\n').reduce((maior, linha) => Math.max(maior, linha.length), 0)
    return Math.max(minimo, comprimento + 2) + 'ch'
  }

  const [ordem, setOrdem] = useState(['texto', 'imagem', 'adicional'])
  const inicioArraste = useRef(null)
  const ultimoToque = useRef(null)
  const [previaUniversal,setPreviaUniversal]=useState(null)
  const [projetoUniversal,setProjetoUniversal]=useState(null)
  function abrirPeca(id){
    if(enviando)return
    if(id.startsWith("imagem")){editarId.current=id;setPreviaUniversal(imagens.find(i=>i.id===id)?.preview||null);setProjetoUniversal(imagens.find(i=>i.id===id)?.editableImage||null);setEfeito("");setUniversalTab("image")}
    else abrirEdicaoTexto(id,valorPeca(id).includes("${"))
  }
  function toquePeca(id){const agora=Date.now(),ant=ultimoToque.current;ultimoToque.current={id,agora};if(ant?.id===id&&agora-ant.agora<350){ultimoToque.current=null;abrirPeca(id)}}
  function toqueMais(e){e?.preventDefault();e?.stopPropagation();ultimoToque.current=null;editarId.current=null;flushSync(()=>setPainel("area"));novoCampo()}
  const [extras,setExtras] = useState([])
  const [textosLivres,setTextosLivres] = useState({})
  const textoLivre = id => id.startsWith('livre-')
  const cursorIcone = useRef(null)
  function guardarCursor(id,e) {
    cursorIcone.current={id,a:e.currentTarget.selectionStart,b:e.currentTarget.selectionEnd}
  }
  function inserirSimbolo(v) {
    const vazio=textoLivre(blocoAtivo)&&!valorPeca(blocoAtivo)&&!imagemSelecionada
    const novo=vazio?blocoAtivo:'livre-'+crypto.randomUUID()
    setTextosLivres(t=>({...t,[novo]:v}))
    if(!vazio)setOrdem(o=>{const a=[...o];const pos=a.indexOf(ativo);a.splice(pos<0?a.length:pos+1,0,novo);return a})
    setBlocoAtivo(novo);setImagemSelecionada(false);cursorIcone.current=null
    setModo('text');setPainel('area')
  }
  function inserirBitmapIcone(c,nome) {
    editarId.current=null
    const vazio=textoLivre(blocoAtivo)&&!valorPeca(blocoAtivo)&&!imagemSelecionada
    const novo=imagemBase64?'imagem-'+crypto.randomUUID():'imagem'
    let raw='';for(const byte of encodeIndustrialBmp(c))raw+=String.fromCharCode(byte)
    const base64=btoa(raw),url=c.toDataURL()
    if(imagemBase64)setExtras(a=>[...a,{id:novo,nome,base64,preview:url}])
    else {mostrarBmpCatalogo(nome,base64);setPreview(url)}
    setOrdem(o=>{const a=o.filter(k=>k!==novo);const pos=a.indexOf(ativo);if(vazio&&pos>=0)a.splice(pos,1,novo);else a.splice(pos<0?a.length:pos+1,0,novo);return a})
    if(vazio){setFormatacao(f=>{const a={...f,[novo]:{ctEspaco:f[blocoAtivo]?.ctEspaco||0}};delete a[blocoAtivo];return a});setTextosLivres(t=>{const a={...t};delete a[blocoAtivo];return a})}
    setImagemSelecionada(novo);cursorIcone.current=null;setPainel('area')
  }
  function inserirTextoAntes(id) {
    const novo = 'livre-'+crypto.randomUUID()
    flushSync(()=>{
      setTextosLivres(a=>({...a,[novo]:''}))
      setOrdem(a=>{const b=[...a]; const pos=id===null?b.length:b.indexOf(id); b.splice(pos<0?b.length:pos,0,novo); return b})
      setBlocoAtivo(novo); setImagemSelecionada(false)
    })
    cursorIcone.current=null
  }
  const editarId = useRef(null)
  const imagens = [...(preview ? [{id:'imagem',preview,nome:imagemNome,base64:imagemBase64,editableImage:imagemEditavel}] : []), ...extras]

  const resizeDrag=useRef(null)
  const [resizeVisual,setResizeVisual]=useState(null)
  const codigoProtegido=nome=>/^(qrcode|datamatrix|code128|gs1-128|ean13|ean8|itf14|upca|code39|code93|interleaved2of5|pdf417)\.bmp$/i.test(nome||'')
  function iniciarResize(e,img){
    if(enviando||e.button!==0||resizeDrag.current)return
    e.preventDefault();e.stopPropagation()
    const el=e.currentTarget, foto=el.parentElement.querySelector('img')
    if(!foto?.naturalWidth)return
    const r=foto.getBoundingClientRect()
    const c=document.createElement('canvas')
    c.width=foto.naturalWidth;c.height=foto.naturalHeight
    const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(foto,0,0)
    const d={id:img.id,img,c,x:e.clientX,y:e.clientY,w:r.width,h:r.height,pointer:e.pointerId,fator:1}
    resizeDrag.current=d;setImagemSelecionada(img.id);ultimoToque.current=null
    el.setPointerCapture(e.pointerId)
  }
  function moverResize(e){
    const d=resizeDrag.current;if(!d||d.pointer!==e.pointerId)return
    e.preventDefault();e.stopPropagation()
    const f=1+((e.clientX-d.x)*d.w+(e.clientY-d.y)*d.h)/(d.w*d.w+d.h*d.h)
    const max=Math.min(1000/d.c.width,480/d.c.height)
    d.fator=Math.min(max,Math.max(Math.min(max,Math.max(8/d.c.width,8/d.c.height)),f))
    if(codigoProtegido(d.img.nome)){
      // Códigos: somente multiplicação inteira, ou redução inteira sem perda de módulos.
      const candidatos=[1]
      for(let n=2;n<=Math.floor(max);n++)candidatos.push(n)
      for(let n=2;n<=8;n++)if(d.c.width%n===0&&d.c.height%n===0)candidatos.push(1/n)
      d.fator=candidatos.reduce((a,b)=>Math.abs(a-d.fator)<=Math.abs(b-d.fator)?a:b)
    }
    const c=document.createElement('canvas')
    c.width=Math.max(1,Math.round(d.c.width*d.fator));c.height=Math.max(1,Math.round(d.c.height*d.fator))
    const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(d.c,0,0,c.width,c.height)
    setResizeVisual({id:d.id,url:c.toDataURL()})
  }
  function finalizarResize(e,cancelar=false){
    const d=resizeDrag.current;if(!d||d.pointer!==e.pointerId)return
    e.stopPropagation();resizeDrag.current=null;setResizeVisual(null)
    if(cancelar||Math.abs(d.fator-1)<.005)return
    try{
      const c=document.createElement('canvas');c.width=Math.max(1,Math.round(d.c.width*d.fator));c.height=Math.max(1,Math.round(d.c.height*d.fator))
      const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(d.c,0,0,c.width,c.height)
      if(codigoProtegido(d.img.nome)&&d.fator<1){
        const teste=document.createElement('canvas');teste.width=d.c.width;teste.height=d.c.height
        const t=teste.getContext('2d');t.imageSmoothingEnabled=false;t.drawImage(c,0,0,teste.width,teste.height)
        const antes=d.c.getContext('2d').getImageData(0,0,teste.width,teste.height).data
        const depois=t.getImageData(0,0,teste.width,teste.height).data
        for(let i=0;i<antes.length;i+=4)if((antes[i]<128)!==(depois[i]<128))throw Error('Redução não permitida: pode comprometer a leitura do código.')
      }
      const base64=arrayBufferToBase64(encodeIndustrialBmp(c)),url=c.toDataURL()
      let editable=d.img.editableImage
      if(editable?.version===1){
        const f=d.fator,esc=o=>({...o,x:(o.x||0)*f,y:(o.y||0)*f,sx:(o.sx||1)*f,sy:(o.sy||1)*f})
        editable={...editable,object:esc(editable.object||{}),texts:(editable.texts||[]).map(esc),w:Math.round((editable.w||d.c.width)*f)}
      }
      if(d.id==='imagem'){setImagemBase64(base64);setPreview(url);setImagemEditavel(editable)}
      else setExtras(a=>a.map(i=>i.id===d.id?{...i,base64,preview:url,editableImage:editable}:i))
      setRetorno('Tamanho ajustado: '+c.width+' × '+c.height+' px')
    }catch(error){setRetorno('ERRO: '+error.message)}
  }
  const previaResize=img=>resizeVisual?.id===img.id?resizeVisual.url:img.preview

  function arrasteDaPeca(peca) {
    function finalizar(event, cancelar=false) {
      const d=inicioArraste.current
      if(!d || d.pointer!==event.pointerId || d.el!==event.currentTarget)return
      inicioArraste.current=null
      d.el.style.translate=''; d.el.classList.remove('ct-arrastando')
      if(cancelar)return
       if(!d.movendo){if(d.el.tagName!=='TEXTAREA')toquePeca(peca);return}
       ultimoToque.current=null
      const x=event.clientX-d.offset+d.largura/2
      const outras=[...(d.el.closest('.ct-conteudo-composto, .ct-composicao')||d.el.parentElement).querySelectorAll('[data-peca]')].filter(el=>el!==d.el && el.getBoundingClientRect().width>0 && (el.tagName!=='TEXTAREA'||el.value))
        .sort((a,b)=>a.getBoundingClientRect().left-b.getBoundingClientRect().left)
      if(!outras.length)return
      const seguinte=outras.find(el=>{const r=el.getBoundingClientRect();return x<r.left+r.width/2})
      setOrdem(atual=>{const nova=atual.filter(id=>id!==peca);const pos=seguinte?nova.indexOf(seguinte.dataset.peca):nova.indexOf(outras.at(-1).dataset.peca)+1;nova.splice(Math.max(0,pos),0,peca);return nova})
    }
    return {
      'data-peca':peca, draggable:false,
      onPointerDown(event){
        if(enviando||!event.isPrimary||event.button!==0)return
        if(event.currentTarget.tagName==='TEXTAREA' && event.pointerType==='mouse' && !event.altKey)return
        const el=event.currentTarget,r=el.getBoundingClientRect()
        if(peca.startsWith('imagem')){setImagemSelecionada(peca);el.focus({preventScroll:true});if(!['area','texto','variaveis'].includes(painel))setPainel('area')}
        else {setImagemSelecionada(false);setBlocoAtivo(peca)}
        inicioArraste.current={el,pointer:event.pointerId,x:event.clientX,y:event.clientY,offset:event.clientX-r.left,largura:r.width,movendo:false}
        if(el.tagName!=='TEXTAREA')el.setPointerCapture(event.pointerId)
      },
      onPointerMove(event){
        const d=inicioArraste.current
        if(!d||d.pointer!==event.pointerId||d.el!==event.currentTarget)return
        const dx=event.clientX-d.x
        if(!d.movendo&&Math.abs(dx)<6)return
        if(!d.movendo && d.el.tagName==='TEXTAREA'){
          if(Math.abs(event.clientY-d.y)>Math.abs(dx))return
          d.el.setPointerCapture(event.pointerId)
          window.getSelection()?.removeAllRanges()
        }
        if(event.cancelable)event.preventDefault()
        d.movendo=true;d.el.classList.add('ct-arrastando')
        const escala=Number(getComputedStyle(d.el).zoom)||1
        d.el.style.translate=`${dx/escala}px 0`
      },
      onPointerUp:event=>finalizar(event),
      onPointerCancel:event=>finalizar(event,true),
      onLostPointerCapture:event=>finalizar(event,true)
    }
  }

  const [formatacao, setFormatacao] = useState({})
  const [blocoAtivo, setBlocoAtivo] = useState('texto')
  const [imagemSelecionada, setImagemSelecionada] = useState(false)
  // Escala exclusivamente visual, comum a todos os objetos nas duas áreas.
  const medidasVisuais = imagens.map(i => {
    try {
      const raw = atob(i.base64.slice(0, 48))
      const view = new DataView(Uint8Array.from(raw, ch => ch.charCodeAt(0)).buffer)
      return {w: Math.abs(view.getInt32(18, true)), h: Math.abs(view.getInt32(22, true))}
    } catch { return {w: 0, h: 0} }
  })
  const alturaTextoVisual = Math.max(1, ...[['texto', texto], ['adicional', textoAdicional], ...Object.entries(textosLivres)].map(([id, valor]) => {
    const f = formatacao[id] || {}
    return (valor || '').split('\n').length * Math.max(Number(f.fontSize) || 16, ...(f.tamanhos || [])) * 1.5
  }))
  const escalaVisual = Math.min(1, 108 / Math.max(alturaTextoVisual, ...medidasVisuais.map(m => m.h), 1), 240 / Math.max(1, ...medidasVisuais.map(m => m.w)))
  const temComposicaoVisual = true
  const valorPeca = id => id==='texto'?texto:id==='adicional'?textoAdicional:textosLivres[id]||''
  const pecasVisiveis = ordem.filter(id=>imagens.some(i=>i.id===id)||valorPeca(id).length>0)
  const ativo = imagemSelecionada || blocoAtivo
  function moverPeca(delta) {
    const i=pecasVisiveis.indexOf(ativo), alvo=pecasVisiveis[i+delta]
    if(i<0||!alvo)return
    setOrdem(o=>{const a=[...o],x=a.indexOf(ativo),y=a.indexOf(alvo);[a[x],a[y]]=[a[y],a[x]];return a})
  }
  function duplicarPeca(){
    if(!pecasVisiveis.includes(ativo))return
    const img=imagens.find(i=>i.id===ativo)
    const id=(img?'imagem-':'livre-')+crypto.randomUUID()
    if(img){setExtras(a=>[...a,{...img,id}]);setImagemSelecionada(id)}
    else {setTextosLivres(a=>({...a,[id]:valorPeca(ativo)}));setBlocoAtivo(id);setImagemSelecionada(false)}
    setFormatacao(a=>({...a,[id]:{...a[ativo]}}))
    setOrdem(a=>{const b=[...a];b.splice(b.indexOf(ativo)+1,0,id);return b})
  }
  function novoCampo(){
    if(!imagemSelecionada && textoLivre(blocoAtivo) && !valorPeca(blocoAtivo)) return
    inserirTextoAntes(null)
  }
  const espacoPeca=id=>({marginLeft:formatacao[id]?.ctEspaco||0})
  const larguraEspacador=id=>!pecasVisiveis.includes(id) ? Math.max(0,Number(formatacao[id]?.ctEspaco)||0) : 0
  function ajustarEspaco(delta){
    if(!ativo || !pecasVisiveis.length)return
    let alvo=ativo
    if(pecasVisiveis.includes(ativo)){
      // O espaço anterior desloca o objeto selecionado, sem alterar o seu conteúdo.
      const pos=ordem.indexOf(ativo)
      const anterior=ordem.slice(0,pos).reverse()
      const posterior=ordem.slice(pos+1)
      const procurar=ids=>{
        for(const id of ids){
          if(pecasVisiveis.includes(id))break
          if(larguraEspacador(id)>0)return id
        }
        return null
      }
      alvo=procurar(anterior) || (Number(formatacao[ativo]?.ctEspaco)>0?ativo:null)
      // Compatibilidade com os espaços criados depois do objeto na revisão anterior.
      if(!alvo && delta<0)alvo=procurar(posterior)
      if(!alvo){
        if(delta<=0)return
        const novo='livre-'+crypto.randomUUID()
        setTextosLivres(t=>({...t,[novo]:''}))
        setOrdem(o=>{const a=[...o];a.splice(a.indexOf(ativo),0,novo);return a})
        setFormatacao(f=>({...f,[novo]:{ctEspaco:delta}}))
        return
      }
    }
    setFormatacao(f=>({...f,[alvo]:{...f[alvo],ctEspaco:Math.max(0,(Number(f[alvo]?.ctEspaco)||0)+delta)}}))
  }
  const renderEspacador=(id,ordemVisual)=> larguraEspacador(id)>0 && <span key={'espaco-'+id} role="button" tabIndex={0} aria-label="Selecionar espaço" aria-pressed={ativo===id} onPointerDown={e=>{e.stopPropagation();setBlocoAtivo(id);setImagemSelecionada(false)}} onClick={()=>{setBlocoAtivo(id);setImagemSelecionada(false)}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setBlocoAtivo(id);setImagemSelecionada(false)}}} style={{order:ordemVisual,flex:'0 0 auto',width:larguraEspacador(id)*escalaVisual,minWidth:larguraEspacador(id)*escalaVisual,height:32,cursor:'pointer',pointerEvents:'auto',boxSizing:'border-box',padding:0,margin:0,outline:ativo===id?'2px solid #1039d8':undefined,background:ativo===id?'rgba(16,57,216,.08)':undefined}}/>
  const selecionada = imagens.find(i=>i.id===imagemSelecionada)
  useEffect(() => { setImagemSelecionada(id=>id && imagens.some(i=>i.id===id)?id:false) }, [preview,extras])

  function removerSelecao() {
    if (enviando) return
    if (larguraEspacador(ativo)>0) {
      setFormatacao(f=>({...f,[ativo]:{...f[ativo],ctEspaco:0}}));return
    }
    if (selecionada) {
      if (selecionada.id === 'imagem') {
        const primeira = extras[0]
        setPreview(primeira?.preview || '')
        setImagemBase64(primeira?.base64 || '');setImagemEditavel(primeira?.editableImage||null)
        setImagemNome(primeira?.nome || '')
        setOrigemEfeito(null); setCodigoDaPrevia('')
        if (primeira) { setExtras(extras.slice(1)); setOrdem(o=>o.filter(id=>id!=='imagem').map(id=>id===primeira.id?'imagem':id)) }
        else { setOrdem(o=>o.filter(id=>id!=='imagem').concat('imagem')); setModo('text'); setTexto(t=>[t,textoAdicional].filter(Boolean).join(' ')); setTextoAdicional('') }
      } else { setExtras(a=>a.filter(i=>i.id!==selecionada.id)); setOrdem(o=>o.filter(id=>id!==selecionada.id)) }
      setImagemSelecionada(false)
      return
    }
    if (textoLivre(blocoAtivo)) { const el=document.getElementById(blocoAtivo); const v=textosLivres[blocoAtivo]||''; const a=el?.selectionStart,b=el?.selectionEnd; setTextosLivres(t=>({...t,[blocoAtivo]:b>a?v.slice(0,a)+v.slice(b):''})); return }
    const campo = document.querySelector(blocoAtivo === 'adicional' ? 'textarea[aria-label="Texto adicional"]' : '#conteudo')
    const valor = blocoAtivo === 'adicional' ? textoAdicional : texto
    const inicio = campo?.selectionStart, fim = campo?.selectionEnd
    const novo = inicio != null && fim > inicio ? valor.slice(0,inicio)+valor.slice(fim) : ''
    if (blocoAtivo === 'adicional') setTextoAdicional(novo)
    else setTexto(novo)
  }
  useEffect(() => {
    function tecla(e) {
      if (!imagemSelecionada || !preview || enviando || !['Delete','Backspace'].includes(e.key)) return
      if (e.target?.closest?.('input,textarea,select,[contenteditable="true"],.modal-overlay')) return
      e.preventDefault()
      removerSelecao()
    }
    function fora(e) {
      if (!e.target?.closest?.('[data-peca], .ct-remover, .text-tools-row, .ct-nav-pecas, .edit-actions')) setImagemSelecionada(false)
    }
    document.addEventListener('keydown',tecla)
    document.addEventListener('pointerdown',fora)
    return () => { document.removeEventListener('keydown',tecla); document.removeEventListener('pointerdown',fora) }
  }, [imagemSelecionada,preview,enviando,texto,textoAdicional,blocoAtivo,extras,textosLivres])
  const [edicaoTexto, setEdicaoTexto] = useState(null)
  const [zoomTexto,setZoomTexto]=useState(100)
  const [historicoTexto,setHistoricoTexto]=useState({past:[],future:[]})
  function mudarTextoNormal(valor){
    if(valor===edicaoTexto.valor)return
    setHistoricoTexto(h=>({past:[...h.past,edicaoTexto.valor],future:[]}))
    setEdicaoTexto(e=>({...e,valor}))
  }
  function historicoNormal(refazer){
    const h=historicoTexto, origem=refazer?h.future:h.past
    if(!origem.length)return
    const valor=origem.at(-1)
    setHistoricoTexto(refazer?{past:[...h.past,edicaoTexto.valor],future:h.future.slice(0,-1)}:{past:h.past.slice(0,-1),future:[...h.future,edicaoTexto.valor]})
    setEdicaoTexto(e=>({...e,valor}))
  }
  const selecaoEdicao = useRef({a:0,b:0})
  function partesTexto(valor, estilo = {}) {
    const tamanhos = estilo.tamanhos || []
    const partes = []
    for (let i=0;i<valor.length;i++) {
      const size = tamanhos[i] || Number(estilo.fontSize) || 16
      const ultimo = partes.at(-1)
      if (ultimo?.size === size) ultimo.valor += valor[i]
      else partes.push({size,valor:valor[i]})
    }
    return partes
  }
  function previaTexto(valor, estilo) {
    return partesTexto(valor, estilo).map((p,i)=><span key={i} style={{fontSize:p.size}}>{p.valor}</span>)
  }
  function mudarTamanhoTexto(delta) {
    setEdicaoTexto(e=>{
      const {a,b}=selecaoEdicao.current
      const base=Number(e.estilo.fontSize)||16
      const limitar=n=>Math.max(8,Math.min(72,n))
      if(b>a && !e.valor.includes('${')) {
        const tamanhos=Array.from({length:e.valor.length},(_,i)=>e.estilo.tamanhos?.[i]||base)
        for(let i=a;i<Math.min(b,tamanhos.length);i++) tamanhos[i]=limitar(tamanhos[i]+delta)
        return {...e,estilo:{...e.estilo,tamanhos}}
      }
      return {...e,estilo:{...e.estilo,fontSize:limitar(base+delta),tamanhos:undefined}}
    })
  }

  function abrirEdicaoTexto(bloco, variavel = false) {
    setZoomTexto(100);setHistoricoTexto({past:[],future:[]})
    selecaoEdicao.current = {a:valorPeca(bloco).length,b:valorPeca(bloco).length}
    const estilo = formatacao[bloco] || {}
    setEdicaoTexto({ bloco, variavel, valor: textoLivre(bloco) ? textosLivres[bloco] || '' : bloco === 'adicional' ? textoAdicional : texto,
      estilo: { fontFamily: 'Arial', fontSize: 16, ...estilo } })
  }
  function abrirTextoNativo() {
    setEditorAberto(false)
    setModo('text')
    const alvo=ativo
    if (!alvo.startsWith('imagem') && !valorPeca(alvo).includes('${')) {
      abrirEdicaoTexto(alvo,false)
      return
    }
    const novo='livre-'+crypto.randomUUID()
    setZoomTexto(100);setHistoricoTexto({past:[],future:[]})
    selecaoEdicao.current={a:0,b:0}
    setEdicaoTexto({bloco:novo,variavel:false,valor:'',estilo:{fontFamily:'Arial',fontSize:16},novoApos:alvo})
  }
  function abrirNovaVariavel() {
    const alvo=ativo
    if(!pecasVisiveis.includes(alvo) && !alvo.startsWith('imagem') && !valorPeca(alvo)) {
      abrirEdicaoTexto(alvo,true)
      return
    }
    const novo='livre-'+crypto.randomUUID()
    setZoomTexto(100);setHistoricoTexto({past:[],future:[]})
    selecaoEdicao.current={a:0,b:0}
    setEdicaoTexto({bloco:novo,variavel:true,valor:'',estilo:{fontFamily:'Arial',fontSize:16},novoApos:alvo})
  }
  function alterarEstiloTexto(chave, valor) {
    setEdicaoTexto(edicao => ({ ...edicao, estilo: { ...edicao.estilo, [chave]: valor } }))
  }
  function aplicarEdicaoTexto() {
    const { bloco, valor, estilo, variavel, novoApos } = edicaoTexto
    if(novoApos!==undefined) setOrdem(o=>{const a=[...o];const pos=a.indexOf(novoApos);a.splice(pos<0?a.length:pos+1,0,bloco);return a})
    setImagemSelecionada(false)
    setModo(variavel ? 'variable' : 'text')
    if (textoLivre(bloco)) setTextosLivres(t=>({...t,[bloco]:valor}))
    else if (bloco === 'adicional') setTextoAdicional(valor)
    else setTexto(valor)
    setFormatacao(atual => {const novo={...atual}; if(estilo.ctEspaco)novo[bloco]={ctEspaco:estilo.ctEspaco};else delete novo[bloco];return novo})
    setBlocoAtivo(bloco)
    setEdicaoTexto(null)
  }

  function montarTrabalho(nomeForcado = '') {
    const nome = (nomeForcado || nomeTrabalho).trim() || 'Trabalho'
    const trabalho = {
      formato: 'Lucenaart CT120 Manager',
      versao: '1.3',
      nome,
      tipo: imagemBase64 ? 'image' : modo,
      texto: texto,
      ...((texto.trim() || textoAdicional) && imagemBase64 ? { versao: '1.4', tipo: 'image', composicao: true, ordem, imagemPrimeiro: ordem.indexOf('imagem') < ordem.indexOf('texto'), textoAdicional } : {}),
      formatacao,
      extras, ordem, textosLivres, textoAdicional,
      salvoEm: new Date().toISOString()
    }
    if (modo === 'image' || imagemBase64) {
      if (origemEfeito) trabalho.origemEfeito = origemEfeito
      trabalho.imagemBase64 = imagemBase64
      if(imagemEditavel) trabalho.imagemEditavel=imagemEditavel
      trabalho.imagemNome = imagemNome || `${nome}.bmp`
    }
    return trabalho
  }

  function validarTrabalhoParaSalvar() {
    const nome = nomeTrabalho.trim()
    if (!nome) throw new Error('Digite o nome do trabalho.')
    if (modo === 'image' && !imagemBase64 && !texto.trim()) throw new Error('Selecione uma imagem primeiro.')
    if (!imagemBase64 && !texto.trim() && !Object.values(textosLivres).some(v=>v.trim())) throw new Error('Digite o conteúdo do trabalho.')
    return nome
  }

  function novoTrabalho() {
    setNomeTrabalho('')
    setTrabalhoSelecionado('')
    setModo('text')
    limparConteudo()
    setRetorno('Novo trabalho.')
  }

  async function salvarTrabalho() {
    try {
      const nome = validarTrabalhoParaSalvar()
      const trabalho = montarTrabalho(nome)
      await persistirTrabalhos(lista => [...lista.filter(t => t.nome.toLowerCase() !== nome.toLowerCase()), trabalho])
      setTrabalhoSelecionado(nome)
      setRetorno(`✓ Trabalho salvo: ${nome}.ct120.json`)
    } catch (error) {
      setRetorno(`ERRO: ${error.message}`)
    }
  }

  function aplicarTrabalho(trabalho) {
    if (!trabalho || trabalho.formato !== 'Lucenaart CT120 Manager') {
      throw new Error('Arquivo não é um trabalho Lucenaart CT120 Manager.')
    }
    const tipo = ['text', 'variable', 'image'].includes(trabalho.tipo) ? trabalho.tipo : 'text'
    setTextosLivres(trabalho.textosLivres || {})
    setFormatacao(trabalho.formatacao || {})
    setBlocoAtivo('texto')
    const anterior = trabalho.imagemPrimeiro ? ['imagem','texto','adicional'] : ['texto','imagem','adicional']
    setExtras(Array.isArray(trabalho.extras)?trabalho.extras:[]); setOrdem(Array.isArray(trabalho.ordem) ? trabalho.ordem : anterior)
    setNomeTrabalho(trabalho.nome || 'Trabalho')
    setTrabalhoSelecionado(trabalho.nome || '')
    setModo(tipo)
    setOrigemEfeito(tipo === 'image' && typeof trabalho.origemEfeito?.texto === 'string' ? trabalho.origemEfeito : null)
    setTextoAdicional(tipo === 'image' && typeof trabalho.textoAdicional === 'string' ? trabalho.textoAdicional : '')
    setTexto(tipo === 'image' && !trabalho.composicao ? '' : (trabalho.texto || ''))
    if (tipo === 'image') {
      const b64 = trabalho.imagemBase64 || ''
      setImagemBase64(b64)
      setImagemEditavel(trabalho.imagemEditavel||null)
      setImagemNome(trabalho.imagemNome || `${trabalho.nome || 'Trabalho'}.bmp`)
      setPreview(b64 ? `data:image/bmp;base64,${b64}` : '')
    } else {
      setImagemBase64('');setImagemEditavel(null)
      setImagemNome('')
      setPreview('')
    }
    setPainel('area')
    setProgresso(0)
    setRetorno(`✓ Trabalho aberto: ${trabalho.nome || 'Trabalho'}`)
  }

  function abrirTrabalho() {
    try {
      const trabalho = trabalhos.find(t => t.nome === trabalhoSelecionado)
      if (!trabalho) throw new Error('Selecione um trabalho.')
      aplicarTrabalho(trabalho)
    } catch (error) {
      setRetorno(`ERRO: ${error.message}`)
    }
  }

  async function excluirTrabalho() {
    if (!trabalhoSelecionado) {
      setRetorno('ERRO: Selecione um trabalho.')
      return
    }
    if (!window.confirm(`Excluir o trabalho "${trabalhoSelecionado}"?`)) return
    try {
      await persistirTrabalhos(lista => lista.filter(t => t.nome !== trabalhoSelecionado))
      setRetorno(`Trabalho excluído: ${trabalhoSelecionado}`)
      setTrabalhoSelecionado('')
    } catch (error) {
      setRetorno(`ERRO: ${error.message}`)
    }
  }

  function importarTrabalho(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const trabalho = JSON.parse(String(reader.result))
        if (trabalho.formato !== 'Lucenaart CT120 Manager') {
          throw new Error('Arquivo não é um trabalho Lucenaart CT120 Manager.')
        }
        const nome = trabalho.nome || file.name.replace(/\.ct120\.json$/i, '').replace(/\.json$/i, '')
        trabalho.nome = nome
        await persistirTrabalhos(lista => [...lista.filter(t => t.nome.toLowerCase() !== nome.toLowerCase()), trabalho])
        aplicarTrabalho(trabalho)
        setRetorno(`✓ Trabalho importado: ${nome}.ct120.json`)
      } catch (error) {
        setRetorno(`ERRO ao importar: ${error.message}`)
      } finally {
        event.target.value = ''
      }
    }
    reader.readAsText(file)
  }

  function baixarTrabalho(trabalho) {
    const nomeSeguro = (trabalho.nome || 'Trabalho').replace(/[\\/:*?"<>|]/g, '_').trim() || 'Trabalho'
    const blob = new Blob([JSON.stringify(trabalho, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${nomeSeguro}.ct120.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function compartilharTrabalho() {
    try {
      const trabalho = trabalhos.find(t => t.nome === trabalhoSelecionado)
      if (!trabalho) throw new Error('Selecione um trabalho.')
      const nomeSeguro = (trabalho.nome || 'Trabalho').replace(/[\\/:*?"<>|]/g, '_').trim() || 'Trabalho'
      const file = new File(
        [JSON.stringify(trabalho, null, 2)],
        `${nomeSeguro}.ct120.json`,
        { type: 'application/json' }
      )
      try {
        if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
          await navigator.share({ title: 'Trabalho CT120', files: [file] })
          setRetorno(`Compartilhando trabalho: ${trabalho.nome}`)
          return
        }
      } catch (error) {
        if (error?.name === 'AbortError') return
        // Se o sistema bloquear o compartilhamento, exportar o JSON.
      }
      baixarTrabalho(trabalho)
      setRetorno(`Arquivo preparado: ${nomeSeguro}.ct120.json`)
    } catch (error) {
      if (error?.name !== 'AbortError') setRetorno(`ERRO ao compartilhar: ${error.message}`)
    }
  }

  async function desconectarCT120() {
    try {
      const device = deviceRef.current
      if (device?.deviceId) await BleClient.disconnect(device.deviceId)
    } catch {
      // Se já estiver desconectado, apenas limpamos o estado local.
    }
    finalizarMedicaoEnvio('Desconectado')
    ackResolverRef.current?.reject(new Error('Bluetooth desconectado.'))
    mtuEnvioRef.current = null
    deviceRef.current = null
    writeRef.current = null
    notifyRef.current = null
    limparAck()
    setStatus('Desconectado')
    setRetorno('Bluetooth desconectado.')
  }

  const [udiId, setUdiId] = useState('')
  const editorBotaoRef = useRef(null)
  const textoBotaoRef = useRef(null)
  const dialogoRef = useRef(null)

  useEffect(() => {
    if (!editorAberto) return
    const dialogo = dialogoRef.current
    dialogo?.querySelector('button, input')?.focus()
    const rolagemAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = rolagemAnterior
    }
  }, [editorAberto, etapaVariavel])

  function fecharEditor() {
    setEditorAberto(false)
    editorBotaoRef.current?.focus()
  }

  const deviceRef = useRef(null)
  const writeRef = useRef(null)
  const notifyRef = useRef(null)
  const ackResolverRef = useRef(null)
  const ackTimerRef = useRef(null)
  const expectedAckRef = useRef(-1)
  const abortRef = useRef(false)

  // Relé de impressão — conexão independente do CT120.
  const releDeviceRef = useRef(null)
  const [releConectado, setReleConectado] = useState(false)
  const [releOcupado, setReleOcupado] = useState(false)

  function arrayBufferToBase64(buffer) {
    let binary = ''
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
    return btoa(binary)
  }

  function calculateChecksum(data) {
    let checksum = 0
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data)
    for (let i = 0; i < bytes.length; i++) checksum += bytes[i]
    return checksum & 0xFFFF
  }

  function createJsonPacket(dataType, data, packetIndex, totalPackets, fileName = '') {
    let encodedData
    let checksumData

    if (dataType === 'image') {
      // Igual ao Windows: a imagem já chega como string Base64 e é codificada
      // novamente em Base64 para o pacote BLE.
      const base64Bytes = new Uint8Array(data.length)
      for (let i = 0; i < data.length; i++) base64Bytes[i] = data.charCodeAt(i)
      encodedData = arrayBufferToBase64(base64Bytes)
      checksumData = base64Bytes
    } else {
      encodedData = arrayBufferToBase64(data)
      checksumData = data
    }

    return {
      msgType: 'data',
      type: dataType,
      index: packetIndex + 1,
      total: totalPackets,
      data: encodedData,
      checksum: calculateChecksum(checksumData),
      filename: fileName,
      timestamp: Date.now()
    }
  }

  function limparAck() {
    if (ackTimerRef.current) clearTimeout(ackTimerRef.current)
    ackTimerRef.current = null
    ackResolverRef.current = null
    expectedAckRef.current = -1
  }

  function esperarAck(index, timeout = 5000) {
    limparAck()
    expectedAckRef.current = index

    return new Promise((resolve, reject) => {
      ackResolverRef.current = { resolve, reject }
      ackTimerRef.current = setTimeout(() => {
        const atual = expectedAckRef.current
        limparAck()
        reject(new Error(`Tempo de espera do ACK ${atual} esgotado`))
      }, timeout)
    })
  }

  function onNotification(valueOrEvent) {
    try {
      const value = valueOrEvent instanceof DataView
        ? valueOrEvent
        : valueOrEvent?.target?.value

      if (!value) return

      const recebido = new TextDecoder().decode(value)
      const json = JSON.parse(recebido)

      if (json.msgType === 'ack') {
        const esperado = expectedAckRef.current
        if (json.index === esperado && ackResolverRef.current) {
          const resolver = ackResolverRef.current
          limparAck()
          if (json.success) {
            if (json.index===1 || json.index%25===0) setRetorno(`✓ CT120 CONFIRMOU O RECEBIMENTO — ACK ${json.index}`)
            resolver.resolve(json)
          } else {
            resolver.reject(new Error(json.errorReason || `ACK ${json.index} recusado`))
          }
        }
      }
    } catch {
      // O CT120 também pode notificar dados que não sejam JSON.
    }
  }

  const conectandoCT120 = useRef(false)

  const [dispositivosCT, setDispositivosCT] = useState([])
  const [selecionadoCT, setSelecionadoCT] = useState('')
  const [buscandoCT, setBuscandoCT] = useState(false)
  const buscaCTRef = useRef(false)
  async function procurarCT120() {
    if (buscaCTRef.current || conectandoCT120.current || enviando || writeRef.current || releOcupado) return []
    buscaCTRef.current = true; setBuscandoCT(true); setDispositivosCT([]); setSelecionadoCT('')
    const lista = new Map()
    try {
      await BleClient.initialize()
      // No navegador, usar o seletor Web Bluetooth quando a busca contínua não existe.
      if (!window.Capacitor?.isNativePlatform?.() && typeof navigator.bluetooth?.requestLEScan !== 'function') {
        const d = await BleClient.requestDevice({services:[SERVICE_UUID]})
        if (d?.deviceId && (d.name || '').toUpperCase() !== RELE_NAME) {
          lista.set(d.deviceId, {...d, name:d.name || 'CT120'})
          setDispositivosCT([...lista.values()]); setSelecionadoCT(d.deviceId)
          setRetorno('Dispositivo selecionado. Clique em Conectar.')
        }
        return [...lista.values()]
      }
      await BleClient.requestLEScan({services:[SERVICE_UUID],allowDuplicates:false}, r => {
        const d=r.device; const name=d?.name || r.localName || 'CT120'
        if (!d?.deviceId || name.toUpperCase()===RELE_NAME) return
        lista.set(d.deviceId,{...d,name}); setDispositivosCT([...lista.values()])
      })
      await sleep(6000)
      setRetorno(lista.size ? 'Selecione um dispositivo para conectar.' : 'Nenhum CT120 encontrado.')
    } catch(e) {setRetorno('ERRO BLUETOOTH: '+(e.message||e))}
    finally {try {await BleClient.stopLEScan()} catch {} buscaCTRef.current=false;setBuscandoCT(false)}
    return [...lista.values()]
  }
  async function conectarQrCT120() {
    if (buscaCTRef.current || conectandoCT120.current || enviando || writeRef.current) return
    try {
      const r=await CapacitorBarcodeScanner.scanBarcode({hint:CapacitorBarcodeScannerTypeHint.ALL,scanInstructions:'Leia o QR Code de identificação do CT120'})
      const chave=String(r?.ScanResult||'').trim(); if(!chave)return
      const lista=await procurarCT120()
      const norm=v=>String(v||'').trim().toUpperCase()
      const matches=lista.filter(d=>norm(d.deviceId)===norm(chave)||norm(d.name)===norm(chave))
      if(matches.length!==1){setRetorno('QR Code não corresponde a um dispositivo encontrado. Selecione manualmente.');return}
      setSelecionadoCT(matches[0].deviceId);await conectarCT120(matches[0])
    } catch(e){setRetorno('ERRO QR: '+(e.message||e))}
  }
  async function conectarCT120(escolhido) {
    if (conectandoCT120.current || enviando || buscaCTRef.current || writeRef.current || releOcupado) return
    conectandoCT120.current = true
    mtuEnvioRef.current = null
    try {
      setStatus('Inicializando Bluetooth...')
      await BleClient.initialize()

      setStatus('Procurando CT120...')

      const device = escolhido?.deviceId ? escolhido : await BleClient.requestDevice({
        services: [SERVICE_UUID]
      })

      deviceRef.current = device

      setStatus(`Encontrado: ${device.name || 'CT120'} — conectando...`)

      await BleClient.connect(device.deviceId, () => {
        deviceRef.current = null
        finalizarMedicaoEnvio('Desconectado')
        mtuEnvioRef.current = null
        // Encerrar a espera pendente no caso de perda do link.
        ackResolverRef.current?.reject(new Error('Bluetooth desconectado.'))
        writeRef.current = null
        notifyRef.current = null
        limparAck()
        setStatus('Desconectado')
        setRetorno('Bluetooth desconectado.')
      })

      await BleClient.startNotifications(
        device.deviceId,
        SERVICE_UUID,
        NOTIFY_UUID,
        onNotification
      )

      // Descobre se FFF2 aceita escrita sem resposta ATT. O ACK do CT120
      // continua obrigatório, inclusive nesse modo.
      let semResposta = false
      try {
        const services=await BleClient.getServices(device.deviceId)
        const ch=services.find(s=>s.uuid.toLowerCase()===SERVICE_UUID)?.characteristics
          ?.find(c=>c.uuid.toLowerCase()===WRITE_UUID)
        semResposta=!!ch?.properties?.writeWithoutResponse && typeof BleClient.writeWithoutResponse==='function'
      } catch { /* Mantém escrita tradicional se a descoberta falhar. */ }
      if (deviceRef.current!==device) throw new Error('Bluetooth desconectado.')
      writeRef.current = {
        semResposta,
        async writeValue(bytes, rapido=false) {
          const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
          if (rapido && semResposta) {
            await BleClient.writeWithoutResponse(device.deviceId, SERVICE_UUID, WRITE_UUID, view)
          } else {
            await BleClient.write(device.deviceId, SERVICE_UUID, WRITE_UUID, view)
          }
        }
      }

      notifyRef.current = true
      // Consulta somente leitura; o plugin iOS retorna o MTU ATT.
      try {
        if (typeof BleClient.getMtu==='function') {
          const mtu=await BleClient.getMtu(device.deviceId)
          if (Number.isInteger(mtu) && mtu>=23 && writeRef.current) mtuEnvioRef.current=mtu
        }
      } catch { /* Web Bluetooth pode não disponibilizar MTU. */ }
      if (!writeRef.current) throw new Error('Bluetooth desconectado.')
      setStatus(`CT120 CONECTADO: ${device.name || 'CT120'}`)
      setRetorno('Bluetooth BLE nativo pronto.')
    } catch (error) {
      writeRef.current = null
      notifyRef.current = null
      limparAck()
      setStatus(`Erro: ${error?.message || String(error)}`)
    } finally {
      conectandoCT120.current = false
    }
  }

  async function conectarRele() {
    await BleClient.initialize()

    setRetorno(`Procurando ${RELE_NAME}...`)

    // Busca automática no iPhone, sem abrir a lista de dispositivos.
    let device = null
    let timer = null
    try {
      device = await new Promise(async (resolve, reject) => {
        let concluido = false
        const finalizar = (resultado, erro) => {
          if (concluido) return
          concluido = true
          if (timer) clearTimeout(timer)
          if (erro) reject(erro)
          else resolve(resultado)
        }

        timer = setTimeout(() => finalizar(null), 10000)
        try {
          await BleClient.requestLEScan({ allowDuplicates: false }, result => {
            const encontrado = result?.device
            const nome = encontrado?.name || result?.localName || ''
            if (nome.trim().toUpperCase() === RELE_NAME) {
              finalizar(encontrado)
            }
          })
        } catch (erro) {
          finalizar(null, erro)
        }
      })
    } catch (erro) {
      setRetorno(`Busca automática indisponível: ${erro?.message || String(erro)}`)
    } finally {
      if (timer) clearTimeout(timer)
      try { await BleClient.stopLEScan() } catch { /* busca já encerrada */ }
    }

    // Alternativa manual caso a busca automática não encontre a placa.
    if (!device) {
      setRetorno(`${RELE_NAME} não encontrado automaticamente. Selecione na lista.`)
      device = await BleClient.requestDevice({
        optionalServices: [RELE_SERVICE_UUID]
      })
    }

    setRetorno(`${device.name || RELE_NAME} encontrado. Conectando...`)

    await BleClient.connect(device.deviceId, () => {
      releDeviceRef.current = null
      setReleConectado(false)
      setRetorno('Controle de impressão desconectado.')
    })

    releDeviceRef.current = device
    setReleConectado(true)
    setRetorno(`✓ ${device.name || RELE_NAME} conectado — FFF0 / FFF2 pronto.`)

    return device
  }

  async function imprimirPeloRele() {
    if (releOcupado) return

    setReleOcupado(true)

    try {
      let device = releDeviceRef.current

      if (!device?.deviceId) {
        device = await conectarRele()
      }

      // Comando confirmado no módulo real: "IMPRIMIR " com espaço final.
      const bytes = new TextEncoder().encode('IMPRIMIR ')
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)

      await BleClient.write(
        device.deviceId,
        RELE_SERVICE_UUID,
        RELE_WRITE_UUID,
        view
      )

      setRetorno('✓ Comando de impressão enviado.')
    } catch (error) {
      releDeviceRef.current = null
      setReleConectado(false)
      setRetorno(`ERRO NA IMPRESSÃO: ${error?.message || String(error)}`)
    } finally {
      setReleOcupado(false)
    }
  }

  function prepararDados() {
    if (modo === 'image') {
      if (!imagemBase64) throw new Error('Selecione uma imagem primeiro')
      return imagemBase64
    }

    if (!texto) throw new Error('Digite os dados a enviar')
    return new TextEncoder().encode(texto)
  }

  async function enviarPacotes(dataType, data, fileName = '') {
    if (!writeRef.current) throw new Error('Conecte o CT120 primeiro')

    abortRef.current = false
    setEnviando(true)
    setProgresso(0)

    // Mesmo limite Turbo do EXE; no iOS respeita o MTU negociado.
    // No navegador o MTU é desconhecido: 244 é experimental, 180 é compatível.
    const limite = Math.min(turboEnvio?244:180, mtuEnvioRef.current===null?Infinity:mtuEnvioRef.current-3)
    const encoder = new TextEncoder()
    // Reserva checksum, índice e total máximos, incluindo o nome
    // real do arquivo (UTF-8) e o arredondamento da codificação Base64.
    let maxRaw=Math.min(data.length, Math.floor(limite*3/4))
    for (;maxRaw>0;maxRaw--) {
      const n=Math.ceil(data.length/maxRaw)
      const amostra=createJsonPacket(dataType,data.slice(0,maxRaw),n-1,n,fileName)
      amostra.checksum=65535
      if (encoder.encode(JSON.stringify(amostra)).byteLength<=limite) break
    }
    if (maxRaw<=0) {
      setEnviando(false)
      throw new Error('MTU insuficiente para o pacote. Reconecte o CT120.')
    }
    const total = Math.ceil(data.length / maxRaw)
    const m = criarMedicaoEnvio(dataType,data,total,mtuEnvioRef.current)
    m.turbo=turboEnvio
    m.limite=limite
    m.intervalo=turboEnvio?0:200
    m.semResposta=turboEnvio && !!writeRef.current.semResposta
    medicaoEnvioRef.current = m

    try {
      for (let packetIndex = 0; packetIndex < total; packetIndex++) {
        if (abortRef.current) throw new Error('Envio interrompido')

        const offset = packetIndex * maxRaw
        const chunk = data.slice(offset, Math.min(offset + maxRaw, data.length))
        const packet = createJsonPacket(dataType, chunk, packetIndex, total, fileName)
        const bytes = encoder.encode(JSON.stringify(packet))
        if (bytes.byteLength>limite) throw new Error('Pacote excede o limite BLE.')

        let sucesso = false
        let ultimoErro = null

        for (let tentativa = 0; tentativa < 3 && !sucesso; tentativa++) {
          if (abortRef.current || !writeRef.current) throw new Error(abortRef.current?'Envio interrompido':'Bluetooth desconectado.')
          if (m.inicio === null) {m.inicio=performance.now();m.estado='Em andamento'}
          m.tentativas++
          if (tentativa>0) m.repeticoes++
          try {
            const ackPromise = esperarAck(packetIndex + 1)
            // Evita rejeição não tratada se o ACK falhar antes da escrita terminar.
            ackPromise.catch(()=>{})
            await writeRef.current.writeValue(bytes,m.semResposta)
            if (m.fim===null) {m.bytesEnviados+=bytes.byteLength;m.pacotesEnviados++}
            await ackPromise
            if (m.fim===null) {
              m.bytesConfirmados+=bytes.byteLength
              m.pacotesConfirmados++
              if (m.pacotesConfirmados===total) finalizarMedicaoEnvio('Concluído')
            }
            sucesso = true
          } catch (error) {
            ultimoErro = error
            if (m.fim===null && !abortRef.current) m.falhas++
            limparAck()
            if (abortRef.current || !writeRef.current) throw new Error(abortRef.current?'Envio interrompido':'Bluetooth desconectado.')
            // Recuo automático de velocidade, sem mudar o formato do pacote em trânsito.
            m.semResposta=false
            if (m.turbo) m.intervalo=m.intervalo===0?5:m.intervalo===5?30:200
            if (tentativa < 2) {
              setRetorno(`ACK não recebido. Tentativa ${tentativa + 2}/3...`)
              await sleep(300)
            }
          }
        }

        if (!sucesso) throw ultimoErro || new Error('Falha no envio')

        if (abortRef.current) throw new Error('Envio interrompido')
        setProgresso(Math.round(((packetIndex + 1) / total) * 100))
        if (packetIndex+1<total && m.intervalo>0) await sleep(m.intervalo)
      }

      finalizarMedicaoEnvio('Concluído')
      setRetorno(`✓ ENVIO CONCLUÍDO — ${total} pacote${total === 1 ? '' : 's'}`)
    } catch(error) {
      finalizarMedicaoEnvio(abortRef.current?'Interrompido':!writeRef.current?'Desconectado':'Falha no envio')
      throw error
    } finally {
      limparAck()
      setEnviando(false)
    }
  }

  async function montarBmpComposicao(pecas) {
    const blocos = []
    for (const p of pecas) {
      if (p.espacador) {
        blocos.push({canvas:null,w:0,h:1});continue
      }
      if (p.imagem) {
        const img = new Image()
        await new Promise((resolve, reject) => {
          img.onload = resolve
          img.onerror = () => reject(new Error('Não foi possível abrir ' + p.imagem.nome))
          img.src = 'data:image/bmp;base64,' + p.imagem.base64
        })
        blocos.push({canvas: img, w: img.naturalWidth, h: img.naturalHeight})
      } else {
        const estilo = formatacao[p.id] || {}
        if (estilo.tamanhos?.length) {
          const c=document.createElement('canvas'), ctx=c.getContext('2d')
          const fontFor=n=>`${estilo.fontStyle||'normal'} ${estilo.fontWeight||'normal'} ${n}px ${estilo.fontFamily||'Arial'}`
          const linhas=[[]]; let pos=0
          for(const ch of p.valor) {
            const size=estilo.tamanhos[pos]||Number(estilo.fontSize)||16; pos+=ch.length
            if(ch==='\r') continue
            if(ch==='\n'){linhas.push([]);continue}
            const linha=linhas.at(-1), ultimo=linha.at(-1)
            if(ultimo?.size===size) ultimo.valor+=ch; else linha.push({size,valor:ch})
          }
          for(const linha of linhas) for(const r of linha){await document.fonts.load(fontFor(r.size),r.valor);ctx.font=fontFor(r.size);r.w=ctx.measureText(r.valor).width}
          const alturas=linhas.map(l=>Math.max(Number(estilo.fontSize)||16,...l.map(r=>r.size)))
          c.width=Math.ceil(Math.max(1,...linhas.map(l=>l.reduce((n,r)=>n+r.w,0))))+8
          c.height=Math.ceil(alturas.reduce((n,h)=>n+h*1.3,0))+8
          ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='black';ctx.textBaseline='alphabetic'
          let y=4
          linhas.forEach((l,i)=>{let x=4;for(const r of l){ctx.font=fontFor(r.size);ctx.fillText(r.valor,x,y+alturas[i]);x+=r.w}y+=alturas[i]*1.3})
          blocos.push({canvas:c,w:c.width,h:c.height});continue
        }
        const size = Number(estilo.fontSize) || 16
        const font = `${estilo.fontStyle || 'normal'} ${estilo.fontWeight || 'normal'} ${size}px ${estilo.fontFamily || 'Arial'}`
        await document.fonts.load(font, p.valor)
        const c = document.createElement('canvas'), ctx = c.getContext('2d')
        ctx.font = font
        const linhas = p.valor.split(/\r?\n/)
        const medidas = linhas.map(l => ctx.measureText(l))
        const left = Math.ceil(Math.max(0, ...medidas.map(m => m.actualBoundingBoxLeft || 0)))
        const right = Math.ceil(Math.max(1, ...medidas.map(m => Math.max(m.width, m.actualBoundingBoxRight || 0))))
        const ascent = Math.ceil(Math.max(size, ...medidas.map(m => m.actualBoundingBoxAscent || 0)))
        const descent = Math.ceil(Math.max(size * .2, ...medidas.map(m => m.actualBoundingBoxDescent || 0)))
        const step = ascent + descent
        c.width = left + right + 4; c.height = step * linhas.length + 4
        ctx.fillStyle = 'white'; ctx.fillRect(0, 0, c.width, c.height)
        ctx.font = font; ctx.fillStyle = 'black'; ctx.textBaseline = 'alphabetic'
        linhas.forEach((l, i) => ctx.fillText(l, left + 2, ascent + 2 + i * step))
        blocos.push({canvas:c, w:c.width, h:c.height})
      }
    }
    const gap = 4
    const w = blocos.reduce((n,b,i)=>n+b.w+(formatacao[pecas[i].id]?.ctEspaco||0),0) + gap * Math.max(0,pecas.filter(p=>!p.espacador).length-1)
    const h = Math.max(...blocos.map(b=>b.h))
    if (w > 16384 || h > 480) throw new Error(`Composição ${w} × ${h} px excede o limite de 16384 × 480. Reduza os objetos.`)
    const c = document.createElement('canvas'); c.width=w; c.height=h
    const ctx=c.getContext('2d'); ctx.fillStyle='white'; ctx.fillRect(0,0,w,h)
    ctx.imageSmoothingEnabled=false
    let x=0, desenhados=0
    for(const [i,b] of blocos.entries()){x+=formatacao[pecas[i].id]?.ctEspaco||0;if(b.canvas){if(desenhados++)x+=gap;ctx.drawImage(b.canvas,x,Math.floor((h-b.h)/2));x+=b.w}}
    return arrayBufferToBase64(encodeIndustrialBmp(c))
  }

  const preparandoEnvio = useRef(false)
  async function enviar() {
    if (preparandoEnvio.current || enviando) return
    preparandoEnvio.current = true
    try {
      if (!writeRef.current) throw new Error('Conecte o CT120 primeiro')
      if (imagemBase64 && codigoDaPrevia && codigoDaPrevia !== codigoBmp.trim()) {
        limparBmpDaPrevia()
        setResultadoCodigoBmp('Código alterado. Toque em LOCALIZAR IMAGEM.')
        throw new Error('Localize a imagem do código atual antes de enviar.')
      }
      const pecas = [...new Set([...ordem, 'texto', 'imagem', 'adicional', ...Object.keys(textosLivres), ...extras.map(i=>i.id)])].map(id => {
        const imagem = id === 'imagem' ? (imagemBase64 ? {nome:imagemNome,base64:imagemBase64} : null) : extras.find(i=>i.id===id)
        const valor = id==='texto' ? texto : id==='adicional' ? textoAdicional : textosLivres[id]
        return {id,imagem,valor,espacador:!imagem&&!valor?.trim()&&Number(formatacao[id]?.ctEspaco)>0}
      }).filter(p=>p.imagem || p.valor?.trim() || p.espacador)
      if (!pecas.some(p=>!p.espacador)) throw new Error('Digite ou insira o conteúdo do trabalho.')
      const temVariavel = pecas.some(p=>p.valor?.includes('${')) || (modo==='variable' && pecas.some(p=>p.valor))
      const composicao = pecas.length > 1 || pecas.some(p=>!p.imagem && p.id!=='texto') || pecas.some(p=>formatacao[p.id]?.ctEspaco || (!p.imagem && Object.keys(formatacao[p.id] || {}).length))
      if (composicao && temVariavel) throw new Error('Composição com variáveis dinâmicas ainda não validada no CT120.')
      let tipoEnvio, data, nome = ''
      if (composicao) {
        setRetorno('Preparando imagem da composição...')
        data = await montarBmpComposicao(pecas)
        tipoEnvio = 'image'; nome = 'composicao.bmp'
      } else if (pecas[0].imagem) {
        tipoEnvio='image'; data=pecas[0].imagem.base64; nome=pecas[0].imagem.nome
      } else {
        tipoEnvio=temVariavel?'variable':'text'; data=new TextEncoder().encode(pecas[0].valor)
      }
      setRetorno('Enviando ao CT120...')
      await enviarPacotes(tipoEnvio, data, nome)
    } catch (error) {
      setRetorno(`ERRO: ${error.message}`)
      setEnviando(false)
    } finally {
      preparandoEnvio.current = false
    }
  }

  function pararEnvio() {
    abortRef.current = true
    finalizarMedicaoEnvio('Interrompido')
    const ackPendente = ackResolverRef.current
    limparAck()
    ackPendente?.reject(new Error('Envio interrompido'))
    setEnviando(false)
    setRetorno('Envio interrompido.')
  }

  function adicionarToken(token) {
    if(edicaoTexto?.variavel){
      const {a,b}=selecaoEdicao.current
      const v=edicaoTexto.valor
      mudarTextoNormal(v.slice(0,a)+token+v.slice(b))
      selecaoEdicao.current={a:a+token.length,b:a+token.length}
    }else setTexto(prev => prev + token)
    fecharEditor()
  }

  function DadosVariaveisPRO() {
    const [aba,A]=useState('Data e Hora'),[bloco,B]=useState(1),[contador,C]=useState('counter'),[digitos,D]=useState(0),[turno,T]=useState(1),[cx,X]=useState(1),[col,Y]=useState(1),[udi,U]=useState('');
    const formatos=[['Data e Hora',['dd/MM/yyyy  hh:mm  AP','dd/MM/yyyy  hh:mm  ap','dd/MM/yyyy  hh:mm:ss','dd/MM/yyyy  HH:mm:ss','dd/MM/yyyy  HH:mm','dd-MM-yyyy  hh:mm  AP','dd-MM-yyyy  hh:mm  ap','dd-MM-yyyy  hh:mm:ss','dd-MM-yyyy  HH:mm:ss','dd-MM-yyyy  HH:mm']],['Data',['dd/MM/yyyy','dd/MM/yy','dd-MM-yyyy','dd-MM-yy','dd.MM.yyyy','dd.MM.yy','MM/yyyy','MM/yy','yyyy','yy','MM','dd']],['Hora',['hh:mm:ss','HH:mm','hh:mm','HH:mm:ss','HH','mm','ss']]];
    const [f,F]=useState(formatos.map(x=>x[1][0]));
    const nums=Array.from({length:20},(_,i)=>i+1);
    const btn={background:'linear-gradient(#2547ef,#1035cf)',color:'white',border:0,borderRadius:6,padding:'12px 8px',fontWeight:700,fontSize:12,width:'100%',minWidth:0};
    const field={width:'100%',minWidth:0,boxSizing:'border-box',padding:10,border:'1px solid #b8c8da',borderRadius:5,background:'white',color:'#172033',fontSize:14};
    const select=(label,value,change,options)=><label style={{display:'grid',gap:5,fontSize:13,color:'#172033'}}>{label}<select style={field} value={value} onChange={e=>change(e.target.value)}>{options.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>;
    const insert=(token,label='INSERIR VARIÁVEL')=><button type="button" style={btn} onClick={()=>adicionarToken(token)}>{label}</button>;
    const numbered=nums.map(n=>[n,n]);
    return <div className="modal-overlay"><div role="dialog" aria-modal="true" aria-label="Dados variáveis PRO" style={{background:'#fff',color:'#172033',width:'min(94vw,600px)',maxHeight:'90dvh',overflowY:'auto',boxSizing:'border-box',padding:14,borderRadius:10,display:'flex',flexDirection:'column',gap:12}} onKeyDown={e=>{if(e.key==='Escape')fecharEditor()}}>
      <h2 style={{margin:0,textAlign:'center',color:'#1035cf',fontSize:19}}>DADOS VARIÁVEIS PRO</h2>
      <div role="tablist" style={{display:'grid',gridTemplateColumns:'repeat(5,minmax(0,1fr))',gap:4}}>{['Data e Hora','Contador','Turno','Dados','UDI'].map(t=><button type="button" role="tab" aria-selected={aba===t} key={t} style={{...btn,padding:'10px 2px',fontSize:11,background:aba===t?'#1035cf':'#e9eef9',color:aba===t?'white':'#1035cf'}} onClick={()=>A(t)}>{t}</button>)}</div>
      <div style={{display:'grid',gap:12,padding:10,border:'1px solid #d6dfe8',borderRadius:7,background:'#f6f8fa'}}>
      {aba==='Data e Hora'&&<>{select('Bloco de data/hora',bloco,B,[[0,'Hora atual'],...Array.from({length:7},(_,i)=>[i+1,'Bloco '+(i+1)])])}{formatos.map(([label,opts],i)=><div key={label} style={{display:'grid',gap:6}}>{select(label,f[i],v=>F(old=>old.map((x,j)=>j===i?v:x)),opts.map(v=>[v,v]))}{insert('${#31#%'+f[i]+'%'+(Number(bloco)===0?'date':'date'+bloco)+'}')}</div>)}<div style={{fontSize:11,lineHeight:1.6,color:'#526174'}}>HH = 24 horas; hh = 12 horas; mm = minutos; ss = segundos.<br/>AP = AM/PM; ap = am/pm.<br/>yyyy = ano; MM = mês; dd = dia.</div></>}
      {aba==='Contador'&&<>{select('Contador',contador,C,[['counter','counter'],...nums.map(n=>['counter'+n,'Contador '+n])])}{select('Dígitos',digitos,D,Array.from({length:7},(_,n)=>[n,n===0?'Sem formato':n+' dígito(s)']))}{insert(Number(digitos)===0?'${%d%'+contador+'}':'${#0#%0'+digitos+'d%'+contador+'}')}</>}
      {aba==='Turno'&&<>{select('Bloco de turno',turno,T,nums.map(n=>[n,'Turno '+n]))}{insert('${schedule'+turno+'}')}</>}
      {aba==='Dados'&&<><strong>Dados XLSX</strong>{select('Contador XLSX',cx,X,numbered)}{select('Coluna',col,Y,numbered)}{insert('${%c'+cx+'%xlsx'+col+'}','INSERIR XLSX')}<strong>Dados TXT</strong>{insert('${%txt}','INSERIR TXT')}</>}
      {aba==='UDI'&&<><label style={{display:'grid',gap:5}}>ID UDI (0 a 9999)<input style={field} type="number" min="0" max="9999" inputMode="numeric" value={udi} onChange={e=>U(e.target.value)}/></label>{insert('${udia'+Math.max(0,Math.min(9999,parseInt(udi,10)||0))+'}','GS1')}{insert('${udi'+Math.max(0,Math.min(9999,parseInt(udi,10)||0))+'}','ADICIONAR UDI')}</>}
      </div><button type="button" style={btn} onClick={fecharEditor}>VOLTAR</button><footer className="ct-credit">Desenvolvido por Cássio Lucena • CEO Lucenaart</footer>
    </div></div>
  }

  function clampUdi() {
    let id = parseInt(udiId, 10)
    if (Number.isNaN(id)) id = 0
    return Math.max(0, Math.min(9999, id))
  }

  function selecionarImagem(event) {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = String(reader.result)
      const comma = dataUrl.indexOf(',')
      const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl
      setImagemBase64(b64);setImagemEditavel(null)
      setImagemNome(file.name)
      setPreview(dataUrl)
      setRetorno(`Imagem carregada: ${file.name}`)
    }
    reader.readAsDataURL(file)
  }

  // =========================================================
  // CÓDIGO DE BARRAS / QR CODE → IMAGEM — catálogo local
  // =========================================================
  const CODIGO_TESTE = '040.346.593.592-02'
  const CATALOGO_BMP_KEY = 'catalogo_codigo_bmp_v1'
  const LIMITE_BMP_BYTES = 10 * 1024 * 1024

  function carregarCatalogoBmp() {
    try {
      const catalogo = JSON.parse(localStorage.getItem(CATALOGO_BMP_KEY) || '{}')
      return catalogo && typeof catalogo === 'object' && !Array.isArray(catalogo) ? catalogo : {}
    } catch {
      return {}
    }
  }

  function salvarCatalogoBmp(catalogo) {
    localStorage.setItem(CATALOGO_BMP_KEY, JSON.stringify(catalogo))
  }

  function base64ParaBytes(base64) {
    const binario = atob(base64)
    const bytes = new Uint8Array(binario.length)
    for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i)
    return bytes
  }

  function validarBmpBase64(base64) {
    const bytes = base64ParaBytes(base64)
    if (bytes.length < 54 || bytes[0] !== 0x42 || bytes[1] !== 0x4d) {
      throw new Error('Selecione uma imagem válida.')
    }
    if (bytes.length > LIMITE_BMP_BYTES) throw new Error('Imagem maior que 10 MB.')
    return bytes
  }

  function mostrarBmpCatalogo(nome, base64, codigo = '') {
    setOrigemEfeito(null)
    validarBmpBase64(base64)
    setModo('image')
    setImagemNome(nome)
    setImagemBase64(base64);setImagemEditavel(null)
    setPreview(`data:image/bmp;base64,${base64}`)
    setCodigoDaPrevia(codigo)
    setProgresso(0)
  }

  function limparBmpDaPrevia() {
    setExtras([]); setOrdem(o=>o.filter(id=>!id.startsWith('imagem-')))
    if (textoAdicional) {
      setTexto(atual => [atual, textoAdicional].filter(Boolean).join(' '))
      setTextoAdicional('')
    }
    setOrigemEfeito(null)
    setCodigoDaPrevia('')
    setImagemNome('')
    setImagemBase64('');setImagemEditavel(null)
    setPreview('')
    setProgresso(0)
  }

  function alterarCodigoBmp(valor) {
    if(vinculoPrevia && vinculoPrevia.chave!==valor.trim()){
      setVinculoPrevia(null);setResultadoCodigoBmp('Código alterado. Toque em LOCALIZAR IMAGEM.')
    }
    setCodigoBmp(valor)
  }

  function abrirPreviaVinculo(chave, voltarAba='salvos') {
    if(enviando)return
    try {
      const catalogo=carregarCatalogoBmp()
      if(!Object.hasOwn(catalogo,chave))throw Error('Nenhuma imagem cadastrada para esse código.')
      const registro=catalogo[chave]
      validarBmpBase64(registro.base64)
      setVinculoPrevia({chave,nome:registro.nome,base64:registro.base64})
      setVoltarPreviaVinculo(voltarAba)
      setAbaCodigo('previa')
      setResultadoCodigoBmp('')
    } catch(error){setResultadoCodigoBmp(error.message)}
  }

  function buscarCodigoBmp(codigoForcado = '') {
    if(enviando)return
    const chave=(codigoForcado||codigoBmp).trim()
    setVinculoPrevia(null)
    if(!chave){setResultadoCodigoBmp('Leia ou digite o código primeiro.');return}
    try{
      const catalogo=carregarCatalogoBmp()
      if(!Object.hasOwn(catalogo,chave))throw Error('Nenhuma imagem cadastrada para '+chave+'.')
      const registro=catalogo[chave]
      validarBmpBase64(registro.base64)
      setVinculoPrevia({chave,nome:registro.nome,base64:registro.base64})
      setResultadoCodigoBmp(chave+' → '+nomeImagemVisivel(registro.nome))
    }catch(error){setResultadoCodigoBmp(error.message)}
  }

  function usarVinculoNaArea(){
    if(enviando||!vinculoPrevia)return
    try{
      const {chave,nome,base64}=vinculoPrevia
      const registro=carregarCatalogoBmp()[chave]
      if(!registro||registro.base64!==base64||registro.nome!==nome)throw Error('O vínculo foi alterado. Abra novamente.')
      validarBmpBase64(base64)
      inserirPecaCopiada({tipo:'imagem',imagem:{nome,base64,preview:'data:image/bmp;base64,'+base64},estilo:{}})
      setVinculoPrevia(null);setResultadoCodigoBmp('')
    }catch(error){setResultadoCodigoBmp(error.message)}
  }

  async function lerCodigoBmp() {
    if (enviando || lendoCodigo) return
    setLendoCodigo(true)
    try {
      const leitura = await CapacitorBarcodeScanner.scanBarcode({
        hint: CapacitorBarcodeScannerTypeHint.ALL,
        scanInstructions: 'Aponte a câmera para o código de barras ou QR Code'
      })
      const chave = String(leitura?.ScanResult || '').trim()
      if (!chave) return
      setCodigoBmp(chave)
      buscarCodigoBmp(chave)
    } catch (error) {
      const mensagem = error?.message || String(error)
      if (!/cancel/i.test(mensagem)) setRetorno(`ERRO NO LEITOR: ${mensagem}`)
    } finally {
      setLendoCodigo(false)
    }
  }

  const [abaCodigo,setAbaCodigo] = useState('inicio')
  const [vinculoPrevia,setVinculoPrevia] = useState(null)
  const [voltarPreviaVinculo,setVoltarPreviaVinculo] = useState('salvos')
  const [buscaVinculos,setBuscaVinculos] = useState('')
  const [versaoVinculos,setVersaoVinculos] = useState(0)
  const clipboardPeca = useRef(null)
  const imagemDaArea = useRef(null)
  const clonarPeca = valor => valor == null ? valor : JSON.parse(JSON.stringify(valor))

  function copiarNaArea() {
    if(enviando)return
    const img=imagens.find(i=>i.id===ativo)
    const valor=valorPeca(ativo)
    if(!img&&!valor){setRetorno('Selecione um objeto para copiar.');return}
    clipboardPeca.current=clonarPeca(img
      ? {tipo:'imagem',imagem:img,estilo:formatacao[ativo]||{}}
      : {tipo:'texto',valor,estilo:formatacao[ativo]||{}})
    setRetorno('Objeto copiado.')
    if(!img && navigator.clipboard?.writeText){
      try{Promise.resolve(navigator.clipboard.writeText(valor)).catch(()=>{})}catch{}
    }
  }

  function inserirPecaCopiada(item) {
    const vazio=!imagemSelecionada && textoLivre(blocoAtivo) && !valorPeca(blocoAtivo)
    const img=item.tipo==='imagem' ? clonarPeca(item.imagem) : null
    const principal=img&&!imagemBase64
    const id=img?(principal?'imagem':'imagem-'+crypto.randomUUID()):(vazio?blocoAtivo:'livre-'+crypto.randomUUID())
    if(img){
      if(principal){
        setImagemNome(img.nome);setImagemBase64(img.base64);setPreview(img.preview)
        setImagemEditavel(img.editableImage||null);setOrigemEfeito(null);setCodigoDaPrevia('');setModo('image')
      }else setExtras(a=>[...a,{...img,id}])
      if(vazio)setTextosLivres(t=>{const a={...t};delete a[blocoAtivo];return a})
      setImagemSelecionada(id)
    }else{
      setTextosLivres(t=>({...t,[id]:item.valor}))
      setBlocoAtivo(id);setImagemSelecionada(false)
    }
    setOrdem(o=>{
      if(vazio&&id===blocoAtivo)return o
      const a=o.filter(k=>k!==id),pos=a.indexOf(ativo)
      if(vazio&&pos>=0)a.splice(pos,1,id)
      else a.splice(pos<0?a.length:pos+1,0,id)
      return a
    })
    setFormatacao(f=>{
      const estilo=clonarPeca(item.estilo||{})
      if(vazio&&f[blocoAtivo]?.ctEspaco)estilo.ctEspaco=f[blocoAtivo].ctEspaco
      const a={...f,[id]:estilo}
      if(vazio&&id!==blocoAtivo)delete a[blocoAtivo]
      return a
    })
    editarId.current=null;cursorIcone.current=null;setPainel('area')
    setRetorno('Objeto colado.')
  }

  async function colarNaArea() {
    if(enviando)return
    try{
      if(clipboardPeca.current){inserirPecaCopiada(clipboardPeca.current);return}
      const valor=await navigator.clipboard.readText()
      if(valor)inserirPecaCopiada({tipo:'texto',valor,estilo:{}})
      else setRetorno('Nenhum objeto para colar.')
    }catch{setRetorno('Copie um objeto ou use Colar do teclado.')}
  }

  function acrescentarBitmap(imagem, nome) {
    const c=document.createElement('canvas'); c.width=imagem.naturalWidth||imagem.width; c.height=imagem.naturalHeight||imagem.height;
    const ctx=c.getContext('2d'); ctx.fillStyle='white'; ctx.fillRect(0,0,c.width,c.height); ctx.drawImage(imagem,0,0);
    bitmapIndustrial(c,nome)
  }

  const [bmpPendente, setBmpPendente] = useState(null)
  const previaBmpPendente = useRef(null)

  function usarBmpPendente() {
    const imagem = previaBmpPendente.current
    if (!imagem?.complete || !imagem.naturalWidth) {
      setRetorno('Aguarde a prévia da imagem carregar.')
      return
    }
    try {
      if (imagemBase64) {
        acrescentarBitmap(imagem, bmpPendente.nome)
      } else {
        mostrarBmpCatalogo(bmpPendente.nome, bmpPendente.base64)
        setPainel('area')
      }
      setBmpPendente(null)
    } catch (erro) {
      setRetorno(erro.message)
    }
  }

  const entradaCatalogo=useRef(null)
  async function importarCatalogo(ev){
    const file=ev.target.files?.[0]
    ev.target.value=''
    if(!file)return
    try{
      const erro=Error('Catálogo inválido ou incompatível. Nenhum vínculo foi alterado.')
      if(file.size>12*1024*1024)throw erro
      const dados=JSON.parse(await file.text())
      if(!dados||typeof dados!=='object'||Array.isArray(dados))throw erro
      const itens=Object.entries(dados)
      if(!itens.length)throw erro
      const novos=Object.create(null)
      for(const [codigo,item] of itens){
        if(!codigo.trim()||codigo!==codigo.trim()||typeof item?.nome!=='string'||typeof item.base64!=='string')throw erro
        const bytes=validarBmpBase64(item.base64),v=new DataView(bytes.buffer)
        const w=v.getInt32(18,true),h=Math.abs(v.getInt32(22,true)),off=v.getUint32(10,true)
        if(w<1||w>16384||h<1||h>240||off<62||v.getUint16(28,true)!==1||v.getUint32(30,true)!==0||off+Math.ceil(w/32)*4*h>bytes.length)throw erro
        novos[codigo]={nome:item.nome,base64:item.base64}
      }
      const atual=carregarCatalogoBmp()
      const repetidos=itens.filter(([k])=>Object.hasOwn(atual,k)).length
      if(repetidos&&!confirm('Substituir '+repetidos+' vínculo(s) existente(s)?'))return
      salvarCatalogoBmp({...atual,...novos})
      setVinculoPrevia(null);setBuscaVinculos('');setVersaoVinculos(v=>v+1)
      setResultadoCodigoBmp(itens.length+' vínculo(s) importado(s).')
    }catch(err){setResultadoCodigoBmp(err.name==='QuotaExceededError'?'Espaço insuficiente para salvar o catálogo.':'Não foi possível importar. Verifique o catálogo.')}
  }
  async function exportarCatalogo(){
    try{
      const dados=carregarCatalogoBmp()
      if(!Object.keys(dados).length)return setResultadoCodigoBmp('Nenhum vínculo para exportar.')
      const file=new File([JSON.stringify(dados)],'catalogo_lucenaart.json',{type:'application/json'})
      if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]})))await navigator.share({files:[file]})
      else{
        if(/iPhone|iPad|iPod/.test(navigator.userAgent))throw Error()
        const link=document.createElement('a');link.href=URL.createObjectURL(file);link.download=file.name;link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),30000)
      }
    }catch(err){if(err.name!=='AbortError')setResultadoCodigoBmp('Não foi possível compartilhar o catálogo neste dispositivo.')}
  }

  const arquivoVinculo = useRef(null)

  async function salvarArquivoVinculado(event) {
    const arquivo = event.target.files?.[0]
    event.target.value = ''
    const chave = codigoBmp.trim()
    if (!arquivo || !chave || enviando) return
    try {
      if (arquivo.size > 40*1024*1024) throw Error('Escolha uma foto de até 40 MB.')
      const head=new DataView(await arquivo.slice(0,54).arrayBuffer())
      const mono=head.byteLength===54 && head.getUint16(0,true)===0x4d42 && head.getUint16(28,true)===1 && !head.getUint32(30,true)
      const largura=mono && head.getInt32(18,true), altura=mono && Math.abs(head.getInt32(22,true))
      let base64, nome=arquivo.name
      if(mono && largura>0 && largura<=16384 && altura>0 && altura<=240 && arquivo.size<=LIMITE_BMP_BYTES){
        const off=head.getUint32(10,true)
        if(off<54||off+Math.ceil(largura/32)*4*altura>arquivo.size) throw Error('Imagem incompleta.')
        base64=arrayBufferToBase64(await arquivo.arrayBuffer())
      } else {
        const url=URL.createObjectURL(arquivo)
        try {
          const im=new Image()
          await new Promise((ok,fail)=>{im.onload=ok;im.onerror=()=>fail(Error('Não foi possível abrir a foto. Escolha outra imagem.'));im.src=url})
          const scale=Math.min(1,16384/im.naturalWidth,240/im.naturalHeight)
          const w=Math.max(1,Math.round(im.naturalWidth*scale)),h=Math.max(1,Math.round(im.naturalHeight*scale))
          const c=document.createElement('canvas');c.width=w;c.height=h
          const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,w,h)
          ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,w,h)
          const d=ctx.getImageData(0,0,w,h)
          for(let i=0;i<d.data.length;i+=4){const p=.299*d.data[i]+.587*d.data[i+1]+.114*d.data[i+2]>=128?255:0;d.data.set([p,p,p,255],i)}
          ctx.putImageData(d,0,0)
          base64=arrayBufferToBase64(encodeIndustrialBmp(c))
          nome=arquivo.name.replace(/\.[^.]+$/, '')+'.bmp'
        } finally { URL.revokeObjectURL(url) }
      }
      validarBmpBase64(base64)
      const catalogo = carregarCatalogoBmp()
      if (Object.hasOwn(catalogo,chave) && !window.confirm('Substituir o vínculo existente?')) return
      salvarCatalogoBmp({...catalogo,[chave]:{nome,base64}})
      setVinculoPrevia({chave,nome,base64});setVersaoVinculos(v=>v+1)
      setResultadoCodigoBmp('Vínculo salvo: '+chave+' → '+nomeImagemVisivel(nome))
    } catch (error) {setResultadoCodigoBmp(error.message)}
  }

  function excluirVinculo(chave=codigoBmp.trim()) {
    if(enviando)return false
    const catalogo=carregarCatalogoBmp()
    if(!chave||!Object.hasOwn(catalogo,chave)){
      setResultadoCodigoBmp('Nenhum vínculo salvo para esse código.');return false
    }
    if(!window.confirm('Excluir vínculo de '+chave+'? O arquivo de origem será preservado.'))return false
    try{
      delete catalogo[chave];salvarCatalogoBmp(catalogo)
      if(vinculoPrevia?.chave===chave)setVinculoPrevia(null)
      setVersaoVinculos(v=>v+1);setResultadoCodigoBmp('Vínculo excluído.');return true
    }catch(error){setResultadoCodigoBmp(error.message);return false}
  }

  function selecionarBmpCatalogo(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const dataUrl = String(reader.result)
        const comma = dataUrl.indexOf(',')
        const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl
        validarBmpBase64(b64)
        setBmpPendente({ nome: file.name, base64: b64 })
      } catch (error) {
        setRetorno(`ERRO: ${error?.message || String(error)}`)
      } finally {
        event.target.value = ''
      }
    }
    reader.readAsDataURL(file)
  }


  const conectado = status.startsWith('CT120 CONECTADO')

  function limparConteudo() {
    setCampoInicial(false)
    cursorIcone.current=null
    setTextosLivres({})
    setExtras([]); editarId.current=null; setImagemSelecionada(false)
    setTextoAdicional('')
    setFormatacao({})
    setBlocoAtivo('texto')
    setOrdem(['texto','imagem','adicional'])
    setOrigemEfeito(null)
    setCodigoDaPrevia('')
    setTexto('')
    setImagemNome('')
    setImagemBase64('');setImagemEditavel(null)
    setPreview('')
    setRetorno('')
    setProgresso(0)
  }

  function encodeIndustrialBmp(c) {
    const w=c.width,h=c.height,stride=Math.ceil(w/32)*4;
    const b=new Uint8Array(62+stride*h),v=new DataView(b.buffer),d=c.getContext('2d').getImageData(0,0,w,h).data;
    b[0]=66;b[1]=77;v.setUint32(2,b.length,true);v.setUint32(10,62,true);v.setUint32(14,40,true);v.setInt32(18,w,true);v.setInt32(22,h,true);v.setUint16(26,1,true);v.setUint16(28,1,true);v.setUint32(34,stride*h,true);v.setUint32(46,2,true);b.set([255,255,255,0],58);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4]>127)b[62+(h-1-y)*stride+(x>>3)]|=128>>(x%8);
    return b
  }
  function bitmapIndustrial(c,nome,painelDestino='area',editableImage=null) {
    let raw='';for(const byte of encodeIndustrialBmp(c))raw+=String.fromCharCode(byte);
    const base64=btoa(raw), url=c.toDataURL(), id=editarId.current; editarId.current=null;
    if (!id && textoLivre(blocoAtivo) && !valorPeca(blocoAtivo)) {
      const alvo=blocoAtivo, novo=imagemBase64?'imagem-'+crypto.randomUUID():'imagem'
      if(imagemBase64)setExtras(a=>[...a,{id:novo,nome,base64,preview:url,editableImage}])
      else {mostrarBmpCatalogo(nome,base64);setImagemEditavel(editableImage);setPreview(url)}
      setOrdem(o=>o.filter(k=>k!==novo).map(k=>k===alvo?novo:k))
      setFormatacao(f=>{const a={...f,[novo]:{ctEspaco:f[alvo]?.ctEspaco||0}};delete a[alvo];return a})
      setTextosLivres(t=>{const a={...t};delete a[alvo];return a})
      setImagemSelecionada(novo);cursorIcone.current=null
    }
    else if (id && id!=='imagem') { setExtras(a=>a.map(i=>i.id===id?{...i,nome,base64,preview:url,editableImage}:i)); }
    else if (imagemBase64 && !id) { const novo='imagem-'+crypto.randomUUID(); setExtras(a=>[...a,{id:novo,nome,base64,preview:url,editableImage}]); setOrdem(o=>[...o,novo]); }
    else { mostrarBmpCatalogo(nome,base64);setImagemEditavel(editableImage);setPreview(url); }
    setPainel(painelDestino);
  }
  const effectCanvas = useRef(null)
  const [effectFits, setEffectFits] = useState(false)

  useEffect(() => {
    if (!efeito || !effectCanvas.current) return
    const canvas = effectCanvas.current
    const ctx = canvas.getContext('2d', {willReadFrequently:true})
    let cancelled = false

    function draw() {
      if (cancelled) return
      if (!texto.trim()) {
        canvas.width = canvas.height = 1
        setEffectFits(false)
        return
      }
      const lines = texto.split(/\r?\n/)
      const padding = marginE + (efeito === 'vazado' ? Math.ceil(strokeE / 2) : 0)
      const font = size => `${italicE ? 'italic ' : ''}${boldE ? 'bold ' : ''}${size}px ${fonteEfeito}`
      let size = sizeE
      let layout
      for (; size >= 8; size--) {
        ctx.font = font(size)
        ctx.textBaseline = 'alphabetic'
        const metrics = lines.map(line => ctx.measureText(line))
        const left = Math.max(0, ...metrics.map(m => m.actualBoundingBoxLeft || 0))
        const right = Math.max(1, ...metrics.map(m => Math.max(m.width, m.actualBoundingBoxRight || 0)))
        const ascent = Math.max(size, ...metrics.map(m => m.actualBoundingBoxAscent || 0))
        const descent = Math.max(Math.ceil(size * .2), ...metrics.map(m => m.actualBoundingBoxDescent || 0))
        const step = Math.ceil(ascent + descent)
        const width = Math.ceil(left + right) + 2 * padding
        const height = step * lines.length + 2 * padding
        if (width <= 480 && height <= 240) {
          layout = {left, ascent, step, width, height}
          break
        }
      }
      setEffectFits(Boolean(layout))
      if (!layout) {
        canvas.width = canvas.height = 1
        return
      }
      const {left, ascent, step, width, height} = layout
      canvas.width = width
      canvas.height = height
      ctx.fillStyle = efeito === 'negativo' ? 'black' : 'white'
      ctx.fillRect(0, 0, width, height)
      ctx.font = font(size)
      ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = efeito === 'negativo' ? 'white' : 'black'
      ctx.strokeStyle = 'black'
      ctx.lineWidth = strokeE
      ctx.lineJoin = 'round'
      lines.forEach((line, index) => {
        const y = padding + ascent + index * step
        if (efeito === 'vazado') ctx.strokeText(line, padding + left, y)
        else ctx.fillText(line, padding + left, y)
      })
      const pixels = ctx.getImageData(0, 0, width, height)
      for (let i = 0; i < pixels.data.length; i += 4) {
        const value = pixels.data[i] >= 128 ? 255 : 0
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value
      }
      ctx.putImageData(pixels, 0, 0)
    }

    draw()
    document.fonts?.ready.then(draw)
    return () => { cancelled = true }
  }, [texto, efeito, fonteEfeito, boldE, italicE, sizeE, strokeE, marginE])

  function aplicarEfeito() {
    if (!effectFits || !effectCanvas.current) return
    bitmapIndustrial(effectCanvas.current, 'texto-efeito.bmp')
    setOrigemEfeito({ texto, efeito, fonteEfeito, boldE, italicE, sizeE, strokeE, marginE })
    setTexto('')
    setEfeito('');setUniversalTab(null)
  }

  return (
    <div className={`app-shell${ctIOSLayout ? ' ct-ios-layout' : ''}`}>
      <style>{`
        .app-shell.ct-ios-layout {box-sizing:border-box;min-width:0;max-width:100%;-webkit-text-size-adjust:100%;text-size-adjust:100%;padding-top:max(0px,env(safe-area-inset-top,0px))!important;padding-bottom:max(0px,env(safe-area-inset-bottom,0px))!important}
        @media (orientation:portrait) {
          .app-shell.ct-ios-layout {padding-top:max(54px,env(safe-area-inset-top,0px))!important;padding-bottom:max(22px,env(safe-area-inset-bottom,0px))!important}
        }
        .app-shell.ct-ios-layout .workspace,.app-shell.ct-ios-layout .work-area {min-width:0;box-sizing:border-box;max-width:100%}
        .app-shell.ct-ios-layout .work-preview {box-sizing:border-box;max-width:100%;min-width:0}
        .app-shell.ct-ios-layout .work-actions,.app-shell.ct-ios-layout .nav-grid {display:grid!important;gap:5px!important;min-width:0;max-width:100%}
        .app-shell.ct-ios-layout .work-actions {grid-template-columns:repeat(4,minmax(0,1fr))!important}
        .app-shell.ct-ios-layout .nav-grid {grid-template-columns:repeat(5,minmax(0,1fr))!important}
        .app-shell.ct-ios-layout .work-actions>.btn,.app-shell.ct-ios-layout .nav-grid>.btn {box-sizing:border-box;width:100%!important;min-width:0!important;margin:0!important;padding:5px 2px!important;min-height:48px!important;white-space:normal!important;line-height:1.15!important;font-size:10px!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:4px!important}
        .app-shell.ct-ios-layout .work-actions>.btn svg,.app-shell.ct-ios-layout .nav-grid>.btn svg {width:22px!important;height:22px!important;flex:none}
      `}</style>
      <header className="topbar">
        <img className="brand-logo" src="/logo-lucenaart.jpg" alt="Lucenaart do Brasil"
          onError={e => { e.currentTarget.style.display = 'none'; e.currentTarget.nextElementSibling.hidden = false }} />
        <div className="brand-fallback" hidden>LUCENAART <small>DO BRASIL</small></div>
        <div className="product-title">CT 120 Destroyer</div>
        <div className="brand-tagline">A SUA PRODUÇÃO NÃO PODE PARAR</div>
      </header>
      <main className="workspace">
        <div className={`connection-status ${conectado ? 'online' : ''}`}>
          <span aria-hidden="true">● </span><span role="status" style={{fontSize:'inherit'}}>{status}</span>
          {!conectado && (status === 'Desconectado' || status.startsWith('Erro:')) &&
            <> <span aria-hidden="true">•</span> <button type="button" disabled={enviando}
              onClick={conectarCT120}
              style={{background:'none',border:0,color:'inherit',font:'inherit',minHeight:44,cursor:'pointer'}}>
              TOQUE PARA CONECTAR
            </button></>}
        </div>
        <section className="work-area">
          <h2>ÁREA DE TRABALHO</h2>
          <div className="work-preview ct-composicao ct-area-fixa" style={{'--ct-escala': escalaVisual}}>
            {texto && <span {...arrasteDaPeca('texto')} className={ativo==='texto'?'ct-peca-ativa':''} style={{ ...formatacao.texto,...espacoPeca('texto'), touchAction:'pan-y', order: ordem.indexOf('texto'), flex: '0 0 auto', whiteSpace: 'pre' }}>{previaTexto(texto,formatacao.texto)}</span>}
            {imagens.map(i=><img key={i.id} {...arrasteDaPeca(i.id)} tabIndex={0} className={imagemSelecionada===i.id?'ct-imagem-selecionada':'ct-imagem-selecionavel'} onFocus={()=>setImagemSelecionada(i.id)} src={previaResize(i)} alt={nomeImagemVisivel(i.nome)} style={{...espacoPeca(i.id),order:ordem.indexOf(i.id),touchAction:'pan-y',flexShrink:0,objectFit:'contain'}}/>)}
            {preview && textoAdicional && <span {...arrasteDaPeca('adicional')} style={{ ...formatacao.adicional,...espacoPeca('adicional'),touchAction:'pan-y',order: ordem.indexOf('adicional'), flexShrink: 0, whiteSpace: 'pre'}}>{previaTexto(textoAdicional,formatacao.adicional)}</span>}
            {ordem.filter(textoLivre).map(id=>textosLivres[id] && <span key={id} {...arrasteDaPeca(id)} className={ativo===id?'ct-peca-ativa':''} style={{...formatacao[id],...espacoPeca(id),order:ordem.indexOf(id),whiteSpace:'pre',flexShrink:0,touchAction:'pan-y'}}>{previaTexto(textosLivres[id],formatacao[id])}</span>)}
            {ordem.map(id=>renderEspacador(id,ordem.indexOf(id)))}
            {!pecasVisiveis.length && <button type="button" className="ct-plus-vazio" onClick={toqueMais} disabled={enviando} style={{margin:"auto",userSelect:"none",WebkitUserSelect:"none",touchAction:"manipulation",pointerEvents:"auto",cursor:"pointer"}}>+</button>}
          </div>

        </section>
        {['area','texto','variaveis','icones'].includes(painel) && (        <section className="content-section">
          {painel !== 'area' && <h2>{painel.toUpperCase()}</h2>}
          {['area','texto','variaveis'].includes(painel) && (
            <div className="input-panel">
              <label htmlFor="conteudo">Conteúdo</label>
              <div className={"ct-conteudo-fixo" + (temComposicaoVisual ? " ct-conteudo-composto" : "")} style={temComposicaoVisual ? {'--ct-escala': escalaVisual, display:'flex', alignItems:'center', gap:4, overflowX:'auto',
                background:'white', border:'1px solid #1039d8', borderRadius:6, padding:6, maxWidth:'100%'} : undefined}>
                {ordem.filter(id=>pecasVisiveis.includes(id)).map(id=>{
                  const img=imagens.find(i=>i.id===id)
                  if(img){
                    const selecionado=ativo===id
                    return <span key={id} style={{position:'relative',display:'inline-flex',flex:'0 0 auto',alignSelf:'center',...espacoPeca(id),order:ordem.indexOf(id)*2}}>
                      <img {...arrasteDaPeca(id)} tabIndex={0} className={selecionado?'ct-imagem-selecionada':'ct-imagem-selecionavel'} src={previaResize(img)} alt={nomeImagemVisivel(img.nome)} style={{touchAction:'pan-y'}}/>
                      {selecionado&&<button type="button" aria-label="Redimensionar proporcionalmente" title="Arraste para aumentar ou diminuir" onPointerDown={e=>iniciarResize(e,img)} onPointerMove={moverResize} onPointerUp={finalizarResize} onPointerCancel={e=>finalizarResize(e,true)} onLostPointerCapture={e=>finalizarResize(e,true)} onClick={e=>e.stopPropagation()} style={{position:'absolute',right:0,bottom:0,width:18,height:18,padding:0,margin:0,border:'1px solid white',borderRadius:3,background:'#1039d8',color:'white',fontSize:12,lineHeight:'16px',touchAction:'none',cursor:'nwse-resize',zIndex:2}}>↘</button>}
                    </span>
                  }
                  const v=valorPeca(id)
                  return <textarea key={id} id={id==='texto'?'conteudo':id} {...arrasteDaPeca(id)} aria-label={id==='adicional'?'Texto adicional':'Texto'} className={ativo===id?'ct-peca-ativa':''} value={v} onFocus={()=>{setBlocoAtivo(id);setImagemSelecionada(false)}} onBlur={()=>{if(id==='texto'&&!v)setCampoInicial(false)}} onSelect={e=>guardarCursor(id,e)} onClick={e=>{guardarCursor(id,e);if(v)toquePeca(id)}} onChange={e=>{const v=e.target.value;if(id==='texto')setTexto(v);else if(id==='adicional')setTextoAdicional(v);else setTextosLivres(t=>({...t,[id]:v}))}} disabled={enviando} rows={Math.max(1,v.split('\n').length)} wrap="off" style={{...formatacao[id],...espacoPeca(id),order:ordem.indexOf(id)*2,width:!v&&textoLivre(id)?2:larguraCampo(v,4),minWidth:!v&&textoLivre(id)?0:undefined,flex:'0 0 auto',whiteSpace:'pre',touchAction:'pan-y',cursor:v?'pointer':'text'}}/>
                })}
                {ordem.map(id=>renderEspacador(id,ordem.indexOf(id)*2))}
                {(pecasVisiveis.length > 0 || textoLivre(blocoAtivo)) && <span aria-hidden="true" className="ct-cursor-insercao" style={{order:ordem.includes(ativo)?ordem.indexOf(ativo)*2+1:ordem.length*2,marginLeft:0,flex:'0 0 2px',height:32,background:'#1039d8',pointerEvents:'none',alignSelf:'center',animation:'ctCursorPisca 1s step-end infinite'}} />}
                <style>{`@keyframes ctCursorPisca{0%,100%{opacity:1}50%{opacity:0}}`}</style>
                {!pecasVisiveis.length && !campoInicial && !textoLivre(blocoAtivo) && <button type="button" className="ct-plus-vazio" onClick={toqueMais} disabled={enviando} style={{margin:"auto",userSelect:"none",WebkitUserSelect:"none",touchAction:"manipulation",pointerEvents:"auto",cursor:"pointer"}}>+</button>}

              </div>
              <style>{`.input-panel .ct-grid-quatro,.input-panel .ct-grid-tres{display:grid!important;gap:4px!important;width:100%;grid-template-columns:repeat(4,minmax(0,1fr))!important}.input-panel .ct-grid-tres{grid-template-columns:repeat(3,minmax(0,1fr))!important}.input-panel .ct-grid-quatro>.btn,.input-panel .ct-grid-tres>.btn{width:100%!important;min-width:0!important;margin:0!important;min-height:40px;height:auto;padding:6px 3px!important;font-size:11px!important;white-space:normal!important;line-height:1.15;border-radius:7px!important}`}</style>
              <div className="ct-nav-pecas ct-grid-quatro"><button className="btn" onClick={()=>moverPeca(-1)} disabled={enviando}>← Anterior</button><button className="btn" onClick={()=>moverPeca(1)} disabled={enviando}>Próximo →</button><button className="btn" onClick={duplicarPeca} disabled={enviando||!pecasVisiveis.includes(ativo)}>Duplicar</button><button className="btn" onClick={novoCampo} disabled={enviando}>Inserir no final</button></div>
              {<div className="text-tools-row ct-grid-tres">
                <button className="btn btn-full" ref={textoBotaoRef} disabled={enviando} onClick={abrirTextoNativo}>EDITOR DE TEXTO</button>
                <button className="btn btn-full" disabled={enviando} ref={editorBotaoRef} onClick={abrirNovaVariavel}>EDITOR DE VARIÁVEIS</button>
                <button className="btn btn-full" disabled={enviando} onClick={() => {
                  if(origemEfeito && (!selecionada || selecionada.id==='imagem')) {
                    setTexto(origemEfeito.texto);setFonteEfeito(origemEfeito.fonteEfeito);setBoldE(origemEfeito.boldE);setItalicE(origemEfeito.italicE);setSizeE(origemEfeito.sizeE);setStrokeE(origemEfeito.strokeE);setMarginE(origemEfeito.marginE);
                  }
                  editarId.current=selecionada?.id||null;setPreviaUniversal(selecionada?.preview||null);setProjetoUniversal(selecionada?.editableImage||null);setUniversalTab('image');setUniversalTool('Tamanho da letra');setEfeito('');
                }}>EDITOR UNIVERSAL</button>
              </div>}
              <div className="edit-actions ct-grid-quatro"><button className="btn" disabled={enviando} onClick={copiarNaArea}>Copiar</button><button className="btn" disabled={enviando} onClick={colarNaArea}>Colar</button><button className="btn" disabled={enviando} onClick={()=>ajustarEspaco(-4)}>− Espaço</button><button className="btn" disabled={enviando} onClick={()=>ajustarEspaco(4)}>+ Espaço</button><button className="btn ct-remover" disabled={enviando} style={{gridColumn:"span 2"}} onClick={removerSelecao}>Remover</button><button className="btn" style={{gridColumn:"span 2"}} onClick={()=>setPainel('area')}>Voltar</button></div>
            </div>
          )}

          {painel==='icones' && <IconesPRO onSymbol={inserirSimbolo} onBitmap={inserirBitmapIcone} disabled={enviando} onBack={()=>setPainel('area')}/>}
        </section>)}
        <section className="work-controls">          <div className="work-actions">
           <button className="btn save" disabled={enviando} onClick={() => { if(nomeTrabalho.trim()) salvarTrabalho(); else setPainel('trabalhos') }}><Icon name="save"/>SALVAR</button>
           <button className="btn" disabled={enviando} onClick={() => setPainel('trabalhos')}><Icon name="folder"/>ABRIR</button>
           <button className="btn" disabled={enviando || !conectado} onClick={enviar}><Icon name="send"/>ENVIAR</button>
           <button className="btn clear" disabled={enviando} onClick={limparConteudo}><Icon name="trash"/>LIMPAR</button>
          </div>
          {enviando && <button className="btn stop" onClick={pararEnvio}>Parar envio</button>}
          <div className="progress-label">{enviando ? "ENVIANDO" : "AGUARDANDO ENVIO"} • {progresso}%</div><progress max="100" value={progresso} />
        </section>
        <nav className="nav-grid">{[['texto','texto','TEXTO'],['variaveis','variaveis','VARIÁVEIS'],['codigos','codigos','CÓDIGOS'],['imagens','imagens','IMAGENS'],['icones','grid','ÍCONES'],['area','grid','ÁREA'],['trabalhos','folder','TRABALHOS'],['novo','novo','NOVO'],['mais','grid','MAIS'],['bluetooth','printer','DATADOR']].map(([id,icone,nome]) => <button key={id} className={'btn '+(painel===id?'selected':'')} disabled={enviando} onClick={()=>{if(id==='novo'){novoTrabalho();setPainel('texto');return}if(id==='codigos'){setVinculoPrevia(null);setResultadoCodigoBmp('');setBuscaVinculos('');setAbaCodigo('inicio');setPainel('codigos');return}editarId.current=null;if(id==='imagens'){setPreviaUniversal(null);setProjetoUniversal(null);setEfeito('');setUniversalTab('image');return}if(id==='texto'||id==='variaveis'){flushSync(()=>setPainel('area'));if(id==='texto')abrirTextoNativo();else abrirNovaVariavel();return}setPainel(id)}}><Icon name={icone}/>{nome}</button>)}</nav>
        {painel==='codigos' && <section className={'content-section ct-codigos-pro '+(['inicio','vincular','salvos','previa'].includes(abaCodigo)?'ct-links':'')} style={{position:'fixed',inset:0,zIndex:9999,background:'#f0f3fa',overflowY:'auto',boxSizing:'border-box',padding:'max(64px, calc(env(safe-area-inset-top, 0px) + 12px)) 12px calc(env(safe-area-inset-bottom, 0px) + 12px)'}}>
          <style>{`.ct-codigos-pro .btn{background:#1236CE;color:white;border:0;border-radius:10px;min-height:46px;box-shadow:none;white-space:normal;min-width:0}.ct-codigos-pro .btn:disabled{opacity:.45}.ct-codigos-pro .btn svg{width:100%;height:100%}.ct-codigos-pro .ct-excluir{background:#b32626;color:white}.ct-codigos-pro .ct-inativo{opacity:.58}
          .ct-links>div:first-of-type{background:white;padding:14px;box-sizing:border-box;gap:7px!important;border-radius:8px}
          .ct-links [role=heading]{color:#1546c6!important;background:white!important;text-align:left!important;padding:6px 0!important}
          .ct-links input:not([type=file]){border:0;border-bottom:1px solid #999;border-radius:0;background:white;color:#222}
          .ct-links .btn{border-radius:7px;min-height:44px;background:#0648dc;font-size:13px}
          .ct-links .ct-excluir{background:#cf192a}
          .ct-links .lista-links{max-height:45vh;overflow:auto}
          .ct-links .lista-links>div{border:0!important;border-bottom:1px solid #ddd!important;padding:7px 0!important;font-size:14px;overflow-wrap:anywhere}
          .ct-links .lista-links>div>div{flex-shrink:0}
          .ct-links .lista-links>div{flex:none}`}</style>
          <div style={{width:'100%',maxWidth:700,margin:'0 auto',display:'flex',flexDirection:'column',gap:10}}>
            <div role="heading" aria-level={2} style={{background:'#1236CE',color:'white',borderRadius:8,padding:'13px 8px',textAlign:'center',fontWeight:700,fontSize:18}}>
              {abaCodigo==='inicio'?'CENTRAL DE CÓDIGOS PRO':abaCodigo==='gerar'?'GERADOR DE CÓDIGOS':abaCodigo==='leitor'?'LEITOR UNIVERSAL':abaCodigo==='salvos'?'VÍNCULOS SALVOS':abaCodigo==='previa'?'PRÉVIA DA IMAGEM':'VÍNCULOS DE IMAGENS'}
            </div>
            {abaCodigo==='inicio' && <>
              <div style={{textAlign:'center',fontSize:14,color:'#163d91'}}>Escolha a ferramenta que deseja utilizar.</div>
              {[['gerar','codigos','Gerador de Códigos','QR Code, códigos de barras e números'],['leitor','scan','Leitor Universal','Ler, organizar e utilizar o conteúdo'],['vincular','link','Vínculos de Imagens','Vincular, localizar e consultar imagens salvas']].map(([id,ico,titulo,descricao])=>
                <button key={id} className="btn" disabled={enviando} onClick={()=>id==='leitor'?abrirLeitorUniversal():setAbaCodigo(id)} style={{display:'grid',gridTemplateColumns:'36px minmax(0,1fr) 36px',alignItems:'center',gap:5,textAlign:'center',borderRadius:12,minHeight:94,padding:10,width:'100%'}}>
                  <span style={{display:'block',width:36,height:36}}><Icon name={ico}/></span>
                  <span style={{minWidth:0,display:'flex',flexDirection:'column',gap:4}}><strong style={{fontSize:16}}>{titulo}</strong><span style={{fontSize:12,fontWeight:400,color:'white'}}>{descricao}</span></span>
                  <span aria-hidden="true"/>
                </button>)}
              <button className="btn btn-full" onClick={()=>setPainel('area')}>VOLTAR</button>
            </>}
            {abaCodigo==='gerar' && <GeradorCodigos onUse={inserirBitmapIcone} disabled={enviando} onBack={()=>setAbaCodigo('inicio')}
            onCopy={(canvas,nome)=>{
              const copia=document.createElement('canvas')
              copia.width=canvas.width;copia.height=canvas.height
              copia.getContext('2d').drawImage(canvas,0,0)
              let raw='';for(const byte of encodeIndustrialBmp(copia))raw+=String.fromCharCode(byte)
              clipboardPeca.current={tipo:'imagem',imagem:{nome,base64:btoa(raw),preview:copia.toDataURL()},estilo:{}}
              setRetorno('Código copiado.')
              setPainel('area')
            }}/>}
            {abaCodigo==='leitor' && <>
              <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:6}}>
                {[['Câmera','camera',lerCameraUniversal],['Galeria','imagens',()=>leitorGaleria.current?.click()],['Arquivos','folder',()=>leitorArquivos.current?.click()]].map(([label,ico,acao])=>
                  <button key={label} className="btn" disabled={enviando||lendoCodigo} onClick={acao} style={{minHeight:50,fontSize:12,padding:5}}>{label}</button>)}
              </div>
              <input ref={leitorGaleria} type="file" accept="image/*" hidden onChange={lerImagemUniversal}/>
              <input ref={leitorArquivos} type="file" accept="image/*,.bmp,.png,.jpg,.jpeg,.webp" hidden onChange={lerImagemUniversal}/>
              <div id="ctLeitorImagem" style={{position:'absolute',width:1,height:1,overflow:'hidden',visibility:'hidden',pointerEvents:'none'}} aria-hidden="true"/>
              <p role="status" style={{fontSize:13,color:'#163d91',margin:0,overflowWrap:'anywhere'}}>{leituraStatus||(leituraOriginal===null?'Exemplo editável: digite, apague ou cole seu conteúdo.':'Conteúdo para impressão.')}</p>
              <textarea ref={leitorCampo} aria-label="Conteúdo para impressão" placeholder="Digite ou cole o conteúdo" disabled={enviando||lendoCodigo} value={leituraTexto} onChange={e=>editarLeitura(e.target.value)} rows={7} style={{fontSize:16,width:'100%',minHeight:150,boxSizing:'border-box',border:'1px solid #b8c8da',borderRadius:8,padding:10,background:'white',resize:'vertical',color:'#222'}}/>
              <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:5}}>
                <button className="btn" disabled={enviando||lendoCodigo||!leituraTexto} onClick={copiarLeitura}>Copiar</button>
                <button className="btn" disabled={enviando||lendoCodigo} onClick={colarLeitura}>Colar</button>
                <button className="btn" disabled={enviando||lendoCodigo} onClick={()=>editarLeitura('')}>Limpar</button>
              </div>
              <div style={{fontSize:14,color:'#163d91'}}>Organização para impressão</div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:5}}>
                {[['original','Original'],['1','1 linha'],['2','2 linhas'],['3','3 linhas']].map(([id,label])=><button key={id} className={'btn '+(leituraModo===id?'':'ct-inativo')} aria-pressed={leituraModo===id} disabled={lendoCodigo||enviando} onClick={()=>mudarLinhasLeitor(id)} style={{fontSize:11,minHeight:46,padding:4}}>{label}</button>)}
              </div>
              <button className="btn btn-full" disabled={leituraOriginal===null||!leituraTexto.trim()||enviando||lendoCodigo} onClick={()=>inserirSimbolo(leituraTexto)}>USAR NA ÁREA DE TRABALHO</button>
              <button className="btn btn-full" disabled={lendoCodigo} onClick={()=>setAbaCodigo('inicio')}>VOLTAR</button>
            </>}
            {abaCodigo==='vincular'&&<>
              <input style={{width:'100%',boxSizing:'border-box',fontSize:16,minHeight:46}} aria-label="Código para vincular" placeholder="Leia ou digite o código" value={codigoBmp} onChange={e=>alterarCodigoBmp(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!lendoCodigo){e.preventDefault();buscarCodigoBmp()}}} disabled={enviando||lendoCodigo}/>
              <input ref={arquivoVinculo} type="file" accept="image/*,.bmp,.png,.jpg,.jpeg" hidden onChange={salvarArquivoVinculado}/>
              <button className="btn btn-full" disabled={enviando||lendoCodigo} onClick={lerCodigoBmp}>LER CÓDIGO</button>
              <button className="btn btn-full" disabled={enviando||lendoCodigo} onClick={()=>{if(!codigoBmp.trim()){setResultadoCodigoBmp('Leia ou digite o código primeiro.');return}arquivoVinculo.current?.click()}}>VINCULAR IMAGEM</button>
              <button className="btn btn-full" disabled={enviando||lendoCodigo} onClick={()=>buscarCodigoBmp()}>LOCALIZAR IMAGEM</button>
              <button className="btn btn-full" disabled={lendoCodigo} onClick={()=>{setAbaCodigo('salvos');setBuscaVinculos('');setResultadoCodigoBmp('')}}>VÍNCULOS SALVOS</button>
              <p role="status" style={{overflowWrap:'anywhere',color:'#163d91',margin:0,fontSize:13}}>{resultadoCodigoBmp||'Associe um código a uma imagem de impressão.'}</p>
              <div style={{background:'white',border:'1px solid #cbd5e1',borderRadius:8,padding:10,textAlign:'center',minHeight:150}}>
                {vinculoPrevia?.chave===codigoBmp.trim()&&<img src={'data:image/bmp;base64,'+vinculoPrevia.base64} alt="Imagem vinculada" style={{maxWidth:'100%',maxHeight:150,objectFit:'contain'}}/>}
              </div>
              <button className="btn btn-full ct-excluir" disabled={enviando||lendoCodigo} onClick={()=>excluirVinculo()}>EXCLUIR VÍNCULO</button>
              <button className="btn btn-full" disabled={!vinculoPrevia||vinculoPrevia.chave!==codigoBmp.trim()||enviando||lendoCodigo} onClick={usarVinculoNaArea}>USAR NA ÁREA DE TRABALHO</button>
              <button className="btn btn-full" disabled={lendoCodigo} onClick={()=>setAbaCodigo('inicio')}>VOLTAR</button>
            </>}
            {abaCodigo==='salvos'&&<>
              <input style={{width:'100%',boxSizing:'border-box',fontSize:16,minHeight:46}} aria-label="Pesquisar vínculo" placeholder="Pesquisar código ou nome da imagem" value={buscaVinculos} onChange={e=>setBuscaVinculos(e.target.value)}/>
              <div className="lista-links" key={versaoVinculos} style={{display:'flex',flexDirection:'column',gap:8}}>
                {Object.entries(carregarCatalogoBmp()).sort(([a],[b])=>a.localeCompare(b)).filter(([chave,item])=>(chave+' '+nomeImagemVisivel(item.nome)).toLowerCase().includes(buscaVinculos.trim().toLowerCase())).map(([chave,item])=>
                  <div key={chave} style={{background:'white',border:'1px solid #d9e1ef',borderRadius:8,padding:10}}>
                    <p style={{overflowWrap:'anywhere',fontSize:14,color:'#333',margin:'0 0 8px'}}>{chave} → {nomeImagemVisivel(item.nome)}</p>
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6}}>
                      <button className="btn" disabled={enviando} onClick={()=>abrirPreviaVinculo(chave)}>ABRIR</button>
                      <button className="btn ct-excluir" disabled={enviando} onClick={()=>excluirVinculo(chave)}>EXCLUIR</button>
                    </div>
                  </div>)}
                {!Object.keys(carregarCatalogoBmp()).length&&<p>Nenhum vínculo salvo.</p>}
              </div>
              <input type="file" ref={entradaCatalogo} hidden accept=".json,application/json" onChange={importarCatalogo}/>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6}}>
                <button className="btn" disabled={enviando} onClick={()=>entradaCatalogo.current.click()}>IMPORTAR CATÁLOGO</button>
                <button className="btn" disabled={enviando} onClick={exportarCatalogo}>EXPORTAR CATÁLOGO</button>
              </div>
              <p role="status" style={{margin:0,color:'#163d91',overflowWrap:'anywhere'}}>{resultadoCodigoBmp}</p>
              <button className="btn btn-full" onClick={()=>{setResultadoCodigoBmp('');setAbaCodigo('vincular')}}>VOLTAR</button>
            </>}
            {abaCodigo==='previa'&&vinculoPrevia&&<>
              <p style={{overflowWrap:'anywhere',fontSize:14,margin:0}}>{vinculoPrevia.chave} → {nomeImagemVisivel(vinculoPrevia.nome)}</p>
              <div style={{background:'white',borderRadius:8,padding:10,textAlign:'center',minHeight:180}}>
                <img src={'data:image/bmp;base64,'+vinculoPrevia.base64} alt="Prévia da imagem vinculada" style={{maxWidth:'100%',maxHeight:'40vh',objectFit:'contain'}}/>
              </div>
              <p role="status" style={{margin:0,color:'#163d91',overflowWrap:'anywhere'}}>{resultadoCodigoBmp}</p>
              <button className="btn btn-full" disabled={enviando} onClick={usarVinculoNaArea}>USAR NA ÁREA DE TRABALHO</button>
              <button className="btn btn-full ct-excluir" disabled={enviando} onClick={()=>{if(excluirVinculo(vinculoPrevia.chave))setAbaCodigo(voltarPreviaVinculo)}}>EXCLUIR VÍNCULO</button>
              <button className="btn btn-full" onClick={()=>{setVinculoPrevia(null);setResultadoCodigoBmp('');setAbaCodigo(voltarPreviaVinculo)}}>VOLTAR</button>
            </>}
            <footer className="ct-credit" style={{textAlign:'center'}}>Desenvolvido por Cássio Lucena • CEO Lucenaart</footer>
          </div>
        </section>}
        {painel==='imagens' && <section className="content-section">
          <input ref={bmpCatalogoRef} type="file" accept=".bmp,image/bmp,image/x-ms-bmp"
            disabled={enviando} onChange={selecionarBmpCatalogo} hidden/>
          {bmpPendente && <div className="modal-overlay"><div className="variable-modal" role="dialog" aria-label="Prévia da imagem">
            <h2>{nomeImagemVisivel(bmpPendente.nome)}</h2>
            <img ref={previaBmpPendente} src={`data:image/bmp;base64,${bmpPendente.base64}`}
              alt="Prévia da imagem selecionada" style={{maxWidth:'100%',maxHeight:'45vh',objectFit:'contain'}} />
            <button className="btn btn-full" disabled={enviando} onClick={usarBmpPendente}>USAR NA ÁREA DE TRABALHO</button>
            <button className="btn btn-full" onClick={()=>setBmpPendente(null)}>FECHAR</button>
            <footer className="ct-credit">Desenvolvido por Cássio Lucena • CEO Lucenaart</footer>
          </div></div>}
          <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:6,padding:'8px 0'}}>
            <button className="btn" disabled={enviando} onClick={()=>{setPreviaUniversal(null);setProjetoUniversal(null);setUniversalTab('image');setEfeito('')}}>EDITOR UNIVERSAL PRO</button>
          </div>
        </section>}

        {painel==='trabalhos' && (        <section className="jobs-section">
          <h2>TRABALHOS SALVOS</h2>
          <input aria-label="Nome do novo trabalho" type="text" value={nomeTrabalho}
            onChange={e => setNomeTrabalho(e.target.value)} placeholder="Nome do novo trabalho - Ex.: PRODUTO A" disabled={enviando} />
          <select aria-label="Trabalhos salvos" value={trabalhoSelecionado}
            onChange={e => setTrabalhoSelecionado(e.target.value)} disabled={enviando}>
            <option value="">Selecione um trabalho</option>
            {trabalhos.map(t => <option key={t.nome} value={t.nome}>{t.nome}</option>)}
          </select>
          <div className="job-buttons">
            <button className="btn" disabled={enviando} onClick={novoTrabalho}>NOVO</button>
            <button className="btn" disabled={enviando} onClick={salvarTrabalho}>SALVAR</button>
            <button className="btn" disabled={enviando} onClick={abrirTrabalho}>ABRIR</button>
            <button className="btn" disabled={enviando} onClick={excluirTrabalho}>EXCLUIR</button>
            <button className="btn" disabled={enviando} onClick={() => importarRef.current?.click()}>IMPORTAR</button>
            <button className="btn share-button" disabled={enviando} onClick={compartilharTrabalho}>EXPORTAR</button>
          </div>
          <button className="btn" style={{width:'100%',marginTop:6}} disabled={enviando} onClick={()=>{setTrabalhoSelecionado('');setRetorno(trabalhos.length ? `${trabalhos.length} trabalho(s) na biblioteca. Selecione um trabalho na lista acima.` : 'Nenhum trabalho salvo na biblioteca.');document.querySelector('select[aria-label="Trabalhos salvos"]')?.focus()}}>📁 BIBLIOTECA DE TRABALHOS SALVOS ({trabalhos.length})</button>
          <input ref={importarRef} type="file" accept=".json,.ct120.json,application/json,text/json,text/plain"
            onChange={importarTrabalho} style={{ display: 'none' }} />
        </section>)}
        {painel==='bluetooth' && (<>        <section className="connection-section">
          <h2>CONEXÃO BLUETOOTH</h2>
          <div className={`connection-status ${conectado ? 'online' : ''}`} role="status">
            <span aria-hidden="true">●</span> {status}
          </div>
          <h3 style={{fontSize:14,color:'#1035cf'}}>Lista de dispositivos</h3>
          <div style={{border:'1px solid #cbd5e1',borderRadius:6,maxHeight:180,overflowY:'auto',marginBottom:8}}>
            {!dispositivosCT.length && <div style={{padding:14,textAlign:'center',color:'#64748b',fontSize:12}}>{buscandoCT?'Procurando dispositivos...':'Clique em Procurar dispositivo para localizar o CT120'}</div>}
            {dispositivosCT.map(d=><button key={d.deviceId} disabled={buscandoCT||conectado||enviando} onClick={()=>setSelecionadoCT(d.deviceId)} style={{display:'block',width:'100%',textAlign:'left',padding:10,border:0,borderBottom:'1px solid #cbd5e1',background:selecionadoCT===d.deviceId?'#d9fafa':'#fff',color:'#172033'}}><strong>{d.name}</strong><div style={{fontSize:10,overflowWrap:'anywhere'}}>{d.deviceId}</div></button>)}
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:6}}>
            <button className="btn" onClick={procurarCT120} disabled={enviando||buscandoCT||conectado||releOcupado}>{buscandoCT?'PROCURANDO...':'PROCURAR DISPOSITIVO'}</button>
            <button className="btn" style={{background:'#16834a'}} onClick={()=>conectarCT120(dispositivosCT.find(d=>d.deviceId===selecionadoCT))} disabled={!selecionadoCT||buscandoCT||enviando||conectado}>CONECTAR</button>
            <button className="btn" style={{background:'#d92742'}} onClick={desconectarCT120} disabled={enviando||!conectado}>DESCONECTAR</button>
            <button className="btn" onClick={conectarQrCT120} disabled={enviando||buscandoCT||conectado||releOcupado}>CONECTAR POR QR CODE</button>
          </div>
        </section>        <section className="print-section">
          <h2>CONTROLE DE IMPRESSÃO</h2>
          <button
            className="btn btn-full print-button"
            onClick={imprimirPeloRele}
            disabled={releOcupado||buscandoCT}
            title="Iniciar impressão via Bluetooth"
          >
            {releOcupado ? 'CONECTANDO...' : '▶ INICIAR IMPRESSÃO'}
          </button>
          <div className={`relay-status ${releConectado ? 'online' : ''}`}>
            {releConectado ? '● IMPRESSÃO CONECTADA' : '● IMPRESSÃO DESCONECTADA'}
          </div>
        </section></>)}
        {painel==='mais' && (        <section className="log-section">
          <style>{`.app-shell .more-tools{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;grid-auto-flow:row!important;gap:6px!important;align-items:stretch!important;width:100%!important;min-width:0!important;max-width:100%!important;box-sizing:border-box}
          .app-shell .more-tools>button,.app-shell .more-tools>div{grid-column:auto!important;box-sizing:border-box;min-width:0!important;max-width:100%!important;width:100%!important;min-height:72px!important;margin:0!important;padding:6px 3px!important;border-radius:7px!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:5px!important;text-align:center!important;white-space:normal!important;font-size:11px!important;line-height:1.15!important;overflow-wrap:normal;color:white!important}
          .app-shell .more-tools svg{width:23px!important;height:23px!important;align-self:center;flex-shrink:0}
          .app-shell .more-tools>div>button{width:100%!important;min-width:0!important;max-width:100%!important;color:white!important;background:transparent!important;border:0!important;box-shadow:none!important;margin:0!important;padding:0!important;font-size:11px!important;line-height:1.15!important;white-space:normal!important;min-height:0!important;text-align:center!important}`}</style><h2 style={{fontSize:16,margin:'4px 0 10px',color:'#1035cf'}}>MAIS</h2>
          <div className="more-tools" style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:6,alignItems:'stretch'}}>
            <button className="btn" style={moreButton} onClick={()=>{setVinculoPrevia(null);setBuscaVinculos('');setResultadoCodigoBmp('');setAbaCodigo('salvos');setPainel('codigos')}}><Icon name="link"/>VÍNCULOS SALVOS</button>
            <div style={{display:'flex',flexDirection:'column',justifyContent:'center',background:'linear-gradient(#244ce8,#1035cf)',borderRadius:7,color:'white',minWidth:0,minHeight:72,padding:'6px 3px',boxSizing:'border-box'}}><Icon name="printer"/><TesteImpressao onBitmap={bitmapIndustrial} disabled={enviando}/></div>
            <button className="btn" style={moreButton} onClick={()=>setDetalhesEnvioAberto(true)}><Icon name="list"/>DETALHES DO ENVIO</button>
          </div>
        </section>)}
        {painel!=='mais' && <div className="result-box" role="status">{retorno}</div>}
      </main>
      <footer className="ct-credit">Desenvolvido por Cássio Lucena • CEO Lucenaart</footer>

      {detalhesEnvioAberto&&<div className="modal-overlay"><div className="variable-modal effect-modal" role="dialog" aria-modal="true" aria-label="Detalhes do envio" style={{maxHeight:'85dvh',overflowY:'auto'}}>
        <h2>DETALHES DO ENVIO</h2>
        <label style={{display:'flex',alignItems:'center',gap:8,padding:'8px 0',fontWeight:700,color:'#1035cf'}}>
          <input type="checkbox" checked={turboEnvio} disabled={enviando} onChange={e=>setTurboEnvio(e.target.checked)}/> TURBO — VELOCIDADE MÁXIMA
        </label>
        <small>Até 244 bytes por pacote, sem pausa fixa. Desmarque para usar o modo compatível (180 bytes / 200 ms). O ACK do CT120 é obrigatório nos dois modos.</small>
        <MedidorEnvio medicaoRef={medicaoEnvioRef}/>
        <div className="result-box" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{status} · {progresso}%<p>{retorno}</p></div>
        <button className="btn btn-full" onClick={()=>setDetalhesEnvioAberto(false)}>VOLTAR</button>
        <footer className="ct-credit">Desenvolvido por Cássio Lucena • CEO Lucenaart</footer>
      </div></div>}

      {edicaoTexto && !editorAberto && <div className="modal-overlay"><div className="variable-modal effect-modal" role="dialog" aria-modal="true" aria-label="Editar texto" style={{width:'min(94vw,520px)',maxHeight:'90dvh',overflowY:'auto'}}>
        <h2>{edicaoTexto.variavel?'EDITOR DE VARIÁVEIS':'EDITAR TEXTO'}</h2>
        <div style={{height:'clamp(120px,24dvh,230px)',background:'#eff2fa',border:'1px solid #b8c8da',overflow:'auto',display:'flex',alignItems:'center'}}><pre style={{margin:'auto',padding:8,whiteSpace:'pre',fontFamily:'Arial',fontSize:16*zoomTexto/100,color:'#111'}}>{edicaoTexto.valor}</pre></div>
        <label>{edicaoTexto.variavel?'Dados variáveis':'Texto original'}<textarea autoFocus rows={4} maxLength={2000} value={edicaoTexto.valor} onSelect={e=>{selecaoEdicao.current={a:e.currentTarget.selectionStart,b:e.currentTarget.selectionEnd}}} onChange={e=>{mudarTextoNormal(e.target.value);selecaoEdicao.current={a:e.target.selectionStart,b:e.target.selectionEnd}}} style={{width:'100%',boxSizing:'border-box',fontSize:16}}/></label>
        {edicaoTexto.variavel && <button className="btn btn-full" onClick={()=>{setEtapaVariavel({tipo:'menu'});setEditorAberto(true)}}>DADOS VARIÁVEIS</button>}
        <label>Zoom da prévia <span style={{float:'right'}}>{zoomTexto}%</span><input style={{width:'100%'}} type="range" min="50" max="300" step="10" value={zoomTexto} onChange={e=>setZoomTexto(Number(e.target.value))}/></label>
        <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:5}}>{['−','ZERAR','+'].map((v,i)=><button key={v} className="btn" onClick={()=>setZoomTexto(z=>i===1?100:Math.max(50,Math.min(300,z+(i===0?-10:10))))}>{v}</button>)}</div>
        <p style={{fontSize:11,color:'#31577e',margin:'12px 0'}}>{edicaoTexto.variavel?'Dados variáveis':'Texto normal'}: envio nativo, sem conversão para imagem.</p>
        <div style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:5}}>
          <button className="btn" disabled={!historicoTexto.past.length} onClick={()=>historicoNormal(false)}>↶ Desfazer</button><button className="btn" disabled={!historicoTexto.future.length} onClick={()=>historicoNormal(true)}>↷ Refazer</button>
          <button className="btn" onClick={()=>setZoomTexto(100)}>↻ Restaurar ajustes</button><button className="btn" onClick={()=>mudarTextoNormal('')}>× Limpar tudo</button>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'3fr 1fr',gap:5,marginTop:5}}><button className="btn" disabled={!edicaoTexto.valor.trim()} onClick={aplicarEdicaoTexto}>{edicaoTexto.variavel?'APLICAR VARIÁVEIS':'APLICAR TEXTO NORMAL'}</button><button className="btn" onClick={()=>setEdicaoTexto(null)}>VOLTAR</button></div>
        <footer className="ct-credit">Desenvolvido por Cássio Lucena • CEO Lucenaart</footer>
      </div></div>}
      {universalTab && <EditorUniversalPRO preview={previaUniversal} editableImage={projetoUniversal} onClose={()=>{editarId.current=null;setPreviaUniversal(null);setProjetoUniversal(null);setUniversalTab(null);setEfeito('')}} onBitmap={(c,n,p)=>{bitmapIndustrial(c,n,'area',p);setPreviaUniversal(null);setProjetoUniversal(null);setUniversalTab(null);setEfeito('')}}/>}
      {editorAberto && <DadosVariaveisPRO/>}
    </div>
  )
}

export default App

