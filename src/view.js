function render(){
 clearTimeout(timer);$("#toast").textContent=""
 $('nav').innerHTML=`<div class=brand>${ic('layers-fill')}点算 <b>PRO</b></div>
 ${btn('file-earmark-spreadsheet','报价工作台','go(false)','tab active hide')}
 ${btn('folder2-open','我的项目','library()','tab')}
 ${btn('clock-history','版本记录','versions()','tab')}
 <small class="push flex">${ic('shield-check')}<span id=save></span></small>
 ${btn('gear','','settings()','plain','偏好设置')}
 <div class="appearance" role="group" aria-label="外观模式">
 <button type="button" data-theme="light" aria-label="浅色模式" title="浅色模式" onclick="setMode('light')">${ic('sun')}<span>浅色</span></button>
 <button type="button" data-theme="dark" aria-label="深色模式" title="深色模式" onclick="setMode('dark')">${ic('moon-stars')}<span>深色</span></button>
 </div>`
 theme()
 $('main').innerHTML=`<div class="intro line"><div class=identity><div class=flex><h1>${esc(q.title)}</h1>${btn('pencil','','project()','plain','编辑项目')}</div><div class="flex mut">${ic('building')}${esc(q.client)} <span> / </span>${ic('calendar3')}${esc(q.date)}</div></div>
 <div class=actions>${btn('lightning-charge','查错演示','demo()') }${btn('box-arrow-in-down','导入','pick()') }${btn('download','导出报价','output()','primary')}</div></div>
 <div class=layout><section id=sheet>
 <div class="line tabs"><div class=flex>${btn('table','报价明细','go(false)','tab '+(!ref?'active':''))}${btn('boxes','点位与价格表','go(true)','tab '+(ref?'active':''))}</div><div class="flex mini">${btn('arrow-counterclockwise','','travel(false)','plain','撤销') }${btn('arrow-clockwise','','travel(true)','plain','重做')}</div></div>
 <div class="line tools"><div class=search>${ic('search')}<input aria-label="搜索物料" placeholder="搜索点位、物料或区域" value="${esc(query)}" oninput="query=this.value;filterRows()"></div>
 ${ref?'<small class=hide>基准税率 '+esc(q.standard)+'%</small>':btn('funnel','仅异常','filterBad()',onlyBad?'chosen':'plain')}
 ${btn('plus-lg',ref?'新增点位':'添加物料','edit(-1)','primary push')}</div>
 <table><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${activeRows().map(rowHTML).join('')}</tbody></table>
 <div id=empty hidden>没有匹配的物料</div>
 <div class="line bar"><small id=count></small><small class=hide>${ref?'本表作为核验基准，独立于报价明细':'单价未含税　·　点击名称编辑，支持粘贴多行数字'}</small></div>
 </section>
 <aside><section id=summary><div class=scene><div>含税总额 <small> / CNY</small></div><div class=money id=total></div><small id=upper></small></div>
 <div class=pad><div class=line><span class=mut>未税合计</span><b id=sum></b></div>
 <div class=line><span class=mut>税额</span><div class=flex><input id=rate aria-label="税率" inputmode=decimal value="${esc(q.rate)}" oninput="touch(this);q.rate=this.value;refresh()" onblur="this.dirty=false"> %　<b id=tax></b></div></div>
 <button class=mlEntry onclick="showModel()"><span class=flex>${ic('cpu')}AI 单价分析</span><small id=modelCount></small>${ic('chevron-right')}</button>
 <div class="line sep"><small id=compare></small>${btn('pencil','原单核对','original()','plain')}</div></div></section>
 <section id=checks class=pad></section><section id=chart class=pad></section></aside></div>
 <footer>点算 Pro 2.0　 ·　 本机离线核算　 ·　 配图由 AI 生成</footer>`
 $('#dock').innerHTML=btn('table','明细','jump("sheet")')+btn('shield-check','核验','jump("checks")')+btn('pie-chart','分布','jump("chart")')+'<button class=primary onclick="output()" id=quick></button>'
 refresh()
}
function rowHTML(r,i){
 return `<tr id="r${i}"><td><span class=code>${esc(r[0])}</span></td>
 <td><button class=item onclick="edit(${i})">${esc(r[1])}<small>${esc(r[2])} · ${esc(r[3])} <span id="a${i}"></span></small></button></td>
 ${[4,5,6,7].map(k=>`<td data-l="${heads[k-2]}">${k<6&&r[3]!=='㎡'?'—':`<input id="c${i}-${k}" aria-label="${esc(r[0])+fields[k]}" inputmode=decimal value="${esc(r[k])}" onfocus="this.select()" onblur="this.dirty=false" onpaste="pasteGrid(event,${i},${k})" onkeydown="nextCell(event,${i},${k})" oninput="touch(this);activeRows()[${i}][${k}]=this.value.trim();refresh()">`}</td>`).join('')}
 <td data-l="小计"><b id="m${i}"></b></td><td>${btn('three-dots','','rowMenu('+i+')','plain','行操作 '+(i+1))}</td></tr>`
}
function touch(el){if(!el.dirty){cache();el.dirty=true}}
function nextCell(e,i,k){if(e.key==='Enter'){e.preventDefault();let n=i+1;while(n<activeRows().length){let c=$('#c'+n+'-'+k);if(c&&c.offsetWidth){c.focus();return}n++}e.target.blur()}}
function pasteGrid(ev,i,k){
 let text=ev.clipboardData.getData('text/plain').trimEnd()
 if(!/[\t\n]/.test(text))return
 ev.preventDefault();let block=text.split(/\r?\n/).map(s=>s.split('\t'))
 if(query||onlyBad||block.length+i>activeRows().length||block.some(t=>t.length+k>8))return toast('请清除筛选，确认粘贴范围在宽、高、数量和单价内')
 change(()=>block.forEach((t,n)=>t.forEach((v,m)=>{let r=activeRows()[i+n];if(k+m>=6||r[3]==='㎡')r[k+m]=v.trim()})))
}
function jump(id){$('#'+id).scrollIntoView({behavior:'smooth',block:'start'})}
function go(r){ref=r;query='';onlyBad=false;render()}
function filterBad(){onlyBad=!onlyBad;render()}
function filterRows(c=calc()){
 let count=0
 activeRows().forEach((r,i)=>{let show=(!onlyBad||c.bad.has(i))&&r.slice(0,3).join(' ').toLowerCase().includes(query.toLowerCase().trim());$('#r'+i).hidden=!show;if(show)count++})
 $('#count').textContent='显示 '+count+' / '+activeRows().length+' 项'
 $('#empty').hidden=!!count
}
function refresh(){
 let c=calc()
 save()
 $('.mini button').disabled=!historyList.length;$('.mini button:last-child').disabled=!future.length
 activeRows().forEach((r,i)=>{
 let a=amount(r)
 $('#m'+i).textContent=fmt(a);$('#a'+i).textContent=r[3]==='㎡'&&a?' · '+area(r).times(r[6]).toFixed()+'㎡':''
 $('#r'+i).classList.toggle('flag',!a||(!ref?c.bad.has(i):c.issues.some(e=>e.i===-2&&e.b===i)))
 for(let k=4;k<=7;k++){let cell=$('#c'+i+'-'+k);if(cell){let err=!ref&&c.issues.find(e=>e.i===i&&e.k===k);cell.classList.toggle('bad',!!err||!valid(r[k],k));cell.title=err?err.desc:''}}
 })
 filterRows(c)
 for(let k of ['sum','total','tax'])$('#'+k).textContent='¥ '+fmt(c[k])
 $('#total').classList.toggle('large',fmt(c.total).length>10)
 $('#rate').classList.toggle('bad',c.issues.some(e=>e.k===10))
 $('#upper').textContent=c.upper
 $('#compare').textContent=c.issues.some(e=>e.k===11)?'原单存在差异':c.invalid?'等待有效数值':q.upper?'原单大写一致':'大写自动生成'
 modelBadge()
 $('#quick').textContent='导出 ¥'+fmt(c.total)
 $('#checks').innerHTML=`<div class=line><h2>${ic('shield-check')}核验中心</h2><b class="${c.issues.length?'danger':'ok'}">${c.issues.length?c.issues.length+' 处待核对':'核验通过'}</b></div>`+
 (c.issues.length?`<div class=errorList>${c.issues.slice(0,60).map((e,n)=>btn('exclamation-triangle-fill','<span>'+esc(e.msg)+'</span>'+ic('chevron-right'),'detail('+n+')','bad err','查看差异 '+(n+1))).join('')}</div>`+(c.issues.some(e=>e.fix)?btn('magic','一键修复','fixAll()','wide primary'):'')
 :`<div class=checklist>${['点位齐全，无重复','规格、数量及单价一致','税率与基准一致',q.upper?'已校验原单大写':'已生成大写，未提供原单大写'].map(t=>'<div class=flex>'+ic('check-circle-fill')+t+'</div>').join('')}</div>`)+btn('clipboard-check','查看核验报告','report()','wide')
 const colors=['#345af4','#20ab9b','#f39843','#946bf5','#d98bd6','#80afd6']
 let acc=0,segments=[],legend=''
 if(c.sum?.gt(0)){
 let a=[...c.cost].sort((a,b)=>b[1].cmp(a[1]))
 if(a.length>6)a.splice(5,a.length-5,['其他区域',a.slice(5).reduce((s,v)=>s.plus(v[1]),D(0))])
 a.forEach(([t,n],i)=>{let pct=n.div(c.sum).times(100).toNumber();segments.push(colors[i]+' '+acc+'% '+(acc+=pct)+'%');legend+=`<div class=line title="¥${fmt(n)}"><i style="background:${colors[i]}"></i><span>${esc(t)}</span><b>${pct.toFixed(1)}%</b></div>`})
 }
 $('#chart').innerHTML='<h2>'+ic('pie-chart')+'区域费用占比</h2>'+(legend?`<div class="flex plot"><div class=donut style="background:conic-gradient(${segments.join(',')})"></div><div class=legend>${legend}</div></div>`:'<p>暂无有效金额</p>')
}
function setMode(value){mode=value;theme();save()}
function rowMenu(i){
 modal(esc(activeRows()[i][1]),btn('pencil','编辑明细','edit('+i+')','wide')+btn('copy','复制为新点位','duplicate('+i+')','wide')+btn('trash3','删除此行','removeRow('+i+')','wide danger'))
}
function duplicate(i){let r=clone(activeRows()[i].slice(0,8));r[0]='';edit(-1,r)}
function detail(n){
 let e=calc().issues[n]
 modal(esc(e.msg),`<p>${esc(e.desc||'请核实点位信息，手动调整。')}</p>${btn('pencil','查看并编辑','locate('+n+')','wide') }${btn('chat-left-text','保留并备注','note('+n+')','wide')}`,e.fix?'应用修复':null,()=>change(e.fix))
}
function note(n){let title=calc().issues[n].msg;modal('保留差异',input('原因（仍保留核验提示）',''),'保存备注',a=>change(()=>q.notes.push(title+' · '+a[0])))}
function locate(n){
 let e=calc().issues[n]
 if(e.k===11)return original()
 if(e.k===10){dlg.close();$('#rate').focus();return}
 go(e.i===-2)
 if(e.i===-2)return edit(e.b)
 if(e.i<0)return edit(-1,q.base[e.b])
 edit(e.i)
}
function original(){
 modal('核对原单金额','<p>输入原报价的金额或大写，留空则不比对。当前计算为 '+esc(calc().upper)+'</p>'+input('人民币大写',q.upper,'')+['sum','tax','total'].map((k,i)=>input(['未税合计','税额','含税总额'][i],q.orig[k]??'','inputmode=decimal')).join(''),'核对',a=>change(()=>[q.upper,q.orig.sum,q.orig.tax,q.orig.total]=a))
}
function report(){let c=calc()
 modal('核验报告',`<p>报价 ${q.items.length} 项，基准 ${q.base.length} 项，待核对 ${c.issues.length} 处。</p>${c.issues.map((e,n)=>btn('','<span>'+esc(e.msg)+'<br>'+esc(e.desc)+'</span>','detail('+n+')','bad err','处理差异 '+n)).join('')}<p>逐行四舍五入到分后求和，未税合计 × 税率得到税额，税额四舍五入到分。项目基准税率 ${esc(q.standard)}%。</p><p>系统大写　${esc(c.upper)}<br>原单大写　${esc(q.upper||'未提供')}</p><p>${q.notes.map(esc).join('<br>')}</p>`+btn('pencil','核对原单金额','original()','wide')+btn('download','导出核验报告','downloadReport()','wide'))
}
