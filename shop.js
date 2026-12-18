'use strict';
const $=q=>document.querySelector(q);
const icons={
  chart:'<path d="M3 3v18h18M8 16v-5m5 5V5m5 11V8"/>',
  search:'<circle cx="10.7" cy="10.7" r="7.5"/><path d="m16.6 16.6 4.6 4.6"/>',
  heart:'<path d="M12 21 3.4 12.1C-2 6.1 6.3-.7 12 5.6c5.7-6.3 14 .5 8.6 6.5Z"/>',
  bag:'<path d="M4 7h16l1 14H3L4 7zm4 2V6a4 4 0 0 1 8 0v3"/>',
  plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',down:'<path d="m6 9 6 6 6-6"/>',
  filter:'<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.4"/><circle cx="15" cy="17" r="2.4"/>',
  check:'<path d="m4 12 5 5L20 6"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>'
};
const icon=name=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const safe=str=>String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let toastTimer;
function notice(msg){
  clearTimeout(toastTimer);
  $('#toast').hidden=false;
  $('#toast').textContent=msg;
  toastTimer=setTimeout(()=>$('#toast').hidden=true,2500);
}
const storageKey='pace-shopping-v1';
let state={saved:[],carts:[]};
try{
  const data=JSON.parse(localStorage.getItem(storageKey));
  if(data && Array.isArray(data.saved) && Array.isArray(data.carts)){
    state.saved=data.saved.filter(i=>Number.isInteger(i)&&products[i]);
    const day=d=>/^\d{4}-\d{2}-\d{2}$/.test(d);
    state.carts=data.carts.filter(c=>c.source==='Demo' && /^P-[A-Z0-9]+$/.test(c.id) && day(c.started) && (!c.closed||day(c.closed)) &&
      c.items.length && c.items.every(x=>Number.isInteger(x.id)&&products[x.id]&&sizes.includes(x.size)&&Number.isInteger(x.qty)&&x.qty>=1&&x.qty<=10));
  }
}catch{notice('Storage unavailable. Changes may last only for this visit.')}
const sample=sampleCarts(inIndia());
const cart=()=>state.carts.find(c=>!c.closed&&!c.abandoned);
const bag=()=>cart()?.items||[];
const best=analyze(sample,inIndia(),30).top.slice(0,4).map(p=>p.id);
function save(){
  try{localStorage.setItem(storageKey,JSON.stringify(state));}
  catch{notice('Changes could not be saved on this device.')}
  badges();
  if(!$('#dashboard').hidden)renderDashboard();
}
function badges(){
  for(const [key,n] of [['bag',sum(bag(),x=>x.qty)],['saved',state.saved.length]]){
    const badge=$('#'+key+'Count');
    badge.textContent=n;
    badge.hidden=!n;
  }
}
const panel=$('#panel');
const search=$('#search');
let page='home', category='All', maxPrice=5500, minPrice=0, size=null, chosen=null;
function reset(){
  category='All';minPrice=0;maxPrice=5500;
  search.value='';$('#sort').value='featured';
}
function navigate(target,clear=true){
  if(panel.open)panel.close();
  if(clear)reset();
  if(!['home','shop','new','best','saved','analytics'].includes(target))target='home';
  page=target;
  if(location.hash!=='#'+target && !(target==='home'&&!location.hash))history.pushState(null,'','#'+target);
  $('#store').hidden=page==='analytics';
  $('#dashboard').hidden=page!=='analytics';
  $('header').classList.remove('searching');
  document.querySelectorAll('nav a').forEach(link=>{
    if(link.dataset.nav===(page==='home'?'shop':page))link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  if(page==='analytics')renderDashboard();else renderGrid();
  window.scrollTo({top:0,behavior:'instant'});
}
function heart(p){
  const saved=state.saved.includes(p.id);
  return `<button class="icon heart ${saved?'liked':''}" data-act="heart" data-id="${p.id}" aria-pressed="${saved}" aria-label="${saved?'Remove':'Save'} ${p.name} ${saved?'from':'to'} wishlist">${icon('heart')}</button>`;
}
function renderGrid(){
  const query=search.value.trim().toLowerCase();
  $('#hero').hidden=page!=='home'||!!query;
  const label=({new:'New arrivals',best:'Best sellers',saved:'Wishlist'})[page]||'Shop sneakers';
  $('#shopTitle').textContent=query?'Search results':label;
  $('#categories').innerHTML=['All',...categories].map(c=>`<button class="chip" data-act="category" data-cat="${c}" aria-pressed="${category===c}">${c}</button>`).join('');
  const sorter=$('#sort').value;
  $('.sortLabel span').textContent=({featured:'Sort by',low:'Price ↑',high:'Price ↓',name:'A to Z'})[sorter];
  const priceFilter=minPrice>0||maxPrice<5500;
  let list=page==='best'?best.map(id=>products[id]):products;
  list=list.filter(p=>(page!=='new'||p.isNew)&&(page!=='saved'||state.saved.includes(p.id))&&
    (category==='All'||p.category===category)&&p.price>=minPrice&&p.price<=maxPrice&&
    query.split(/\s+/).every(t=>(p.name+' '+p.category+' '+p.color+' sneakers').toLowerCase().includes(t)));
  if(sorter==='low')list.sort((a,b)=>a.price-b.price);
  if(sorter==='high')list.sort((a,b)=>b.price-a.price);
  if(sorter==='name')list.sort((a,b)=>a.name.localeCompare(b.name));
  $('#active').hidden=!(priceFilter||query||page==='best');
  $('#active').innerHTML=`${query?`<span>${list.length} result${list.length===1?"":"s"} for “${safe(search.value.trim())}”</span>`:''}
    ${priceFilter?`<span>${money(minPrice)} – ${money(maxPrice)}</span>`:''}
    ${query||priceFilter?'<button class="text" data-act="reset">Clear filters</button>':''}
    ${page==='best'?'<span>Ranked by sample revenue over the last 30 days.</span>':''}`;
  $('#filterBtn').classList.toggle('applied',priceFilter);
  $('#announcement').textContent=list.length+(list.length===1?" sneaker shown":" sneakers shown");
  $('#grid').innerHTML=list.map(p=>`<article class="product">
    <button class="productOpen" data-act="detail" data-id="${p.id}">
      <div class="photo"><img src="${p.image}" alt="${p.color} ${p.category.toLowerCase()} shoe">
      ${p.isNew?'<span class="tag">New</span>':best.includes(p.id)?'<span class="tag">Best seller</span>':''}</div>
      <div class="info"><h3>${p.name}</h3><strong>${money(p.price)}</strong><span>${p.category} · ${p.color}</span></div>
    </button>${heart(p)}
  </article>`).join('')||`<div class="empty"><h3>${page==='saved'&&!state.saved.length?'Your wishlist is empty':'No matching sneakers'}</h3>
    <p>${page==='saved'&&!state.saved.length?'Use the heart on a sneaker to save it here.':'Try another colour or clear the filters.'}</p>
    <button class="solid" data-act="browse">Show all sneakers</button></div>`;
}
function modal(title,body,style='drawer'){
  panel.className=style;
  panel.innerHTML=`<div class="modalHeader"><h2 id="dialogTitle">${title}</h2><button class="icon" data-act="close" aria-label="Close">${icon('close')}</button></div>${body}`;
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
}
panel.addEventListener('click',e=>{
  if(e.target!==panel)return;
  const r=panel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
});
function detail(id){
  chosen=products[id];size=null;
  const p=chosen;
  modal(p.name,`<div class="detail">
    <div class="detailPhoto"><img src="${p.image}" alt="${p.color} ${p.name}">${heart(p)}</div>
    <div class="detailInfo"><span class="muted">${p.category} · ${p.color}</span><h3>${money(p.price)}</h3><p>${p.description}</p>
    <b>Select size (UK / India)</b><div class="sizes">${sizes.map(s=>`<button data-act="size" data-size="${s}" aria-pressed="false">${s}</button>`).join('')}</div>
    <button class="solid wide" data-act="add" disabled>${icon('bag')} Add to bag</button>
    <p id="sizeNote" class="muted small" role="status">Choose a size to add this pair.</p></div></div>`,'pop');
}
function add(){
  if(!chosen||!size)return;
  if(!cart())state.carts.push({id:'P-'+Date.now().toString(36).toUpperCase(),started:inIndia(),closed:null,items:[],source:'Demo'});
  const current=bag().find(x=>x.id===chosen.id&&x.size===size);
  if(current?.qty>=10){$('#sizeNote').textContent='You already have 10 pairs in this size.';return;}
  if(current)current.qty++;else bag().push({id:chosen.id,size,qty:1});
  save();showBag();
}
function itemRow(x,i,editable){
  const p=products[x.id];
  return `<div class="line"><img src="${p.image}" alt=""><div><strong>${p.name}</strong>
    <span>UK ${x.size} · ${p.color}${editable?'':' × '+x.qty}</span>
    ${editable?`<div class="quantity">
    <button aria-label="Decrease ${p.name} quantity" data-act="dec" data-index="${i}" ${x.qty===1?'disabled':''}>${icon('minus')}</button>
    <b>${x.qty}</b><button aria-label="Increase ${p.name} quantity" data-act="inc" data-index="${i}" ${x.qty===10?'disabled':''}>${icon('plus')}</button></div>`:''}
    </div><div class="right"><strong>${money(x.qty*p.price)}</strong>${editable?`<button data-act="remove" class="text" data-index="${i}">Remove</button>`:''}</div></div>`;
}
const total=()=>`<div class="total"><b>Total</b><strong>${money(amount(bag()))}</strong></div>`;
function showBag(){
  modal('Shopping bag',bag().length?`<div class="lines">${bag().map((x,i)=>itemRow(x,i,true)).join('')}</div>
    <div class="drawerFoot">${total()}<button class="solid wide" data-act="checkout">Demo checkout</button>
    <button class="text wide" data-act="close">Continue shopping</button></div>`:
    `<div class="empty">${icon('bag')}<h3>Your bag is empty</h3><p>Choose a sneaker and size to get started.</p><button class="solid" data-act="browse">Shop sneakers</button></div>`);
}
function review(){
  if(!bag().length)return showBag();
  modal('Demo checkout',`<p class="demoNote">This is a practice order. There is no payment or delivery. Your order updates the analytics in this browser.</p>
  <div class="lines">${bag().map((x,i)=>itemRow(x,i,false)).join('')}</div>
  <div class="drawerFoot">${total()}<button class="solid wide" data-act="place">Place demo order</button>
  <button class="text wide" data-act="bag">Edit bag</button></div>`);
}
function complete(){
  if(!bag().length)return;
  const order=cart();
  order.closed=inIndia();
  save();
  modal('Demo order placed',`<div class="empty"><div class="success">${icon('check')}</div><h3>${money(amount(order.items))} in demo sales</h3>
  <p>Order ${order.id} has been added to your analytics. No payment was taken.</p>
  <button class="solid wide" data-act="dashboard">View my analytics</button><button class="text wide" data-act="browse">Shop again</button></div>`);
}
function filters(){
  modal('Filters',`<form id="filters"><fieldset><legend>Category</legend>
    ${['All',...categories].map(c=>`<label class="choice"><input type="radio" name="category" value="${c}" ${c===category?'checked':''}>${c}</label>`).join('')}</fieldset>
    <fieldset><legend>Price range (₹)</legend><div class="prices"><label>Minimum<input type="number" name="min" min="0" max="5500" value="${minPrice}" required></label>
    <label>Maximum<input type="number" name="max" min="0" max="5500" value="${maxPrice}" required></label></div></fieldset>
    <button class="solid wide" type="submit">Apply filters</button><button type="button" class="text wide" data-act="reset">Reset filters</button></form>`);
  $('#filters').oninput=()=>$('#filters').elements.max.setCustomValidity('');
  $('#filters').onsubmit=e=>{
    e.preventDefault();
    const f=e.target.elements;
    if(+f.min.value>+f.max.value){f.max.setCustomValidity('Maximum must be at least the minimum.');f.max.reportValidity();return;}
    category=f.category.value;minPrice=+f.min.value;maxPrice=+f.max.value;
    panel.close();renderGrid();
  };
}
function changeQuantity(action,i){
  const line=bag()[i];
  if(!line)return;
  if(action==='remove'){
    if(bag().length===1)cart().abandoned=true; // Retain the last selection for the conversion denominator.
    else bag().splice(i,1);
  }else line.qty=Math.min(10,Math.max(1,line.qty+(action==='inc'?1:-1)));
  save();showBag();
  panel.querySelector(`[data-act="${action}"][data-index="${i}"]`)?.focus();
}
function myOrders(){
  const orders=state.carts.filter(c=>c.closed).reverse();
  modal('My demo orders',orders.length?`<div class="lines">${orders.map(c=>`<div class="order"><strong>${c.id} · ${money(amount(c.items))}</strong><p class="small">${c.closed}</p>${c.items.map((x,i)=>itemRow(x,i,false)).join('')}</div>`).join('')}</div>`:
  '<div class="empty"><h3>No orders yet</h3><p>Your demo orders from this browser will appear here.</p><button class="solid" data-act="browse">Shop sneakers</button></div>');
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');
  if(a && a.hash!=='#main' && !e.ctrlKey && !e.metaKey && !e.shiftKey){
    e.preventDefault();navigate(a.hash.slice(1));return;
  }
  const button=e.target.closest('button[data-act]');
  if(!button)return;
  const {act,id,cat,index}=button.dataset;
  switch(act){
    case 'running':reset();category='Running';navigate('shop',false);break;
    case 'category':category=cat;renderGrid();$('#categories [aria-pressed="true"]').focus({preventScroll:true});break;
    case 'search':$('header').classList.toggle('searching');if($('header').classList.contains('searching'))search.focus();break;
    case 'filter':filters();break;
    case 'reset':panel.close();reset();renderGrid();break;
    case 'detail':detail(+id);break;
    case 'heart':{
      const liked=state.saved.includes(+id);
      state.saved=liked?state.saved.filter(i=>i!==+id):[...state.saved,+id];
      save();
      if(panel.open)button.outerHTML=heart(products[+id]);
      renderGrid();
      if(!panel.open)$('#grid [data-act="heart"][data-id="'+id+'"]')?.focus({preventScroll:true});
      $('#announcement').textContent=liked?'Removed from wishlist':'Saved to wishlist';
      break;
    }
    case 'size':
      size=+button.dataset.size;
      panel.querySelectorAll('.sizes button').forEach(b=>b.setAttribute('aria-pressed',b===button));
      panel.querySelector('[data-act="add"]').disabled=false;
      $('#sizeNote').textContent='Selected size UK '+size;break;
    case 'bag':showBag();break;
    case 'saved':navigate('saved');break;
    case 'add':add();break;
    case 'inc':case 'dec':case 'remove':changeQuantity(act,+index);break;
    case 'checkout':review();break;
    case 'place':complete();break;
    case 'close':panel.close();break;
    case 'browse':navigate('shop');break;
    case 'orders':myOrders();break;
    case 'dashboard':report.source='Demo';report.category='All';report.days=30;navigate('analytics');break;
  }
});
search.oninput=()=>{
  if(page!=='shop'){
    const value=search.value;
    const show=$('header').classList.contains('searching');
    navigate('shop');search.value=value;
    if(show)$('header').classList.add('searching');
    search.focus();
  }
  renderGrid();window.scrollTo(0,0);
};
search.onkeydown=e=>{
  if(e.key==='Enter'||(e.key==='Escape'&&!search.value)){$('header').classList.remove('searching');search.blur();}
};
$('#sort').onchange=renderGrid;
window.addEventListener('popstate',()=>navigate(location.hash.slice(1)));
window.addEventListener('DOMContentLoaded',()=>{badges();navigate(location.hash.slice(1));});
