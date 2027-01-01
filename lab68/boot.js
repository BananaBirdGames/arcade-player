'use strict'
const view=document.getElementById('canvas'), panel=document.querySelector('section'), statusText=document.querySelector('p'), retry=document.querySelector('button')
const say=text=>{statusText.textContent=text}
function resize(){
 const box=view.parentElement.getBoundingClientRect()
 const d=Math.min(window.devicePixelRatio||1,2,900/box.width,1750/box.height)
 const w=Math.round(box.width*d), h=Math.round(box.height*d)
 if(w&&h&&(view.width!==w||view.height!==h)){view.width=w;view.height=h}
}
new ResizeObserver(resize).observe(view.parentElement)
window.addEventListener('resize',resize)
resize()
view.oncontextmenu=e=>e.preventDefault()
retry.onclick=()=>location.reload()
const fail=(text,again=true)=>{panel.hidden=false;say(text);retry.hidden=!again}
window.labAudio=!!(window.AudioContext||window.webkitAudioContext)
window.labQA=window.labQA===true
window.labReplay=window.labReplay===true
if(window.labQA)window.labState=()=>window.labSnapshot?JSON.parse(window.labSnapshot):null
async function launch(){
 const token=location.hash.slice(1)
 if(!/^[A-Za-z0-9_-]{43}$/.test(token))return fail('Open the full private playtest link from your chat in Safari.',false)
 if(!window.isSecureContext||!window.crypto?.subtle)return fail('Please open this link in Safari.',false)
 if(!window.DecompressionStream||!window.WebAssembly||!window.Engine||!Engine.isWebGLAvailable(2))return fail('Open the link in an up-to-date Safari tab with WebGL enabled.')
 const raw=Uint8Array.from(atob(token.replace(/-/g,'+').replace(/_/g,'/')+'='),x=>x.charCodeAt(0))
 const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt'])
 const data=await fetch('tables.bin?v=5182561cacdef065',{credentials:'omit'})
 if(!data.ok)throw Error('Package missing')
 const bytes=new Uint8Array(await data.arrayBuffer())
 let pack
 try{
  pack=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12),additionalData:new TextEncoder().encode('circuit-lab-68')},key,bytes.subarray(12))
 }catch{return fail('This link did not unlock the tables. Reopen the complete playtest link.',false)}
 say('Loading A2 and D…')
 const game=new Engine({canvas:view,executable:'engine',canvasResizePolicy:0,focusCanvas:true,unloadAfterInit:true,persistentPaths:[],args:['--main-pack','engine.pck'],onExit:()=>fail('The test has closed. Reload to play again.')})
 const timeout=setTimeout(()=>fail('Loading is taking longer than usual. You can wait or retry.'),45000)
 view.addEventListener('webglcontextlost',()=>fail('The browser paused graphics. Reload to play again.'))
 await Promise.all([game.init('engine'),game.preloadFile(new Uint8Array(pack),'engine.pck')])
 pack=null
 say('Setting up the flippers…')
 await game.start()
 clearTimeout(timeout)
 resize()
 panel.hidden=true
 view.focus({preventScroll:true})
}
launch().catch(()=>fail('The table could not start. Check your connection and retry in Safari.'))
