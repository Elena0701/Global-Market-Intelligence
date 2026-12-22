let U,period='2025',category=0
const sectors=[['全部品类','All categories'],['美妆个护','Beauty'],['数码电子','Electronics'],['家居家电','Home'],['服饰配件','Fashion'],['运动玩具','Leisure'],['汽配新能源','Mobility'],['食品宠物','Food & pet']]
function sector(p){
 const n=p.id
 if(/^(33|34|9603|85163|85101)/.test(n))return 1
 if(/^(85076|85414|87(?!15)|4011)/.test(n))return 6
 if(/^(85(17|18|28|23|04)|84(71))/.test(n))return 2
 if(/^(42|61|62|64|65|71|90)/.test(n))return 4
 if(/^(95|8715)/.test(n))return 5
 if(/^(09|18|19|22|23)/.test(n))return 7
 return 3
}
const stamp=k=>k.length===6?k.slice(0,4)+'.'+k.slice(4):k
const source=k=>k==='2024'?'CEPII BACI · FOB':'UN Comtrade · USD'
function buckets(p){
 return [...Object.keys(U).filter(k=>k!=='2024'&&U[k][p.id]).sort().reverse(),'2024']
}
function volumes(p,k=period){return k==='2024'?p.values:U[k]?.[p.id]||{}}
function markets(p,k=period){
 let a=volumes(p,k)
 return C.filter(c=>num(a[c.iso])).sort((x,y)=>a[y.iso]-a[x.iso])
}
function latestMarket(p,id){
 let k=buckets(p).find(k=>num(volumes(p,k)[id]))
 return k?`${stamp(k)}　${cash(volumes(p,k)[id])}`:'—'
}
function periodPicker(p){
 return `<select aria-label="Trade period" onchange="period=this.value;render()">${buckets(p).map(k=>opt(k,stamp(k)+' · '+(k.length===6?t('单月','Month'):t('全年','Year'))+' / '+markets(p,k).length+t(' 市场',markets(p,k).length===1?' market':' markets'),period)).join('')}</select>`
}
function productPicker(){
 let p=T.products[product]
 return `<button class="product" onclick="catalogue()"><span>HS ${p.id}</span>　${N(p)}　⌄</button>`
}
function catalogue(){
 modal(`<h2>${t('选品目录','Product directory')}　<small>65 HS6</small></h2><input class="gap" id="query" placeholder="${t('商品名称或 HS 编码','Product or HS code')}"><div id="groups" class="flex"></div><div id="results"></div>`)
 $('query').oninput=showProducts;showProducts();$('query').focus()
}
function showProducts(){
 $('groups').innerHTML=sectors.map((s,i)=>`<button class="${category===i?'cta':''}" onclick="category=${i};showProducts()">${t(...s)}</button>`).join('')
 let q=$('query').value.toLowerCase().trim()
 $('results').innerHTML=T.products.map((p,i)=>(category&&category!==sector(p))||![p.id,p.en,p.zh].join(' ').toLowerCase().includes(q)?'':`<button onclick="choose(${i})"><span>${N(p)}</span><small>${p.id}</small></button>`).join('')||t('请切换品类或修改关键词','Try another category or keyword')
}
function choose(i){product=i;$('modal').close();render()}
function stats(id,p){
 if(period==='2024')return productStats(id,p)
 const v=volumes(p)[id],base=U['2024']?.[p.id]?.[id],r=ratio(v,base)
 return [[stamp(period)+' '+t('进口额','Imports'),cash(v)],...(period==='2025'&&num(base)?[['2024 · UN',cash(base)],[t('同比','YoY'),pc(num(r)?r-100:null)]]:[]),[t('最近有记录','Latest available'),latestMarket(p,id)]]
}
function desk(){
 let p=T.products[product]
 if(!buckets(p).includes(period))period=buckets(p).includes('2025')?'2025':'2024'
 let months=buckets(p).filter(k=>k.length===6)
 $('strip').innerHTML=`<div class="wrap flex"><b>MERIDIAN　/　TRADE DESK</b><span>${t('宏观','WDI')} 2019–2025</span><span>${t('年度贸易','Annual')} 2024–25</span><span>${t('最新月报','Monthly')} ${stamp(months[0]||'—')} · ${months.length?markets(p,months[0]).length:0} ${t('个市场',markets(p,months[0]).length===1?'market':'markets')}</span><span class="end">USD　 /　 HS6</span></div>`
 $('selection').innerHTML=`<div class="flex"><div class="label">${t('关注商品','Focus product')} / 65</div>${productPicker()}${page===3?'':periodPicker(p)}<small>${page===3?t('切换商品后请重新核对成本假设','Review cost assumptions after switching products'):source(period)}</small>${page===0?`<button class="end simple" onclick="go(2)">${t('查看进口市场','Explore demand')} ↗</button>`:''}</div>`
 if(page===3){
 let id=buckets(p).find(k=>num(volumes(p,k)[iso]))
 $('selection').innerHTML+=`<div class="flex context"><b>${N(get(iso))}</b><span>${t('最近商品进口记录','Latest product import')}　${latestMarket(p,iso)}</span><small>${id?source(id):t('未收录该市场数据','No observation')}</small><button class="simple end" onclick="period='${id||period}';go(2)">${t('查看来源市场','View trade data')} →</button></div>`
 }
 if(page===0){
 let a=markets(p),v=volumes(p)
 $('selection').innerHTML+=`<div class="ticker">${a.slice(0,5).map((c,i)=>`<button onclick="pick('${c.iso}')"><small>0${i+1}　${N(c)}</small><b>${cash(v[c.iso])}</b></button>`).join('')}</div>`
 }
}
function trade(c){
 let p=T.products[product],a=markets(p),v=volumes(p),rank=a.indexOf(c)+1
 $('content').innerHTML=`<section class="two flow"><div class="card pad"><div class="label">01　/　${t('目的市场','Destination')}　·　${iso}</div><h2 class="hero">${N(c)}</h2><p>${N(p)} · ${stamp(period)} · ${source(period)}</p><div class="big">${cash(v[iso])}</div>
 ${rank?`<b>${t('进口排名','Import rank')}　${rank} / ${a.length}</b>`:`<p class="neg">${t('本期没有该市场记录。下方列出各期数据，横线表示缺失。','No observation this period. Dashes indicate missing values.')}</p>`}
 ${momentum(p,iso)}<div class="history">${buckets(p).map(k=>`<button class="${k===period?'selected':''}" onclick="period='${k}';render()"><small>${stamp(k)} · ${k==='2024'?'BACI':k.length===6?t('单月','Month'):t('全年','Year')}</small><b>${cash(volumes(p,k)[iso])}</b></button>`).join('')}</div>
 <p>${t('月度与全年不可直接比较。各期排名只包含已收录市场。','Monthly and annual levels are not comparable. Ranks include covered markets only.')}</p>

 <button class="cta gap" onclick="go(3)">${t('测算进入成本','Model launch costs')} ↗</button>
 <div class="linebox"><h3>${t('供应结构','Supply mix')}　<small>2024 / BACI · FOB</small></h3>${tiles(productStats(iso,p).slice(1))}${(p.leaders[iso]||[]).map(([id,n])=>`<div class="flex">${get(id)?N(get(id)):id}<b class="end">${cash(n)}　${pc(ratio(n,p.values[iso]))}</b></div>${bar(ratio(n,p.values[iso]))}`).join('')}</div></div>
 <div class="card pad"><div class="flex"><h2>${t('目的地排名','Destinations')}　/　${stamp(period)}</h2><button class="end" onclick="tradeCSV()">CSV ↓</button></div><p>${a.length} ${t('个市场有记录 · 点击查看详情',a.length===1?'observed market · select for details':'observed markets · select for details')}</p><div class="order">${a.map((x,i)=>`<button onclick="pick('${x.iso}')" class="${x===c?'selected':''}"><small>${i+1}</small><span>${N(x)}<i style="width:${100*v[x.iso]/v[a[0].iso]}%"></i></span><b>${cash(v[x.iso])}</b>${changeChip(p,x.iso)}</button>`).join('')}</div></div></section>
 <section class="card gap pad"><h2>${N(c)}　/　${t('同一市场的其他商品','Other products in this market')}　·　${stamp(period)}</h2><p>${t('按已收录商品的进口金额降序排列','Selected products ranked by import value')}</p><div class="order">${T.products.filter(x=>x!==p&&num(volumes(x)[iso])).sort((x,y)=>volumes(y)[iso]-volumes(x)[iso]).map(x=>`<button onclick="choose(${T.products.indexOf(x)})"><small>${x.id}</small><span>${N(x)}</span><b>${cash(volumes(x)[iso])}</b></button>`).join('')||'—'}</div></section>`
}
function tradeCSV(){
 let p=T.products[product],a=document.createElement('a')
 let csv=['ISO,HS6,Period,Source,USD,Base_period,Base_USD,Change_pct',...markets(p).map(c=>{const {base,old,growth}=delta(p,c.iso);return [c.iso,p.id,period,source(period),volumes(p)[c.iso],base,old,growth].join(',')})]
 a.href=URL.createObjectURL(new Blob([csv.join('\r\n')],{type:'text/csv'}));a.download=`HS${p.id}-${period}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function comparisonStats(id,p){
 return period==='2024'?productStats(id,p):[[t('进口额','Imports'),cash(volumes(p)[id])],[t('较上期','Change'),changeChip(p,id)||'—'],[t('最近有记录','Latest observation'),latestMarket(p,id)]]
}
function mapVal(c){return metric==='hs'?volumes(T.products[product])[c.iso]:val(c,metric)}
function heatmap(){
 let [price,cost,ship,duty,fee,cac,q,fixed,fx]=inputs
 let levels=[.6,.8,1,1.2,1.4]
 let units=levels.map(x=>Math.round(x*q))
 $('heat').innerHTML=`<h2>${t('价格 × 销量｜利润敏感性','Profit sensitivity · price × volume')}</h2><p>${t('行是基准美元售价，列是销量。其他条件不变，框线为当前情景。','Base USD price by units sold, holding other assumptions constant. Outline marks the current scenario.')}</p><div class="scroll gap"><table><thead><tr><th>USD / ${t('件','units')}</th>${units.map(n=>`<th>${fmt(n)}</th>`).join('')}</tr></thead><tbody>${levels.map((r,i)=>`<tr><td>$${fmt(price*r,2)}</td>${units.map((n,j)=>{
 let profit=(price*r*(1+fx/100)*(1-fee/100)-(cost+ship)*(1+duty/100)-cac)*n-fixed
 return `<td style="background:rgba(${profit<0?'219,92,36':'21,145,113'},${.06+.35*Math.min(1,Math.abs(profit)/Math.max(1,price*q*.5))});${i===2&&j===2?'box-shadow:inset 0 0 0 2px #182c28;font-weight:700':''}">${cash(profit)}</td>`
 }).join('')}</tr>`).join('')}</tbody></table></div>`
}

function delta(p,id){
 const base=period==='2025'?'2024':period==='2024'?null:String(+period-1)
 const old=U[base]?.[p.id]?.[id],v=volumes(p)[id]
 return {base,old,growth:num(v)&&old>0?100*(v/old-1):null}
}
function changeChip(p,id){
 const {growth}=delta(p,id)
 if(period==='2024')return ''
 return `<small class="delta ${growth>=0?'pos':'neg'}">${period==='2025'?t('同比','YoY'):t('环比','MoM')} ${num(growth)?(growth>0?'+':'')+pc(growth):'—'}</small>`
}
function momentum(p,id){
 const {base,old,growth}=delta(p,id)
 if(!num(growth))return ''
 return `<div class="momentum"><div class="flex"><small>UN Comtrade　/　${stamp(base)} → ${stamp(period)}</small><b class="end">${changeChip(p,id)}</b></div>${[old,volumes(p)[id]].map((x,i)=>`<div class="flex"><i style="width:${70*x/Math.max(old,volumes(p)[id])}%;background:${i?'#177762':'#9daea6'}"></i>${cash(x)}</div>`).join('')}</div>`
}

