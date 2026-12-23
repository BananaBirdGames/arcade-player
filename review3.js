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
   const response=await fetch('review3.bin?v=0dff9dfbbdb1fed6',{credentials:'omit',referrerPolicy:'no-referrer'});
   if(!response.ok)throw Error();
   const sealed=new Uint8Array(await response.arrayBuffer());
   const buffer=await crypto.subtle.decrypt({name:'AES-GCM',iv:sealed.subarray(0,12),additionalData:new TextEncoder().encode('table-design-review-v3')},key,sealed.subarray(12));
   const frame=document.createElement('iframe');
   frame.title='Design review';
   frame.setAttribute('sandbox','allow-scripts');
   frame.srcdoc=new TextDecoder().decode(buffer);
   status.replaceWith(frame);
 }catch{
   status.textContent='Unable to open this review. Check the full private link and your connection.';
 }
})();
