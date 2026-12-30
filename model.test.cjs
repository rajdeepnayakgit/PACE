const assert = require('node:assert/strict');
const {products, sampleCarts, analyze, csvFor, inIndia, offsetDate}=require('./model.js');
const today='2026-12-18';
assert.equal(inIndia(Date.parse('2026-12-17T18:30Z')),today);
assert.equal(offsetDate('2026-01-01',-1),'2025-12-31');
const sample=sampleCarts(today);
assert.deepEqual(sample, sampleCarts(today));
assert.equal(new Set(sample.map(x=>x.id)).size,sample.length);
const one={source:'Demo',id:'P-ABC',started:today,closed:today,items:[{id:0,qty:2,size:8},{id:1,qty:1,size:7}]};
const open={...one,id:'P-DEF',closed:null};
const cold={...open,id:'P-GHI',abandoned:true};
const mixed=[one,open,cold,...sample];
const test=analyze(mixed,today,7,'All','Demo');
assert.deepEqual([test.orders,test.units,test.revenue,test.aov,test.started,test.conversion],[1,3,12297,12297,3,1/3]);
assert.equal(test.orderLines.length,2);
assert.equal(analyze(mixed,today,7,'Running','Demo').revenue,8998);
assert.equal(analyze(mixed,today,7,'Training','Demo').conversion,null);
assert.equal(analyze([{...one,started:offsetDate(today,-8)}],today,7).started,0);
assert.equal(analyze([{...one,started:offsetDate(today,-8)}],today,7).orders,1);
for(const days of [7,30,90])for(const source of ['All','Sample','Demo'])for(const cat of ['All','Running','Training','Lifestyle']){
  const x=analyze(mixed,today,days,cat,source);
  assert.equal(x.daily.length,days);
  assert.equal(x.daily.reduce((s,d)=>s+d.revenue,0),x.revenue);
  assert.equal(x.top.reduce((s,d)=>s+d.revenue,0),x.revenue);
  assert.equal(Object.values(x.byCategory).reduce((a,b)=>a+b,0),x.revenue);
  assert.equal(new Set(x.orderLines.map(row=>row[0])).size,x.orders);
  assert.equal(csvFor(x,'orders').trim().split('\r\n').length,x.orderLines.length+1);
  assert.equal(csvFor(x,'carts').trim().split('\r\n').length,x.started+1);
}
for(const p of products)assert.ok(require('fs').existsSync(require('path').join(__dirname,p.image)));
console.log('Passed: catalog, checkout totals, cohort conversion, all 36 filter combinations and CSV row counts.');


const {sanitizeState}=require('./model.js');
const restored=sanitizeState({saved:[0,null,1,0,999],carts:[null,{...one,id:'P-BAD',items:null},one,{...one,id:'P-BAD2',started:'2026-02-30'},{...one,id:'P-BAD3',items:[null]},{...one,id:'P-BAD4',closed:'2026-12-17'},{...one,id:'P-BAD5',items:[one.items[0],one.items[0]]},{...one,id:'P-HTML<script>'},one,open]});
assert.deepEqual(restored.saved,[0,1]);
assert.deepEqual(restored.carts.map(c=>c.id),['P-ABC','P-DEF']);
assert.equal(analyze(restored.carts,today,7,'All','Demo').revenue,test.revenue);
assert.deepEqual(sanitizeState({saved:[0],carts:null}),{saved:[0],carts:[]});
assert.deepEqual(sanitizeState({carts:[one]}).carts[0].items,one.items);
console.log('Passed: malformed local state, partial recovery, strict dates, duplicate carts/lines and stored markup rejection.');
