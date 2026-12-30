'use strict';
// All money amounts are whole Indian rupees. Product IDs are stable across sessions.
const products = [
  ['AeroFlow 01','Running','Solar Orange',4499,'A mesh upper and a curved foam sole for everyday road runs.',true],
  ['Court Classic','Lifestyle','Forest Green',3299,'Cream suede, deep green panels and a low gum sole for everyday wear.',false],
  ['Form X','Training','Triple Black',3999,'A wide base and a structured heel for strength sessions.',false],
  ['Vector 02','Running','Silver Blue',4999,'Airy mesh and silver overlays give this road runner a retro feel.',true],
  ['Terrace','Lifestyle','Rose Pink',2999,'A slim, low-cut sneaker in rose suede with a gum sole.',true],
  ['Volt Sprint','Running','Lime Flash',5499,'A bright mesh racer with a curved forefoot for faster days.',false],
  ['Coast Low','Lifestyle','Midnight Navy',2799,'A navy canvas low-top with soft suede trim and a flexible sole.',false],
  ['Ridge XT','Training','Sand Orange',4299,'A rugged tread and reinforced upper for outdoor training.',true],
  ['Core 01','Training','Cloud White',3499,'A low-profile leather upper with a flat base for gym sessions.',false]
].map(([name,category,color,price,description,isNew],id)=>({id,name,category,color,price,description,isNew,image:`images/pair-${id}.webp`}));
const categories=['Running','Lifestyle','Training'];
const sizes=[5,6,7,8,9,10,11,12];
const dayMs=86400000;
const inIndia=(time=Date.now())=>new Date(time+19800000).toISOString().slice(0,10);
const offsetDate=(day,offset)=>new Date(Date.parse(day)+offset*dayMs).toISOString().slice(0,10);
const displayDate=day=>new Date(day).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
const money=value=>'₹'+value.toLocaleString('en-IN',{maximumFractionDigits:2});
const sum=(values,fn)=>values.reduce((total,row)=>total+fn(row),0);
const amount=items=>sum(items,x=>x.qty*products[x.id].price);

// Validate locally persisted demo state independently of the DOM. Drop malformed
// records without losing valid history, and never trust arbitrary stored strings.
function sanitizeState(data){
  const saved=[],carts=[];
  if(!data||typeof data!=='object')return {saved,carts};
  const validId=id=>Number.isInteger(id)&&id>=0&&id<products.length;
  const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
  if(Array.isArray(data.saved))saved.push(...new Set(data.saved.filter(validId)));
  const ids=new Set();
  if(Array.isArray(data.carts))for(const c of data.carts){
    if(!c||typeof c!=='object'||c.source!=='Demo'||typeof c.id!=='string'||!/^P-[A-Z0-9]{1,64}$/.test(c.id)||ids.has(c.id)||!validDay(c.started))continue;
    if(c.closed!==null&&c.closed!==undefined&&(!validDay(c.closed)||c.closed<c.started))continue;
    if(!Array.isArray(c.items)||!c.items.length||c.items.length>products.length*sizes.length)continue;
    const lines=[],keys=new Set();
    let valid=true;
    for(const x of c.items){
      if(!x||typeof x!=='object'||!validId(x.id)||!sizes.includes(x.size)||!Number.isInteger(x.qty)||x.qty<1||x.qty>10){valid=false;break}
      const key=x.id+':'+x.size;
      if(keys.has(key)){valid=false;break}
      keys.add(key);lines.push({id:x.id,size:x.size,qty:x.qty});
    }
    if(!valid)continue;
    ids.add(c.id);
    carts.push({id:c.id,source:'Demo',started:c.started,closed:c.closed||null,abandoned:!c.closed&&c.abandoned===true,items:lines});
  }
  return {saved,carts};
}

// The date seeds a reproducible set of fictional carts. Today is reserved for the visitor.
function sampleCarts(today){
  const list=[];
  const mix=[0,0,0,0,0,1,1,1,1,2,2,2,3,3,3,4,4,5,5,6,7,8,8];
  for(let d=-89;d<0;d++){
    const day=offsetDate(today,d);
    let seed=Date.parse(day)/dayMs;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const choose=array=>array[Math.floor(random()*array.length)];
    const weekend=[0,6].includes(new Date(day).getUTCDay());
    random();
    const n=(weekend?16:9)+Math.floor(random()*12);
    for(let i=1;i<=n;i++){
      const item=()=>({id:choose(mix),size:choose(sizes),qty:random()<0.09?2:1});
      const lines=[item()];
      if(random()<0.23){
        const extra=item();
        if(extra.id!==lines[0].id)lines.push(extra);
      }
      const won=random()<(weekend?0.52:0.38);
      list.push({id:`S-${day.replaceAll('-','')}-${i}`,started:day,closed:won?day:null,items:lines,source:'Sample'});
    }
  }
  return list;
}

// Revenue is grouped by checkout date. Conversion follows carts started in the period.
// For a category, count each matching cart once and include only the relevant line items.
function analyze(carts,today,days,category='All',source='All'){
  const daily=Array.from({length:days},(_,i)=>({day:offsetDate(today,i-days+1),revenue:0,orders:0}));
  const byDay=new Map(daily.map(row=>[row.day,row]));
  const byProduct=products.map(p=>({...p,units:0,revenue:0}));
  const byCategory=Object.fromEntries(categories.map(c=>[c,0]));
  let revenue=0,orders=0,started=0,converted=0,units=0;
  const orderLines=[],cartRows=[];
  for(const cart of carts){
    if(source!=='All' && source!==cart.source)continue;
    const lines=cart.items.filter(x=>category==='All'||products[x.id].category===category);
    if(!lines.length)continue;
    if(byDay.has(cart.started)){
      started++;
      if(cart.closed && cart.closed<=today)converted++;
      cartRows.push([cart.id,cart.source,cart.started,cart.closed||'',cart.closed?'Completed':cart.abandoned?'Abandoned':'Open',category]);
    }
    if(!byDay.has(cart.closed))continue;
    const bucket=byDay.get(cart.closed);
    orders++;
    bucket.orders++;
    for(const line of lines){
      const p=byProduct[line.id],value=p.price*line.qty;
      units+=line.qty;
      p.units+=line.qty;
      p.revenue+=value;
      byCategory[p.category]+=value;
      bucket.revenue+=value;
      revenue+=value;
      orderLines.push([cart.id,cart.source,cart.closed,p.name,p.category,line.size,line.qty,p.price,value]);
    }
  }
  return {daily,byCategory,top:byProduct.filter(x=>x.units).sort((a,b)=>b.revenue-a.revenue||a.id-b.id),
    revenue,orders,units,started,converted,aov:orders?revenue/orders:null,conversion:started?converted/started:null,
    orderLines:orderLines.sort((a,b)=>b[2].localeCompare(a[2])),cartRows:cartRows.sort((a,b)=>b[2].localeCompare(a[2]))};
}
function csvFor(data,kind){
  const orders=kind==='orders';
  const header=orders?['order_id','source','checkout_date','product','category','size_uk','quantity','unit_price_inr','revenue_inr']:
    ['cart_id','source','start_date','checkout_date','status','category_filter'];
  const rows=orders?data.orderLines:data.cartRows;
  return [header,...rows].map(row=>row.map(cell=>'"'+String(cell).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
}
if(typeof module!=='undefined')module.exports={sanitizeState,products,sampleCarts,analyze,csvFor,inIndia,offsetDate};
