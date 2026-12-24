(() => {
 const items = [...document.querySelectorAll('.award')];
 const dialog = document.querySelector('#viewer');
 const area = dialog.querySelector('.viewport');
 const image = area.querySelector('img');
 const zoom = dialog.querySelector('[data-action="zoom"]');
 let current = 0;
 function magnify(on) {
   area.classList.toggle('zoomed',on);
   zoom.setAttribute('aria-pressed',String(on));
   zoom.textContent = on ? '适应窗口' : '放大';
   area.scrollTo((area.scrollWidth-area.clientWidth)/2,(area.scrollHeight-area.clientHeight)/2);
 }
 function show(i) {
   current = (i+items.length)%items.length;
   const item = items[current];
   const name = item.dataset.caption;
   magnify(false);
   image.alt = name;
   image.hidden = true;
   image.onload=()=>{image.hidden=false};
   image.onerror=()=>{image.hidden=false};
   image.src = item.href;
   dialog.querySelector('b').textContent = name;
   dialog.querySelector('output').textContent = String(current+1).padStart(2,'0')+' / '+items.length;
 }
 items.forEach((item,i)=>item.addEventListener('click',e=>{
   if(!dialog.showModal || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
   e.preventDefault();
   show(i);
   dialog.showModal();
 }));
 dialog.addEventListener('click',e=>{
   const action = e.target.closest('button')?.dataset.action;
   if(action==='close' || e.target===dialog)dialog.close();
   if(action==='prev')show(current-1);
   if(action==='next')show(current+1);
   if(action==='zoom'||e.target===image)magnify(!area.classList.contains('zoomed'));
 });
 dialog.addEventListener('keydown',e=>{
   if(e.altKey||e.metaKey||e.ctrlKey||area.classList.contains('zoomed'))return;
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     e.preventDefault();show(current+(e.key==='ArrowRight'?1:-1));
   }
 });
 let start=null;
 area.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
 area.addEventListener('touchend',e=>{
   if(!start||area.classList.contains('zoomed'))return;
   const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
   if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6)show(current+(dx<0?1:-1));
   start=null;
 },{passive:true});
})();