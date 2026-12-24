const header=document.querySelector('header'), menu=document.querySelector('#toggle');
function toggle(open){header.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open))}
menu.onclick=()=>toggle(!header.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target)) toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape') toggle(false)});
const links=Array.from(document.querySelectorAll('.gallery a'));
const dialog=document.querySelector('dialog'),image=dialog.querySelector('img');
const [exit,prev,next]=dialog.querySelectorAll('button');
let active=0;
function show(i){
 active=(i+links.length)%links.length;
 dialog.classList.remove('zoom');
 image.src=links[active].href;
 image.alt=links[active].firstElementChild.alt;
 dialog.querySelector('span').textContent=image.alt+'　'+(active+1)+' / '+links.length;
}
links.forEach((a,i)=>a.onclick=e=>{
 if(!dialog.showModal||e.ctrlKey||e.metaKey||e.shiftKey)return;
 e.preventDefault();show(i);dialog.showModal();
});
exit.onclick=()=>dialog.close();
image.onclick=()=>dialog.classList.toggle('zoom');
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
dialog.onclose=()=>dialog.classList.remove('zoom');
prev.onclick=()=>show(active-1);
next.onclick=()=>show(active+1);
dialog.onkeydown=e=>{
 if(e.key==='ArrowLeft')prev.click();
 if(e.key==='ArrowRight')next.click();
};
