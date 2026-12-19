// Exact inference from model/weights.json. No calls to an external service.
const net=JSON.parse(mlAssets['weights.json'])
const results=JSON.parse(mlAssets['metrics.json'])
const epochs=mlAssets['epochs.csv'].trim().split(/\r?\n/).slice(1).map(row=>row.split(',').map(Number))
function priceClass(name,unit,price){
 const idx=net.catalog.findIndex(t=>t[0]===name&&t[1]===unit)
 if(idx<0||!valid(price,7))return null
 const z=(Math.log(Number(price))-net.log_mean)/net.log_std
 const h=net.b1.map((b,j)=>Math.tanh(b+net.W1[idx][j]+z*net.W1[8][j]))
 const logits=net.b2.map((b,j)=>h.reduce((s,x,i)=>s+x*net.W2[i][j],b))
 const exp=logits.map(x=>Math.exp(x-Math.max(...logits)))
 const total=exp.reduce((a,b)=>a+b,0)
 const k=exp.indexOf(Math.max(...exp))
 return {k,label:net.labels[k],scores:exp.map(x=>x/total)}
}
function predicted(){return q.items.map(r=>priceClass(r[1],r[3],r[7]))}
function modelBadge(){
 let scores=predicted(),n=scores.filter(Boolean).length,flagged=scores.filter(x=>x&&x.k!==1).length
 $('#modelCount').textContent=!n?'未匹配':flagged?flagged+' 项需关注':'已评估 '+n+' 项'
 $('#modelCount').classList.toggle('danger',!!flagged)
}
function showModel(){
 const preds=predicted()
 const list=q.items.map((r,i)=>({r,v:preds[i]})).sort((a,b)=>Number(b.v!=null&&b.v.k!==1)-Number(a.v!=null&&a.v.k!==1))
 const preview=list.map(({r,v})=>`<div class="mlRow"><div>${esc(r[0])}　${esc(r[1])}<small>${esc(r[7])} 元 / ${esc(r[3])}</small></div><b class="${v&&v.k!==1?'danger':''}">${v?esc(v.label):'未评估'}</b></div>`).join('')
 modal('AI 单价分析',`<div class=ml><p>按物料名称、单位和单价离线推断。仅覆盖 8 种示例物料，其他物料或无效单价显示为未评估。</p>
 <div class="summary">合成数据训练 · 仅供演示<br><small>结果不代表市场行情，不改变报价、核验结果或修复策略。</small></div>
 ${btn('cpu','查看权重与训练日志','modelTraining()','wide primary')}
 <div class="line mlTitle"><b>报价明细</b><small>评估 ${preds.filter(Boolean).length} / ${preds.length} 项</small></div>
 <div class=mlResults>${preview||'暂无报价明细'}</div></div>`)
 dlg.scrollTop=0
}
function modelTraining(){
 const r=results,n=epochs.length,hi=Math.max(...epochs.flatMap(e=>[e[2],e[4]]))*1.05
 const line=k=>epochs.map((e,i)=>(i*460/(n-1)).toFixed(2)+','+(110-106*e[k]/hi).toFixed(2)).join(' ')
 const markers=(r.selected_epoch-1)*460/(n-1)
 const item=(t,key)=>btn('download',t,'getArtifact("'+key+'")','wide')
 modal('模型权重与训练日志',`<div class=ml>
 <p>单价分类模型 · 9 → 24 → 3 · ${r.parameter_count} 个参数</p>
 <div class=summary>合成测试集准确率 <b>${(r.test_accuracy*100).toFixed(2)}%</b>　${r.correct} / ${r.split.test}<br><small>训练 ${r.split.train} 条　验证 ${r.split.validation} 条　测试 ${r.split.test} 条</small></div>
 <div class="line mlTitle"><b>交叉熵损失</b><small>最低验证损失在第 ${r.selected_epoch} 轮</small></div>
 <div class=flex><small style="color:var(--blue)">训练</small><small class=ok>验证</small></div>
 <svg class=curve viewBox="0 0 460 115" role=img aria-label="训练和验证损失曲线"><path stroke="var(--line)" d="M0 5H460M0 57H460M0 110H460"/><path stroke="var(--mut)" stroke-dasharray="4 4" d="M${markers} 0V110"/><polyline points="${line(2)}" stroke="var(--blue)" fill="none" stroke-width="2"/><polyline points="${line(4)}" stroke="var(--ok)" fill="none" stroke-width="2.5"/></svg>
 <div class="line mut"><span>第 1 轮</span><span>第 ${n} 轮</span></div>
 <div class="pair">${item('权重 JSON','weights.json')}${item('训练日志 LOG','training.log')}${item('逐轮指标 CSV','epochs.csv')}${item('评估 JSON','metrics.json')}</div>
 <details><summary>逐轮记录（UTC）</summary><pre>${esc(mlAssets['training.log'])}</pre></details>
 ${btn('','返回单价分析','showModel()','wide')}</div>`)
 dlg.scrollTop=0
}
function getArtifact(k){download(mlAssets[k],k,k.endsWith('.json')?'application/json':'text/plain;charset=utf-8')}
