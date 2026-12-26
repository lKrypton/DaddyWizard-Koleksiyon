'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const db=window.atolye, all=db.items, modal=$('#modal'), allPics=all.filter(i=>i.image), byId=id=>all.find(x=>x.id===id);
const label={done:'Ön izleme hazır',refine:'Revizyon',plan:'Planda'},typeName=s=>s[0]==='A'?'Asa':'Süpürge';
const asStr=s=>s.toLocaleLowerCase('tr-TR').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const imageUrl=(x,n=0)=>'images/'+x.id+'/'+String(n).padStart(2,'0')+'.webp';
const badge=x=>'<span class="tag '+x.status+'">'+label[x.status]+'</span>';
const featured=['A088','S100','A067','S089','A080','S069','A060','A034'].map(byId).filter(x=>x.image);
let ft=0,kind='',limit=20,results=[],previousFocus=null,lastHash='',picked=[];
$('#date').textContent='Son güncelleme · '+db.date;
$('#counts').innerHTML=[[allPics.length,'3B model'],[all.filter(x=>x.status==='plan').length,'Planda'],[new Set(all.map(x=>x.family)).size,'Aile']].map(([v,n])=>'<div><b>'+v+'</b><small>'+n+'</small></div>').join('');
function viewer(el,x,big=false){
 const count=db.frames;
 el.innerHTML='<div class="stage" tabindex="0" role="group" aria-label="'+x.name+' görünümü. Sol ve sağ okla çevir."><img draggable="false" alt="'+x.name+' · '+x.family+'"></div><div class="spinbar"><button aria-label="Bir önceki açı" data-d="-1">↶</button><input type="range" min="0" max="'+(count-1)+'" value="0" aria-label="Dönüş açısı"><button aria-label="Sonraki açı" data-d="1">↷</button><output>0°</output>'+(big?'<button aria-label="Uzaklaştır" data-z="-1">−</button><button aria-label="Yakınlaştır" data-z="1">+</button>':'')+'<span class="hint">Sürükleyerek çevir · '+count+' açı'+(big?' · Yakınlaştırınca sürükleyerek gez':'')+'</span></div>';
 const stage=el.querySelector('.stage'),img=stage.querySelector('img'),slider=el.querySelector('input'),deg=el.querySelector('output');
 let current=0,pointer=null,zoom=1,dx=0,dy=0,frames=new Map();
 function frame(n){
   n=(n+count)%count;
   if(!frames.has(n)){let f=new Image();frames.set(n,f);f.onload=()=>{if(n===current)img.src=f.src};f.src=imageUrl(x,n)}
   return frames.get(n)
 }
 function render(v,warm=false){
   current=((Math.round(v)%count)+count)%count;slider.value=current;deg.textContent=Math.round(current*360/count)+'°';
   let f=frame(current);if(f.complete&&f.naturalWidth)img.src=f.src;
   if(warm)for(let off of [-2,-1,1,2])frame(current+off)
 }
 function move(){
   const w=stage.clientWidth*(zoom-1)*.5,h=stage.clientHeight*(zoom-1)*.5;
   dx=Math.max(-w,Math.min(w,dx));dy=Math.max(-h,Math.min(h,dy));
   img.style.transform='translate('+dx+'px,'+dy+'px) scale('+zoom+')';
 }
 render(0);
 slider.oninput=()=>render(+slider.value,true);
 el.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>render(current+(+b.dataset.d),true));
 el.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>{zoom=Math.min(3,Math.max(1,zoom+Number(b.dataset.z)*.5));move()});
 stage.onpointerdown=e=>{if(pointer||e.button!==0)return;stage.setPointerCapture(e.pointerId);pointer={id:e.pointerId,x:e.clientX,y:e.clientY,a:current,u:dx,v:dy};render(current,true)};
 stage.onpointermove=e=>{if(pointer?.id!==e.pointerId)return;let change=e.clientX-pointer.x;if(zoom>1){dx=pointer.u+change;dy=pointer.v+e.clientY-pointer.y;move()}else render(pointer.a+change*count/stage.clientWidth,true)};
 stage.onlostpointercapture=stage.onpointerup=stage.onpointercancel=()=>pointer=null;
 stage.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();render(current+(e.key==='ArrowLeft'?-1:1),true)}};
}
function spotlight(i){
 ft=(i+featured.length)%featured.length;const x=featured[ft];
 $('#featureNo').textContent=x.id+'　/　'+x.family;
 $('#openFeature').innerHTML=x.name+' <span class="hero3">3B incele ↗</span>';$('#openFeature').onclick=()=>showPiece(x,featured);
 viewer($('#display'),x)
}
$('#prev').onclick=()=>spotlight(ft-1);$('#next').onclick=()=>spotlight(ft+1);
spotlight(0);
function families(){
 const old=$('#family').value;
 $('#family').replaceChildren(new Option('Tüm aileler',''));
 for(const a of [...new Set(all.filter(x=>x.id.startsWith(kind)).map(x=>x.family))].sort((a,b)=>a.localeCompare(b,'tr')))$('#family').add(new Option(a,a));
 if([...$('#family').options].some(o=>o.value===old))$('#family').value=old
}
families();
for(let i=1;i<=10;i++){
 $('#round').add(new Option(i+'. tur',String(i)));
 const n=all.filter(x=>x.round===i&&x.image).length;
 const b=document.createElement('button');b.innerHTML='<b>'+i+'. tur</b><span><i style="width:'+n*5+'%"></i></span><small>'+n+' / 20</small>';
 b.onclick=()=>{clearFilters();$('#round').value=String(i);filter();$('#koleksiyon').scrollIntoView()};$('#rounds').append(b)
}
function clearFilters(){kind='';$('#search').value='';$('#family').value='';$('#round').value='';$('#status').value='';families()}
function reset(){clearFilters();filter()}
function card(x){
 const b=document.createElement('button');b.className='card';b.dataset.id=x.id;
 b.innerHTML='<div class="picture '+(x.image?'':'drawing')+'">'+(x.image?'<span class="threed"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.3" aria-hidden="true"><path d="M10 1 18 5.4v9L10 19l-8-4.6v-9ZM2 5.4 10 10l8-4.6M10 10v9"/></svg>3B</span><img alt="" loading="lazy" src="'+imageUrl(x)+'">':'<span class="symbol">'+String(x.order).padStart(3,'0')+'</span><span class="draft">'+x.round+'. tur</span>')+'<span class="code">'+x.id+'</span></div><div class="copy"><div class="capline">'+typeName(x.id)+badge(x)+'</div><h3>'+x.name+'</h3><small>'+x.family+' · '+x.cm+' cm</small></div>';
 b.onclick=()=>showPiece(x,results);return b
}
function draw(){
 $('#list').replaceChildren(...results.slice(0,limit).map(card));
 if(!results.length){$('#list').innerHTML='<div class="empty">Bu filtrelerle eşleşme bulunamadı.<button>Filtreleri temizle</button></div>';$('.empty button').onclick=reset}
 $('#result').textContent=results.length+' tasarım';
 $('#more').replaceChildren();
 if(results.length>limit){const b=document.createElement('button');b.textContent=Math.min(20,results.length-limit)+' tasarım daha göster ↓';b.onclick=()=>{limit+=20;draw()};$('#more').append(b)}
}
function filter(){
 const term=asStr($('#search').value.trim()).split(/\s+/),f=$('#family').value,s=$('#status').value,r=$('#round').value;limit=20;
 $$('[data-type]').forEach(b=>b.setAttribute('aria-pressed',kind===b.dataset.type));
 results=all.filter(x=>x.id.startsWith(kind)&&(!f||x.family===f)&&(!r||x.round==r)&&(!s||(s==='visual'?x.image:x.status===s))&&term.every(t=>asStr([x.id,x.name,x.material,x.family,x.form,x.signature].join(' ')).includes(t)));
 if(!kind&&!f&&!s&&!r&&!term[0])results.sort((a,b)=>(a.round===1&&a.order>=13?0:1)-(b.round===1&&b.order>=13?0:1)||a.order-b.order);
 $('#chips').innerHTML=results.length===200?'':'<button class="reset">Filtreleri temizle</button>';if($('.reset'))$('.reset').onclick=reset;
 draw()
}
$$('[data-type]').forEach(b=>b.onclick=()=>{kind=b.dataset.type;families();filter()});
for(let i of ['#status','#family','#round'])$(i).onchange=filter;$('#search').oninput=filter;filter();
let pendingView;
function stopView(){pendingView?.abort();pendingView=null}
function detailView(el,x){
 const mb=(x.bytes/1e6).toLocaleString('tr-TR',{maximumFractionDigits:2});
 el.innerHTML='<div class="modes"><button id="real" aria-pressed="true">3B model</button><button id="flat" aria-pressed="false">24 açı</button><small>'+mb+' MB</small></div><div class="modelarea"></div>';
 const panel=el.querySelector('.modelarea'),real=el.querySelector('#real'),flat=el.querySelector('#flat');
 function select(active){
  stopView();real.setAttribute('aria-pressed',String(active));flat.setAttribute('aria-pressed',String(!active));
  panel.removeAttribute('data-loaded')
 }
 function pictures(problem){
  select(false);viewer(panel,x,true);
  if(problem){const p=document.createElement('p');p.className='fallback';p.textContent='3B görünüm açılamadı. Modeli 24 açıdan inceleyebilir veya 3B modeli yeniden deneyebilirsin.';panel.append(p)}
 }
 async function interactive(){
  select(true)
  const signal=(pendingView=new AbortController()).signal
  panel.innerHTML='<div class="space stage"><img alt="'+x.name+'" src="'+imageUrl(x)+'"><span class="loading" role="status">3B model yükleniyor…</span></div><div class="spinbar livebar"><button aria-label="Sola çevir" data-do="ArrowLeft">↶</button><button aria-label="Sağa çevir" data-do="ArrowRight">↷</button><button data-do="0" class="home">Sıfırla</button><button aria-label="Uzaklaştır" data-do="-">−</button><output>100%</output><button aria-label="Yakınlaştır" data-do="+">+</button><span class="hint">Sürükleyerek döndür · Tekerlekle veya iki parmakla yakınlaştır · Sağ tuşla veya iki parmakla kaydır</span></div>';
  function fallback(){if(!signal.aborted)pictures(true)}
  try {const lib=await import('./model.js');if(!signal.aborted)await lib.inspect(panel,x.id,signal,fallback)}catch(e){fallback()}
 }
 flat.onclick=()=>pictures(false);real.onclick=interactive;
 interactive();
}
function showPiece(x,items){
 stopView();
 if(!modal.open){previousFocus=document.activeElement;lastHash=location.hash.match(/^#[AS]\d{3}$/)?'':location.hash}
 picked=items;
 const specs=[['Malzeme',x.material],['Biçim',x.form],['İşçilik',x.signature]];
 $('#detail').innerHTML='<div class="viewer"></div><div class="info"><div class="labels"><span class="cap">'+x.id+'　/　'+typeName(x.id)+'　/　'+x.cm+' cm</span>'+badge(x)+'</div><h2 id="name">'+x.name+'</h2><p>'+x.family+'　 · 　'+x.round+'. tur　 · 　'+x.tier+'</p><div class="specs">'+specs.map(([title,val])=>'<div><small>'+title+'</small>'+val+'</div>').join('')+'</div><p>'+(x.image?'3B ön izlemede dokular web için sıkıştırıldı. Renk ve yüzeyler oyun ışığında farklı görünebilir.':x.status==='refine'?'Bu parçanın yeni sürümü hazırlanıyor.':'Bu tasarım henüz üretilmedi. Son biçim ve malzeme değişebilir.')+'</p></div><div class="dialogbar"><button id="back">← Önceki</button><button id="forth">Sonraki →</button><button class="share">Bağlantıyı kopyala</button></div>';
 if(x.image)detailView($('#detail .viewer'),x);else $('#detail .viewer').innerHTML='<div class="drawing"><span class="symbol">'+x.round+'. tur</span></div>';
 if(!modal.open)modal.showModal();modal.scrollTop=0;$('#close').focus({preventScroll:true});
 const i=picked.indexOf(x);
 $('#back').onclick=()=>showPiece(picked[(i+picked.length-1)%picked.length],picked);
 $('#forth').onclick=()=>showPiece(picked[(i+1)%picked.length],picked);
 if(picked.length<=1)$('#back').hidden=$('#forth').hidden=true;
 history.replaceState(null,'','#'+x.id);
 $('.share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('.share').textContent='Kopyalandı ✓'}catch{prompt('Model bağlantısı',location.href)}};
}
$('#close').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}});
modal.onclose=()=>{stopView();history.replaceState(null,'',location.pathname+location.search+lastHash);previousFocus?.focus({preventScroll:true});$('#detail').replaceChildren()};
function route(){const x=byId(location.hash.slice(1));if(x)showPiece(x,all)}
addEventListener('hashchange',route);route();
