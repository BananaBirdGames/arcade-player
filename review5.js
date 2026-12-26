'use strict';
(async function(){
 const status=document.querySelector('p');
 const fragment=location.hash.slice(1);
 if(!/^[A-Za-z0-9_-]{43}$/.test(fragment)){
   status.textContent='Open the complete private review link, including the part after the # sign.';
   addEventListener('hashchange',()=>location.reload(),{once:true});return;
 }
 try{
   const bytes=Uint8Array.from(atob(fragment.replaceAll('-','+').replaceAll('_','/')+'='),c=>c.charCodeAt(0));
   const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt']);
   bytes.fill(0);
   const response=await fetch('review5.bin?v=498d076cdb7a278b',{credentials:'omit',referrerPolicy:'no-referrer'});
   if(!response.ok)throw Error();
   const sealed=new Uint8Array(await response.arrayBuffer());
   const buffer=await crypto.subtle.decrypt({name:'AES-GCM',iv:sealed.subarray(0,12),additionalData:new TextEncoder().encode('table-design-review-v5')},key,sealed.subarray(12));
   // Load only this build's exact gallery under the wrapper's script hash CSP.
   // Direct layout avoids the device-pixel scaling issue in sandboxed frames.
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),
     n=>n.toString(16).padStart(2,'0')).join('');
   if(digest!=='d615cb8b5e40a737e3ef8c7566aab29e8153c87467c2f50949d43758b7825134')throw Error();
   const page=new DOMParser().parseFromString(new TextDecoder().decode(buffer),'text/html');
   const code=page.querySelector('script').textContent;
   document.querySelector('style').replaceWith(page.querySelector('style'));
   document.body.replaceChildren(page.querySelector('main'));
   const main=document.createElement('script');
   main.textContent=code;
   document.body.append(main);
 }catch{
   status.textContent='Unable to open this review. Check the full private link and your connection.';
 }
})();
