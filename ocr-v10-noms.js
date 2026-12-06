/* Délégué Foot OCR V10 : correctif de noms RBFA, sans modifier OCR V9.
   Charger APRES ocr-test.js. Aucun changement des numéros ou positions. */
(()=>{
'use strict';
const isLetter=c=>/^[A-Za-zÀ-ÿ]$/.test(c);
function cleanName(input){
 let s=String(input||'').trim();
 // Les icones de capitaine/gardien peuvent devenir des signes ou symboles OCR.
 s=s.replace(/[\[\]{}€£©®▣□⚽♜♟]/g,' ')
    .replace(/\b(?:GK|C\/GK)\b/gi,' ')
    .replace(/\s+(?:gl|fel|\[€\])\s*$/i,'')
    .replace(/\s*[.…]{2,}\s*$/,'')
    .replace(/\s+/g,' ').trim();
 // La RBFA affiche une initiale de prénom suivie d'un nom.
 // On sépare uniquement un premier caractère majuscule d'un second majuscule.
 // Exemples : KHannon -> K Hannon, MVandervelde -> M Vandervelde.
 if(s.length>=3 && /^[A-ZÀ-Ý][A-ZÀ-Ý][a-zà-ÿ]/.test(s))s=s[0]+' '+s.slice(1);
 return s;
}
function decorate(root){
 if(root.dataset.ocrV10Done)return;
 root.dataset.ocrV10Done='1';
 const heading=root.querySelector('h2');if(heading)heading.textContent='OCR V10 · Vérification RBFA';
 const groups=[...root.querySelectorAll('input')];
 // Les cinq champs d'information précèdent les 30 paires (numéro, nom).
 const roster=groups.slice(5);
 let cleaned=0;
 for(let i=1;i<roster.length;i+=2){
   const field=roster[i];if(field.type!=='text' && field.type!=='search')continue;
   const original=field.value,next=cleanName(original);
   if(next!==original){field.value=next;field.dispatchEvent(new Event('input',{bubbles:true}));cleaned++}
 }
 const message=document.createElement('p');
 message.style.cssText='padding:9px;border-radius:8px;background:#e4f1e8;color:#12513c';
 message.textContent=`OCR V10 : ${cleaned} nom(s) nettoyé(s). Les pictogrammes et noms tronqués doivent toujours être vérifiés sur la capture RBFA.`;
 if(heading)heading.insertAdjacentElement('afterend',message);
}
const observer=new MutationObserver(()=>{
 const root=document.getElementById('ocrRBFAReview');if(root)decorate(root);
});
observer.observe(document.documentElement,{childList:true,subtree:true});
const old=document.getElementById('ocrRBFAReview');if(old)decorate(old);
const btn=document.getElementById('ocrRun');if(btn)btn.textContent='📱 Importer une capture RBFA · OCR V10';
const status=document.getElementById('ocrStatus');if(status)status.textContent='OCR V10 : positions V9 conservées, nettoyage des initiales et pictogrammes.';
})();
