const $=id=>document.getElementById(id),params=new URLSearchParams(location.search)
let zh=params.get('lang')!=='en',page=0,year=2025,iso='IDN',metric='hs',rankkey='score',region='',offset=0,product=0,cart=['IDN','VNM','MEX'],globe,D,T,C,M
const t=(a,b)=>zh?a:b,N=c=>c?c[zh?'zh':'en']:'—',get=i=>C.find(c=>c.iso===i),val=(c,k)=>k==='score'?c.score:c.v[k]?.[D.years.indexOf(year)],num=Number.isFinite
const labels={score:['市场评分','Market score'],gdp:['国内生产总值','GDP'],pop:['人口','Population'],pc:['人均 GDP','GDP per capita'],growth:['实际 GDP 增速','Real GDP growth'],internet:['互联网使用率','Internet use'],imports:['商品进口额','Goods imports'],exports:['商品出口额','Goods exports'],inflation:['消费价格通胀','CPI inflation'],urban:['城镇人口占比','Urban share'],fx:['本币 / 美元','LCU per USD'],fdi:['外资净流入 / GDP','FDI / GDP']}
const regions={EAS:['东亚与太平洋','East Asia & Pacific'],ECS:['欧洲与中亚','Europe & Central Asia'],LCN:['拉美与加勒比','Latin America & Caribbean'],MEA:['中东北非及阿富汗、巴基斯坦','MENA, Afghanistan & Pakistan'],SAS:['南亚','South Asia'],SSF:['撒哈拉以南非洲','Sub-Saharan Africa'],NAC:['北美','North America']}
const L=k=>t(...labels[k]),reg=c=>t(...regions[c.region]),opt=(k,s,cur)=>`<option value="${k}" ${k==cur?'selected':''}>${s}</option>`,fmt=(n,d=1)=>num(n)?n.toLocaleString('en-US',{maximumFractionDigits:d}):'—',pc=n=>num(n)?fmt(n,2)+'%':'—'
function cash(n,dollar=true){
 if(!num(n))return '—'
 let [v,s]=(zh?[[1e12,'万亿'],[1e8,'亿'],[1e4,'万']]:[[1e12,'T'],[1e9,'B'],[1e6,'M'],[1e3,'K']]).find(x=>Math.abs(n)>=x[0])||[1,'']
 return (dollar?'$':'')+fmt(n/v,2)+s
}
const unit=(n,k)=>!num(n)?'—':['gdp','pop','imports','exports'].includes(k)?cash(n,k!=='pop'):k==='pc'?'$'+fmt(n,0):k==='score'?fmt(n):k==='fx'?fmt(n,4):pc(n)
const defaultW=[20,15,15,15,15,10,5,5],keys=['imports','pop','pc','growth','internet','gdp','inflation','urban']
let weights=defaultW.slice()
function scored(c,k){return k==='internet'&&year===2025?(val(c,k)??c.v.internet[5]):val(c,k)}
function score(){
 let valid=C.filter(c=>keys.every(k=>num(scored(c,k))))
 for(let c of C){c.score=null;c.rank=null;c.points={}}
 for(let k of keys){
 let arr=valid.map(c=>k==='inflation'?-Math.abs(scored(c,k)):scored(c,k)).sort((a,b)=>a-b)
 for(let c of valid){let x=k==='inflation'?-Math.abs(scored(c,k)):scored(c,k)
 c.points[k]=50*(arr.indexOf(x)+arr.lastIndexOf(x))/Math.max(1,arr.length-1)}
 }
 for(let c of valid)c.score=keys.reduce((n,k,i)=>n+weights[i]*c.points[k],0)/weights.reduce((a,b)=>a+b)
 valid.sort((a,b)=>b.score-a.score).forEach((c,i)=>c.rank=i+1)
}
function modal(html){$('dialogbody').innerHTML=html;$('modal').scrollTop=0;if(!$('modal').open)$('modal').showModal()}
function pick(id){if(!get(id))return;iso=id;$('modal').close();render()}
function search(add=false){
 modal(`<h2>${add?t('添加对比市场','Add market'):t('查找市场','Find market')}</h2><input id="find" class="gap" style="width:100%" placeholder="China / 中国 / CHN" autocomplete="off"><div id="results"></div>`)
 const show=()=>$('results').innerHTML=C.filter(c=>(!add||!cart.includes(c.iso))&&[c.zh,c.en,c.iso,c.iso2].join(' ').toLowerCase().includes($('find').value.toLowerCase().trim())).map(c=>`<button onclick="${add?'appendMarket':'pick'}('${c.iso}')">${N(c)}<small>${c.iso}</small></button>`).join('')||t('没有匹配项','No matches')
 $('find').oninput=show;show();$('find').focus()
}
function appendMarket(id){if(!cart.includes(id)&&cart.length<4)cart.push(id);$('modal').close();page=1;render()}
function go(i){page=i;offset=0;render()}
function spark(a,mini=false){
 let vals=a.filter(num),min=Math.min(...vals),max=Math.max(...vals),w=mini?92:360,h=mini?28:75,p=a.map((v,i)=>[5+i*(w-10)/Math.max(1,a.length-1),h-6-(v-min)/(max-min||1)*(h-13)])
 return `<svg width="${mini?92:'100%'}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${mini?'':[.2,.5,.8].map(y=>`<path d="M0 ${h*y}H${w}" stroke="#d6e3e8" stroke-dasharray="3 4"/>`).join('')}${a.map((v,i)=>!num(v)?'':`${num(a[i-1])?`<path d="M${p[i-1]}L${p[i]}" stroke="#009787" stroke-width="2.1" fill="none"/>`:''}<circle cx="${p[i][0]}" cy="${p[i][1]}" r="${mini?1.4:3}" fill="#009787"><title>${D.years[i]} · ${fmt(v,3)}</title></circle>`).join('')}</svg>`
}
function render(){
 let c=get(iso)
 document.documentElement.lang=zh?'zh-CN':'en'
 document.title=t('全球出海商业智能平台','Global Market Intelligence')+' · Meridian'
 $('nav').innerHTML=[t('市场探索','Explore'),t('市场对比','Compare'),t('商品贸易','Trade flows'),t('进入模拟','Simulator')].map((s,i)=>`<button class="${page===i?'active':''}" onclick="go(${i})">${s}</button>`).join('')
 $('actions').innerHTML=`<button onclick="sources()">${t('数据来源','Sources')}</button><button onclick="zh=!zh;render()">${t('EN ↗','中文 ↗')}</button>`
 $('toolbar').innerHTML=`<div><h1>${[t('全球市场地图','Market atlas'),t('目的地对比','Market shortlist'),t('商品流向','Import intelligence'),t('出海损益测算','Launch economics')][page]}</h1><p>${[t('217 个经济体 · 11 项发展指标 · 世界银行', '217 economies · 11 development indicators · World Bank'),t('最多对比四个市场，使用相同年度和评分模型','Up to four markets with a common year and scoring model'),t('按商品查进口需求，按目的地看供应结构','Track import demand and supplier concentration by destination'),t('以美元计价的单期经营情景，输入均可调整','One-period model in USD with editable assumptions')][page]}</p></div>
 <span class="end"></span>${page===1?'':`<button onclick="search()">⌕　${page?N(c):t('搜索市场','Find market')}</button>`}
 ${page===2?'':`<select aria-label="Year" onchange="year=+this.value;score();offset=0;render()">${D.years.slice().reverse().map(y=>opt(y,y+(y===2025?t(' · 部分',' · partial'):''),year)).join('')}</select>`}
 ${page<2?`<button onclick="adjust()">${t('评分权重','Weights')}</button>`:''}
 <button class="cta" onclick="brief()">${t('导出简报','Export brief')} ↗</button>`
 $('atlas').hidden=page!==0
 $('foot').innerHTML=`Meridian　 /　UN Comtrade · ${t('世界银行 WDI · CEPII BACI · Natural Earth　｜　空白值不代表零。边界仅供示意。','World Bank WDI · CEPII BACI · Natural Earth　 /　Missing values are not zero. Boundaries are illustrative.')}　<button class="simple" onclick="sources()">${t('方法与来源','Methodology')}</button>　<a href="https://github.com/Elena0701/Global-Market-Intelligence">GitHub ↗</a>`
 desk();if(page===0)explore(c)
 if(page===1)compare()
 if(page===2)trade(c)
 if(page===3)simulate(c)
 history.replaceState(null,'',`?lang=${zh?'zh':'en'}&market=${iso}&year=${year}&view=${page}&period=${period}&hs=${T.products[product].id}&compare=${cart.join(',')}&weights=${weights.join(',')}`)
}
function explore(c){
 $('legend').innerHTML=`<div><div class="label" style="color:#91dbc9;margin-bottom:9px">01　/　${t('全球图谱','Global atlas')}</div><select aria-label="Metric" onchange="metric=this.value;explore(get(iso))">${opt('hs',t('所选商品进口额','Product imports'),metric)+Object.keys(labels).map(k=>opt(k,L(k),metric)).join('')}</select></div><div><small>${metric==='hs'?stamp(period):year}　·　${t('指标百分位','Percentile')}</small><div class="ramp"></div><div class="flex"><small>0</small><small class="end">100</small></div><small>● ${t('橙色为选中项','Amber marks selection')}</small></div>`
 let a=C.map(x=>mapVal(x)).filter(num).sort((x,y)=>x-y)
 globe.resize();globe.update({selected:iso,focus:true,lat:c.lat,lon:c.lon,values:Object.fromEntries(C.filter(x=>num(mapVal(x))).map(x=>[x.iso,a.indexOf(mapVal(x))/Math.max(1,a.length-1)]))})
 let k=['score','hs'].includes(metric)?'imports':metric
 $('profile').innerHTML=`<div class="flex nowrap"><div style="flex:1"><div class="label">${iso}　/　${year}</div><h2 class="country">${N(c)}</h2><small>${reg(c)}</small></div><div style="text-align:center"><div class="ring" style="--d:${(c.score||0)*3.6}deg"><b>${fmt(c.score)}</b></div><small>${L('score')}${year===2025&&!num(val(c,'internet'))&&num(c.score)?' *':''}</small></div></div>
 ${metric==='hs'?`<div class="focusline flex"><span>HS ${T.products[product].id}　·　${stamp(period)}</span><b class="end">${cash(mapVal(c))}</b></div>`:''}<div class="metrics">${['gdp','growth','pop','internet'].map(k=>`<div><small>${L(k)}</small><b>${unit(val(c,k),k)}</b></div>`).join('')}</div>
 ${year===2025&&!num(val(c,'internet'))&&num(c.score)?`<small>* ${t('评分使用 2024 年互联网使用率','Score uses 2024 internet use')}</small>`:''}<div class="linebox"><div class="flex"><b>${L(k)}</b><b class="end">${unit(val(c,k),k)}</b></div>${spark(c.v[k].slice(0,D.years.indexOf(year)+1))}<div class="flex"><small>2019</small><small class="end">${year}</small></div></div>
 <div class="flex"><button class="simple" onclick="detail()">${t('完整档案','View profile')} →</button><button class="end" onclick="if(!cart.includes(iso)&&cart.length===4)cart.pop();appendMarket(iso)">＋ ${t('市场对比','Compare')}</button><button class="cta" onclick="go(2)">${t('商品分析','Trade flows')}</button></div>`
 ranking()
}
function ranking(){
 let extra=['score','imports','pc','growth','internet'].includes(rankkey)?'pop':rankkey
 let list=C.filter(c=>(!region||c.region===region)&&num(val(c,rankkey))).sort((a,b)=>val(b,rankkey)-val(a,rankkey))
 $('content').innerHTML=`<section class="card"><div class="panelhead flex"><h2>${t('市场排行榜','Market rankings')}</h2><span class="badge">${list.length} / ${C.length}</span><span class="end"></span><select aria-label="Region" onchange="region=this.value;offset=0;ranking()">${opt('',t('全部地区','All regions'),region)+Object.keys(regions).map(k=>opt(k,t(...regions[k]),region)).join('')}</select><select aria-label="Sort" onchange="rankkey=this.value;offset=0;ranking()">${Object.keys(labels).map(k=>opt(k,L(k)+' ↓',rankkey)).join('')}</select><button onclick="download()">CSV ↓</button></div>
 <div class="scroll"><table><thead><tr>${[t('市场','Market'),L('score'),L('imports'),L('pc'),L('growth'),L('internet'),L(extra),t('进口趋势','Import trend')].map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${list.slice(offset,offset+10).map((c,i)=>`<tr><td><small>${offset+i+1}　</small><button class="simple" onclick="pick('${c.iso}');window.scrollTo(0,0)">${N(c)}</button>　<small>${c.iso}</small></td><td><span class="score"><i style="width:${c.score||0}%"></i></span>${fmt(c.score)}</td>${['imports','pc','growth','internet',extra].map(k=>`<td>${unit(val(c,k),k)}</td>`).join('')}<td>${spark(c.v.imports.slice(0,D.years.indexOf(year)+1),true)}</td></tr>`).join('')}</tbody></table></div><div class="flex panelhead"><small>${t('仅展示排序指标有值的市场。2025 年评分可沿用上年互联网使用率。','Only observed markets. 2025 scores may use prior-year internet use.')}</small><button class="end" ${offset?'':'disabled'} onclick="offset-=10;ranking()">←</button>${offset/10+1} / ${Math.max(1,Math.ceil(list.length/10))}<button ${offset+10>=list.length?'disabled':''} onclick="offset+=10;ranking()">→</button></div></section>`
}
function adjust(w=weights){
 modal(`<h2>${t('评分权重','Scoring weights')}</h2><p>${t('按总权重归一化。通胀绝对值越小越好，其余指标越高越好。','Weights are normalized. Lower absolute inflation and higher other values score better.')}</p><div class="two gap">${keys.map((k,i)=>`<label>${L(k)}　<b>${w[i]}</b><input type="range" min="0" max="50" value="${w[i]}" oninput="this.previousElementSibling.textContent=this.value"></label>`).join('')}</div><button onclick="adjust(defaultW)">${t('恢复默认','Reset')}</button> <button class="cta" onclick="applyWeights()">${t('重新评分','Recalculate')}</button>`)
}
function applyWeights(){
 const a=[...$('dialogbody').querySelectorAll('input')].map(el=>+el.value)
 if(!a.some(Boolean))return alert(t('至少保留一项权重','Set at least one positive weight'))
 weights=a;score();offset=0;$('modal').close();render()
}
const bar=x=>`<div class="bar"><i style="width:${x}%"></i></div>`
function matrix(ids,edit=false){
 return `<div class="scroll"><table><thead><tr><th>${year}</th>${ids.map(id=>`<th>${N(get(id))} ${edit&&ids.length>1?`<button class="simple" onclick="cart.splice(cart.indexOf('${id}'),1);render()">×</button>`:''}</th>`).join('')}</tr></thead><tbody>${Object.keys(labels).map(k=>`<tr><td>${L(k)}</td>${ids.map(id=>`<td>${unit(val(get(id),k),k)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
}
function compare(){
 $('content').innerHTML=`<section class="grid gap">${cart.map(id=>{let c=get(id);return `<div class="card pad"><span class="badge">${id} · ${fmt(c.score)}</span><h2 class="gap">${N(c)}</h2><p>${L('imports')} · ${unit(val(c,'imports'),'imports')}</p>${spark(c.v.imports.slice(0,year-2018))}<button class="simple" onclick="iso='${id}';go(2)">${t('查看商品','Inspect products')} →</button></div>`}).join('')}</section><section class="card"><div class="flex panelhead"><h2>${t('关键指标','Key indicators')}</h2><button class="end" onclick="search(true)" ${cart.length>=4?'disabled':''}>＋ ${t('添加市场','Add market')}</button></div>${matrix(cart,true)}</section>
 <section class="card gap"><div class="panelhead flex"><h2>${stamp(period)} · ${t('品类对比','Category comparison')}</h2>${N(T.products[product])}</div>
 <div class="scroll"><table><thead><tr><th>HS ${T.products[product].id}</th>${cart.map(id=>`<th>${N(get(id))}</th>`).join('')}</tr></thead><tbody>${comparisonStats(cart[0],T.products[product]).map(([l],i)=>`<tr><td>${l}</td>${cart.map(id=>`<td>${comparisonStats(id,T.products[product])[i][1]}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`
}
function detail(){
 let c=get(iso)
 modal(`<h2>${N(c)} · ${year}</h2><p>${reg(c)} / ${L('score')} ${fmt(c.score)}</p><div class="grid gap">${Object.keys(c.v).map(k=>`<div class="block"><small>${L(k)}</small><strong>${unit(val(c,k),k)}</strong>${spark(c.v[k].slice(0,year-2018))}<small>2019 — ${year}</small></div>`).join('')}</div>`)
}
const ratio=(a,b)=>num(a)&&b>0?a/b*100:null
function productStats(id,p){
 let v=p.values[id],g=ratio(v,p.previous[id])
 return [[t('进口额','Imports'),cash(v)],[t('同比变化','YoY change'),pc(num(g)?g-100:null)],[t('来自中国的份额','China share'),pc(ratio(p.china[id],v))],[t('来源集中度','Supplier HHI'),fmt(p.hhi[id],0)]]
}
const tiles=a=>`<div class="grid gap">${a.map(([l,v])=>`<div class="block"><small>${l}</small><strong>${v}</strong></div>`).join('')}</div>`
const fields=[['单价 USD','Unit price USD'],['生产成本 USD','Unit cost USD'],['单件运费 USD','Freight per unit USD'],['关税 %','Duty %'],['渠道费 %','Channel fee %'],['单件获客成本 USD','Acquisition per unit USD'],['销量','Units sold'],['固定支出 USD','Fixed costs USD'],['本币兑美元价值变动 %','Local currency value change %']]
let inputs=[49,14,5,8,15,6,2500,18000,0]
function model(shock=inputs[8]){
 const [price,cost,ship,duty,fee,cac,q,fixed]=inputs,sales=price*(1+shock/100),m=sales*(1-fee/100)-(cost+ship)*(1+duty/100)-cac
 return {m,profit:m*q-fixed,be:m>0?Math.ceil(fixed/m):null,sales:sales*q}
}
function outputs(){
 const a=model()
 return [[t('销售额','Revenue'),cash(a.sales)],[t('单件贡献','Unit contribution'),'$'+fmt(a.m,2)],[t('盈亏平衡销量','Break-even units'),num(a.be)?fmt(a.be):t('无法达到','Unreachable')],[t('经营利润','Operating profit'),'$'+fmt(a.profit,2)]]
}
function simulate(c){
 const fx=val(c,'fx')
 $('content').innerHTML=`<div class="two"><section class="card pad"><h2>${N(c)}　/　${N(T.products[product])}</h2><p>${t('示例假设，非实测成本。按成本加运费计关税，渠道费按收入计。未计退货、增值税和所得税。','Illustrative assumptions. Duty applies to cost plus freight and fees to sales. Excludes returns, VAT and income tax.')}</p><div class="grid gap">${fields.map((l,i)=>`<label class="field">${t(...l)}<input type="number" required min="${i===8?-100:0}" max="${i===4?100:1e10}" step="${i===6?1:'any'}" value="${inputs[i]}" oninput="refreshModel()"></label>`).join('')}</div></section><div><section id="out" class="card pad dark"></section><section class="card pad gap"><h2>${t('汇率压力测试','FX sensitivity')}</h2><p>${year} · ${L('fx')} ${fmt(fx,4)} · ${t('年均参考汇率。固定当地售价，美元成本不变。','Annual reference rate. Local price and USD costs held constant.')}</p><div id="stress"></div></section></div></div>`
 $('content').insertAdjacentHTML('beforeend','<section class="card pad gap" id="heat"></section>')
 refreshModel()
}
function refreshModel(){
 let nodes=[...document.querySelectorAll('.field input')]
 let bad=nodes.some(x=>!x.validity.valid)
 $('toolbar').querySelector('.cta').disabled=bad
 if(bad){$('heat').innerHTML='';$('stress').innerHTML='';$('out').textContent=t('请检查输入范围','Review input ranges');return}
 inputs=nodes.map(x=>+x.value);heatmap()
 $('out').innerHTML=`<small>${t('单期测算 · 假设仅在本次页面有效','Estimate · assumptions last until reload')}</small>${tiles(outputs())}`
 let fx=val(get(iso),'fx')
 $('stress').innerHTML=`<p>${t('基准单价（本币）','Base unit price (LCU)')} ${num(fx)?fmt(inputs[0]*fx,2):'—'}</p>`+[-20,-10,0,10,20].map(s=>`<div class="flex gap">${pc(s)}<span class="end ${model(s).profit<0?'neg':'pos'}">$${fmt(model(s).profit,2)}</span></div>`).join('')
}
function brief(){
 let p=T.products[product],ids=page===1?cart:[iso]
 modal(`<div class="label">MERIDIAN　/　GLOBAL MARKET INTELLIGENCE</div><h2>${ids.map(i=>N(get(i))).join(' · ')}</h2>${matrix(ids)}
 <h3 class="gap">${stamp(period)} · ${source(period)}　/　HS ${p.id} · ${N(p)}</h3>${ids.map(id=>`<p><b>${N(get(id))}</b>　${stats(id,p).map(x=>x.join(' ')).join(' · ')}</p>`).join('')}
 ${page===3?`<h3 class="gap">${t('模拟情景 · 非预测','Illustrative scenario')}</h3><p>${fields.map((l,i)=>t(...l)+' '+inputs[i]).join(' · ')}</p><b>${outputs().map(x=>x.join(' ')).join(' · ')}</b>`:''}
 <p>${year===2025?t('2025 年评分可沿用 2024 年互联网使用率。','2025 scores may use 2024 internet use.'):''}</p><p>${t('相对权重','Relative weights')} · ${keys.map((k,i)=>L(k)+' '+weights[i]).join(' / ')}</p><p>World Bank WDI · ${D.asOf} / UN Comtrade / CEPII BACI ${T.release} · USD FOB</p><button class="cta gap" onclick="window.print()">${t('打印或另存 PDF','Print or save PDF')}</button>`)
}
function sources(){
 modal(`<h2>${t('方法与数据来源','Methods & sources')}</h2>
 <h3 class="gap">01　/　<a href="https://databank.worldbank.org/source/world-development-indicators" target="_blank">World Bank WDI ↗</a> · ${D.asOf}</h3>
 <p>${t('2019–2025 年度快照，金额为当年美元。默认 2025 年。仅评分时允许用 2024 年互联网使用率补足 2025 年缺失值，原始指标保持空白。仅对八项指标齐全的经济体计算全球百分位，并列取中位次，按归一化权重求和。通胀按绝对值从高到低排列。年份间样本不同，评分仅作筛选参考。','2019–2025 snapshot, current USD. 2025 scores use 2024 internet use only where 2025 is unavailable. Raw indicators retain gaps. Global percentiles use midranks across complete cases on eight indicators, combined by normalized weights. Smaller absolute inflation scores higher. Samples vary by year. Use scores for screening only.')}</p>
 <details class="gap"><summary>${t('指标定义与编码','Indicator definitions')}</summary>${Object.entries(D.indicators).map(([k,id])=>`<p><a href="https://data.worldbank.org/indicator/${id}" target="_blank">${L(k)} · ${id}</a></p>`).join('')}</details>
 <h3>02　/　<a href="https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37" target="_blank">CEPII BACI ↗</a> · ${T.release}</h3><p>${T.reference} · HS 2022 · 2023–24 · ${t('65 种商品。按来源国加总，进口额按美元离岸价计。与世界银行商品总进口口径有差异。缺值用横线表示。','65 product groups. Imports summed by origin in FOB USD. Valuation differs from WDI merchandise totals. Dashes indicate unavailable values.')}</p>
 <h3 class="gap"><a href="https://comtrade.un.org/en/api-docs" target="_blank">UN Comtrade ↗</a> · HS</h3><p>${t('2025 年与 2026 年单月进口额采用各报告地从全球进口的 primaryValue（美元，通常为到岸价）。同比仅用联合国同源基期。各期覆盖不同，缺报不等于零，勿直接与 BACI 计算增速。HHI 为供应地百分比份额平方和，最高 10000。','2025 annual and 2026 monthly imports use reporter primaryValue from the world, in USD, generally CIF. YoY uses the same UN series. Coverage varies. Do not calculate growth across BACI and UN values. Origin HHI sums squared percentage shares, up to 10,000.')}</p><h3 class="gap">03　/　<a href="https://www.naturalearthdata.com/" target="_blank">Natural Earth ↗</a> · 1:50m</h3><p>${t('地图仅作示意。小型经济体可用名称或代码检索。','Illustrative boundaries. Use search for small economies.')}</p>`)
}
function download(){
 let ks=Object.keys(labels),rows=[[t('市场','Market'),'ISO',t('年度','Year'),...ks.map(L)],...C.filter(c=>(!region||region===c.region)&&num(val(c,rankkey))).sort((a,b)=>val(b,rankkey)-val(a,rankkey)).map(c=>[N(c),c.iso,year,...ks.map(k=>val(c,k))])]
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(x=>`"${String(x??'').replaceAll('"','""')}"`).join(',')).join('\r\n')],{type:'text/csv'}));a.download=`Meridian-${year}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
Promise.all(['data','trade','world','latest'].map(k=>fetch(k+'.json').then(r=>r.json()))).then(data=>{
 ;[D,T,M,U]=data;period=params.get("period")||"2025";C=D.countries
 if(get(params.get('market')))iso=params.get('market')
 if(D.years.includes(+params.get('year')))year=+params.get('year')
 if([0,1,2,3].includes(+params.get('view')))page=+params.get('view')
 product=Math.max(0,T.products.findIndex(x=>x.id===params.get('hs')))
 const ids=[...new Set((params.get('compare')||'').split(',').filter(get))].slice(0,4)
 if(ids.length)cart=ids
 const w=(params.get('weights')||'').split(',').map(Number)
 if(w.length===8&&w.every(v=>Number.isInteger(v)&&v>=0&&v<=50)&&w.some(Boolean))weights=w
 globe=window.createGlobe($('globe'),M,{select:pick,hover:(id,x,y)=>{
 let el=$('tip'),c=get(id);el.hidden=!c
 if(c){el.textContent=N(c)+' · '+(metric==='hs'?cash(mapVal(c)):unit(mapVal(c),metric));el.style.left=Math.max(0,Math.min(x+8,$('earth').clientWidth-el.offsetWidth))+'px';el.style.top=Math.max(0,y-42)+'px'}
 }})
 score();render()
}).catch(e=>{$('profile').textContent='数据加载失败，请刷新页面 / Reload to retry';console.error(e)})




