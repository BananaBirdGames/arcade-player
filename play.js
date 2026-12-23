'use strict';
(async function(){
 const config={"args":[],"canvasResizePolicy":2,"emscriptenPoolSize":8,"ensureCrossOriginIsolationHeaders":true,"executable":"index","experimentalVK":false,"fileSizes":{"index.pck":57580552,"index.wasm":37685705},"focusCanvas":true,"gdextensionLibs":[],"godotPoolSize":4};
 const el=id=>document.getElementById(id);
 const bar=el('progress');
 function stop(title,hint,retry=false){
   el('title').textContent=title;
   el('hint').textContent=hint;
   bar.hidden=true;
   el('retry').hidden=!retry;
   el('retry').onclick=()=>location.reload();
 }
 const fragment=location.hash.slice(1);
 if(!/^[A-Za-z0-9_-]{43}$/.test(fragment)){
   stop('Private preview','Open the complete play link, including the part after the # sign.');
   addEventListener('hashchange',()=>location.reload(),{once:true});
   return;
 }
 if(!globalThis.crypto?.subtle || !globalThis.Engine || Engine.getMissingFeatures({threads:false}).length){
   stop('Browser support needed','Open the full link in a current version of Safari, Edge or Chrome with WebGL 2 enabled.',true);return;
 }
 try{
   const bytes=Uint8Array.from(atob(fragment.replaceAll('-','+').replaceAll('_','/')+'='),c=>c.charCodeAt(0));
   const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt']);
   bytes.fill(0);
   const length=config.fileSizes['index.pck']+28;
   const engine=new Engine(config);
   const load=async()=>{
     const response=await fetch('table.bin?v=fb2402cca5c52e3a',{credentials:'omit',referrerPolicy:'no-referrer'});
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
   el('hint').textContent='The first start can take a minute. Hold Launch and release in the green band.';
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
