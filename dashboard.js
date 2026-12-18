'use strict';
const report={days:30,category:'All',source:'All'};
const percent=n=>n==null?'—':(n*100).toFixed(1)+'%';
const validMoney=n=>n==null?'—':money(n);
function selector(label,key,options){
  return `<label>${label}<select name="${key}">${options.map(([value,title])=>`<option value="${value}" ${value===report[key]?'selected':''}>${title}</option>`).join('')}</select></label>`;
}
function trend(daily){
  const high=Math.max(1,...daily.map(d=>d.revenue));
  const ticks=[...new Set([0,.25,.5,.75,1].map(f=>Math.round(f*(daily.length-1))))];
  return `<div id="pointInfo" aria-live="polite"></div><div class="bars" role="group" aria-label="Daily sales in rupees">
    ${daily.map((d,i)=>`<button aria-label="${displayDate(d.day)}, ${money(d.revenue)}, ${d.orders} orders" data-day="${i}" style="--height:${d.revenue/high*100}%"><span></span></button>`).join('')}</div>
    <div class="ticks">${ticks.map(i=>`<span>${displayDate(daily[i].day)}</span>`).join('')}</div>`;
}
function renderDashboard(){
  const data=analyze([...sample,...state.carts],inIndia(),report.days,report.category,report.source);
  const {daily,byCategory,top,revenue,orders,units,started,converted,aov,conversion}=data;
  const groups=Object.entries(byCategory).filter(([name])=>report.category==='All'||name===report.category).sort((a,b)=>b[1]-a[1]);
  const kpis=[
    ['Sales',money(revenue),units+(units===1?' pair sold':' pairs sold')],
    ['Orders',orders,'Completed checkouts'],
    ['Average order value',validMoney(aov),'Sales divided by orders'],
    ['Cart conversion',percent(conversion),`${converted} of ${started} cart${started===1?'':'s'} completed`]
  ];
  const dashboard=$('#dashboard');
  dashboard.innerHTML=`<div class="wrap report">
    <div class="reportHead"><h1>Sales analytics</h1><button class="solid" id="export">${icon('download')} Export CSV</button></div>
    <p class="muted">${report.source==='Demo'?'Only demo activity from this browser.':report.source==='Sample'?'Simulated store activity only. Sample orders run through yesterday.':'Simulated store activity through yesterday, plus demo activity from this browser.'} All dates use Indian time.</p>
    <div class="reportFilters">
      ${selector('Period','days',[7,30,90].map(d=>[d,'Last '+d+' days']))}
      ${selector('Category','category',[['All','All categories'],...categories.map(c=>[c,c])])}
      ${selector('Data source','source',[['All','Sample + my orders'],['Sample','Sample data'],['Demo','My demo activity']])}
      <span class="muted">${displayDate(daily[0].day)} – ${displayDate(daily.at(-1).day)}, ${daily.at(-1).day.slice(0,4)}</span>
    </div>
    <div class="metrics">${kpis.map(([name,num,note])=>`<div class="box"><b>${name}</b><strong>${num}</strong><span>${note}</span></div>`).join('')}</div>
    ${orders?'':`<div class="box noSales">No completed orders for this selection. <a href="#shop">Shop sneakers</a> or change the filters.</div>`}
    <div class="charts">
      <div class="box"><h2>Daily sales</h2>${trend(daily)}</div>
      <div class="box"><h2>Sales by category</h2>
      ${groups.map(([name,val])=>`<div class="categoryStat"><div><b>${name}</b><span>${money(val)} · ${percent(revenue?val/revenue:null)}</span></div>
        <div class="track"><div style="width:${revenue?val*100/revenue:0}%"></div></div></div>`).join('')}
      ${revenue&&groups.length>1?`<p class="muted small">${groups[0][0]} led sales with ${percent(groups[0][1]/revenue)} of revenue.</p>`:''}
      </div>
    </div>
    <div class="box"><h2>Top products by sales</h2>
    ${orders?`<div class="tableScroll"><table><thead><tr><th>Product</th><th>Category</th><th>Pairs sold</th><th>Sales</th><th>Share</th></tr></thead>
      <tbody>${top.map(p=>`<tr><td><button data-act="detail" data-id="${p.id}"><img src="${p.image}" alt="">${p.name}</button></td>
        <td>${p.category}</td><td>${p.units}</td><td>${money(p.revenue)}</td><td>${percent(p.revenue/revenue)}</td></tr>`).join('')}</tbody></table></div>`:
      '<p class="muted">The first sale will appear here.</p>'}
    </div>
    <details class="box"><summary>How the metrics work</summary>
      <p>Each new bag counts as one cart when the first pair is added. Removing the last item closes that cart as abandoned. Conversion is the percentage of carts started in the selected period that have been checked out. Open carts count in the denominator.</p>
      <p>Sales and orders use the checkout date. For a category, only matching product lines count towards sales. An order containing two categories counts once in each category, and only once in the overall total. The category filter for carts uses the latest bag contents, or the final selection before abandonment.</p>
      <p>All prices are in Indian rupees. These are fictional purchases. Your own demo history stays in this browser. The sample uses 89 prior days, with today reserved for your activity.</p></details>
    <a class="text" href="#shop">Back to shop</a></div>`;
  dashboard.querySelectorAll('select').forEach(select=>select.onchange=()=>{
    report[select.name]=select.name==='days'?Number(select.value):select.value;
    renderDashboard();
    dashboard.querySelector('select[name="'+select.name+'"]').focus({preventScroll:true});
  });
  const highlight=el=>{
    const d=daily[el.dataset.day];
    dashboard.querySelector('.bars .selected')?.classList.remove('selected');
    el.classList.add('selected');
    $('#pointInfo').textContent=`${displayDate(d.day)} · ${money(d.revenue)} · ${d.orders} ${d.orders===1?'order':'orders'}`;
  };
  const bars=dashboard.querySelectorAll('[data-day]');
  bars.forEach(b=>{b.onfocus=b.onmouseenter=b.onclick=()=>highlight(b);});
  highlight(bars[daily.reduce((best,d,i)=>d.revenue>=daily[best].revenue?i:best,0)]);
  $('#export').onclick=()=>{
    modal('Export CSV',`<p class="muted">Last ${report.days} days · ${report.category==='All'?'All categories':report.category} · ${report.source==='All'?'Sample and demo':report.source}</p>
      <div class="exports"><button class="solid wide" data-csv="orders" ${orders?'':'disabled'}>${icon('download')} Order lines (${data.orderLines.length})</button>
      <p>One row per product and size in each completed order. Count unique order IDs to get the order total.</p>
      <button class="solid wide" data-csv="carts" ${started?'':'disabled'}>${icon('download')} Carts (${started})</button>
      <p>One row per cart started, including open and abandoned carts. Use this file to calculate conversion.</p></div>`);
    panel.querySelectorAll('[data-csv]').forEach(button=>button.onclick=()=>{
      const kind=button.dataset.csv;
      const url=URL.createObjectURL(new Blob(['\uFEFF'+csvFor(data,kind)],{type:'text/csv;charset=utf-8'}));
      const link=document.createElement('a');
      link.download=`pace-${kind}-${report.source}-${report.category}-${report.days}d-${inIndia()}.csv`;
      link.href=url;panel.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    });
  };
}
