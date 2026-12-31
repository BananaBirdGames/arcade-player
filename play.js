'use strict';
(async function(){
 const el=id=>document.getElementById(id)
 const bar=el('progress')
 function stop(title,hint,retry=false){
   bar.hidden=true
   el('title').textContent=title
   el('hint').textContent=hint
   el('retry').hidden=!retry
   el('retry').onclick=()=>location.reload()
 }
 const mobileVersions=["8cd37cec7dfecd18","9e49700ad3d04d69","4e69e826527cdf22","c113d938a2525277","7c0dc98baa132f08"]
 const audience='arcade/mobile/f39170b81b80715e5d3fdb185dd1b241'
 const gate='https://pinball-invites-cc48.brainydrum2048.chatgpt.site'
 const invited=location.hash.startsWith('#g.')
 const fragment=location.hash.slice(invited?3:1)
 const expired=()=>stop('Invitation expired','Ask for a fresh playtest link. Invitations last up to 48 hours.')
 addEventListener('hashchange',()=>location.reload(),{once:true})
 if(location.hash.startsWith('#m.')||(!location.hash&&new URLSearchParams(location.search).has('expired')))return expired()
 if(!/^[A-Za-z0-9_-]{43}$/.test(fragment))return stop('Private preview','Open the complete play link, including the part after the # sign.')
 if(!globalThis.crypto?.subtle)return stop('Browser support needed','Open the full link in a current version of Safari, Edge or Chrome.',true)
 const utf8=s=>new TextEncoder().encode(s)
 const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 const bytes=decode(fragment.replaceAll('-','+').replaceAll('_','/')+'=')
 let key
 if(invited){
   el('title').textContent='Checking invitation'
   const started=performance.now()
   try{
     const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
     const build=mobileVersions[4]
     const r=await fetch(gate+'/claim',{method:'POST',body:JSON.stringify({id,build}),cache:'no-store',
       credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})
     if(r.status===410)return expired()
     if(!r.ok)throw Error('Unavailable')
     const {now,expires,box}=await r.json()
     const ttl=expires-now
     if(!Number.isSafeInteger(ttl)||ttl<=0||ttl>48*3600000)return expired()
     const closed=()=>location.replace(location.pathname+'?expired=1')
     const remaining=ttl-(performance.now()-started)
     if(remaining<=0)return expired()
     setTimeout(closed,remaining)
     // A suspended or back-cached browser can pause timers. Check again on return.
     const boundary=Date.now()+remaining
     function check(){if(Date.now()>=boundary||performance.now()-started>=ttl)closed()}
     addEventListener('pageshow',check)
     document.addEventListener('visibilitychange',check)
     addEventListener('focus',check)
     const envelope=decode(box)
     const wrap=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['unwrapKey'])
     key=await crypto.subtle.unwrapKey('raw',envelope.slice(12),wrap,
       {name:'AES-GCM',iv:envelope.slice(0,12),additionalData:utf8(build)},'AES-GCM',false,['decrypt'])
   }catch{return stop('Could not check invitation','Check your connection and try again.',true)}
 }else{
   key=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:utf8(audience)},
     await crypto.subtle.importKey('raw',bytes,'HKDF',false,['deriveKey']),{name:'AES-GCM',length:256},false,['decrypt'])
 }
 bytes.fill(0)
 window.phoneGuest=invited
 try{
   el('title').textContent='Loading the table'
   el('hint').textContent='Hold the yellow button, then release. Tap either side to flip.'
   const asset=async(id,type,signal)=>{
     const r=await fetch('mobile'+id+'.bin?v='+mobileVersions[id],{credentials:'omit',referrerPolicy:'no-referrer',signal})
     if(!r.ok)throw Error('Missing file')
     const data=new Uint8Array(await r.arrayBuffer())
     const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.subarray(0,12),additionalData:utf8('arcade-mobile-'+id)},key,data.subarray(12))
     return new Blob([plain],{type})
   }
   bar.value=14
   const program=await asset(4,'text/javascript')
   bar.value=70
   window.phoneAsset=asset
   window.phoneTheme=''
   try{
     window.phoneThemeFile=await asset(0,'audio/mpeg')
     window.phoneTheme=URL.createObjectURL(window.phoneThemeFile)
   }catch{/* A missing theme should not interrupt play. */}
   bar.value=98
   const tag=document.createElement('script')
   tag.src=URL.createObjectURL(program)
   tag.onload=()=>URL.revokeObjectURL(tag.src)
   tag.onerror=()=>stop('Could not open table','Please retry in Safari or Chrome.',true)
   document.head.appendChild(tag)
 }catch(err){
   if(err.name==='OperationError')stop('Unable to unlock','Reopen the full private link. If the game was just updated, retry in a minute.',true)
   else stop('Unable to start','Check your connection and reopen the full link.',true)
 }
})()
