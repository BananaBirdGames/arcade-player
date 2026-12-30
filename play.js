'use strict';
(async function(){
 const config={"args":[],"canvasResizePolicy":2,"emscriptenPoolSize":8,"ensureCrossOriginIsolationHeaders":true,"executable":"index","experimentalVK":false,"fileSizes":{"index.pck":92788228,"index.wasm":37685705},"focusCanvas":true,"gdextensionLibs":[],"godotPoolSize":4};
 const el=id=>document.getElementById(id);
 const bar=el('progress');
 function stop(title,hint,retry=false){
   el('title').textContent=title;
   el('hint').textContent=hint;
   bar.hidden=true;
   el('retry').hidden=!retry;
   el('retry').onclick=()=>location.reload();
 }
 // The mobile invitation carries only the phone key. It always selects
 // the phone client, even if opened in a desktop browser.
 const invited=location.hash.startsWith('#m.')
 const fragment=location.hash.slice(invited?3:1);
 if(!/^[A-Za-z0-9_-]{43}$/.test(fragment)){
   stop('Private preview','Open the complete play link, including the part after the # sign.');
   addEventListener('hashchange',()=>location.reload(),{once:true});
   return;
 }
 const mobileVersions=["3cfc76bf0c8fd684","e69d9daef603c129","be06279ead1acfb1","ffa53e218610ae72","425b95d64d10ba88"]
 const query=new URLSearchParams(location.search)
 const mobile=invited||query.get('phone')==='1'||(query.get('phone')!=='0'&&(/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)))
 if(!globalThis.crypto?.subtle || (!mobile&&(!globalThis.Engine || Engine.getMissingFeatures({threads:false}).length))){
   stop('Browser support needed','Open the full link in a current version of Safari, Edge or Chrome with WebGL 2 enabled.',true);return;
 }
 try{
   const bytes=Uint8Array.from(atob(fragment.replaceAll('-','+').replaceAll('_','/')+'='),c=>c.charCodeAt(0));
   const key=mobile&&!invited
     ?await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),
       info:new TextEncoder().encode('arcade/mobile/friends/1')},
       await crypto.subtle.importKey('raw',bytes,'HKDF',false,['deriveKey']),
       {name:'AES-GCM',length:256},false,['decrypt'])
     :await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt']);
   bytes.fill(0);
   if(mobile){
     el('title').textContent='Loading the phone table'
     el('hint').textContent='Hold the yellow button, then release. Touch either side to flip.'
     const asset=async(id,type,signal)=>{
       const r=await fetch('mobile'+id+'.bin?v='+mobileVersions[id],{credentials:'omit',referrerPolicy:'no-referrer',signal})
       if(!r.ok)throw Error('Missing file')
       const data=new Uint8Array(await r.arrayBuffer())
       const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.subarray(0,12),additionalData:new TextEncoder().encode('arcade-mobile-'+id)},key,data.subarray(12))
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
     }catch{/* Keep the table playable offline after the initial fetch. */}
     bar.value=98
     const tag=document.createElement('script')
     tag.src=URL.createObjectURL(program)
     tag.onload=()=>URL.revokeObjectURL(tag.src)
     tag.onerror=()=>stop('Could not open table','Please retry in Safari.',true)
     document.head.appendChild(tag)
     return
   }
   const length=config.fileSizes['index.pck']+28;
   const engine=new Engine(config);
   const load=async()=>{
     const response=await fetch('table.bin?v=da533a1f39cf7ebc',{credentials:'omit',referrerPolicy:'no-referrer'});
     if(!response.ok)throw Error('Download failed');
     let sealed;
     if(response.body?.getReader){
       const reader=response.body.getReader();let used=0;
       sealed=new Uint8Array(length);
       for(;;){
         const {done,value}=await reader.read();if(done)break;
         sealed.set(value,used);used+=value.length;
         bar.value=used/length*86;
       }
       if(used!==length)throw Error('Incomplete download');
     }else sealed=new Uint8Array(await response.arrayBuffer());
     el('title').textContent='Unlocking the table';
     const decoded=await crypto.subtle.decrypt({name:'AES-GCM',iv:sealed.subarray(0,12)},key,sealed.subarray(12));
     sealed=null;
     return engine.preloadFile(new Uint8Array(decoded),'index.pck');
   };
   await Promise.all([engine.init('index'),load()]);
   el('title').textContent='Starting the game';
   el('hint').textContent='The first start can take a minute. Hold to pull back the plunger, then release.';
   bar.value=96;
   await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
   await engine.start({args:['--main-pack','index.pck']});
   el('status').remove();
   el('canvas').focus();
 }catch(err){
   if(err.name==='OperationError')stop('Unable to unlock','Reopen the full private link. If the game was just updated, retry in a minute.',true);
   else stop('Unable to start','Check your connection and open this link directly in Safari, Edge or Chrome.',true);
 }
})();
