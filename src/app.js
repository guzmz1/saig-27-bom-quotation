const $=s=>document.querySelector(s), D=Decimal, esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
D.set({precision:40})
const clone=x=>JSON.parse(JSON.stringify(x)),key='diansuan-pro27',fields=['点位编号','物料名称','位置','单位','宽度','高度','数量','单价'],heads=['点位','物料名称 / 位置','宽 (m)','高 (m)','数量','单价 (¥)','小计 (¥)','']
const rows=[
['A01','主舞台背景板','主会场','㎡',8,4,1,135],
['A02','舞台地毯','主会场','㎡',8,5,1,32],
['B01','签到背景墙','签到区','㎡',5,2.5,1,120],
['B02','签到桌布','签到区','套',1,1,2,85],
['C01','导视立牌','入口通道','块',1,1,6,160],
['C02','桁架门头','入口通道','㎡',6,1.5,1,185],
['D01','展位楣板','市集区','㎡',3,0.4,12,65],
['D02','折叠桌椅','市集区','套',1,1,12,95]]
const fresh=()=>({title:'SAIG 创新市集 · 现场布置',client:'江岸区蜂鸟创意',date:'2026-12-19',rate:6,standard:6,notes:[],orig:{},vendor:"",base:clone(rows),items:clone(rows),upper:''})
const activeRows=()=>ref?q.base:q.items,dlg=$('dialog'),ic=i=>icons[i]||'',btn=(i,t,a,c='',tip=t)=>'<button type=button class="'+c+'" title="'+tip+'" aria-label="'+tip+'" onclick="'+esc(a)+'">'+ic(i)+t+'</button>'
function toast(t){$('#toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',2600)}
const valid=(v,k)=>/^\d{1,7}(\.\d{1,2})?$/.test(v)&&+v>0&&(k!==6||Number.isInteger(+v))
const area=r=>r[3]==='㎡'?D(r[4]).times(r[5]):D(1)
const amount=r=>[4,5,6,7].every(k=>valid(r[k],k))?area(r).times(r[6]).times(r[7]).toDP(2):null
const fmt=n=>n==null?'—':n.toFixed(2).replace(/\B(?=(\d{3})+\.)/g,',')
function modal(title,html,action,fn){
dlg.innerHTML='<form><div class=line><h2>'+title+'</h2>'+btn('x-lg','','dlg.close()','plain','关闭')+'</div>'+html+'<div class="flex end">'+btn('','关闭','dlg.close()')+(action?'<button class=primary>'+action+'</button>':'')+'</div></form>'
dlg.querySelector('form').onsubmit=e=>{e.preventDefault();let a=[...new FormData(e.target).values()].map(x=>x.trim());if(fn&&fn(a)===false)return;dlg.close()};dlg.showModal()
}
const input=(t,v,opt='required pattern=".*\\S.*"')=>'<label>'+t+'<input name=x maxlength=120 '+opt+' value="'+esc(v)+'"></label>'
function edit(i,source){
let r=source||activeRows()[i]||['','','','㎡',1,1,1,100]
modal((i<0?'新增':'编辑')+(ref?'基准点位':'报价物料'),'<div class=pair>'+input(fields[0],r[0],'required pattern=".*\\S.*"')+input('位置',r[2])+'</div>'+input('物料名称',r[1])+'<label>计价单位<select name=x onchange="unitChange(this.value)">'+[...new Set(['㎡','套','块','个','台','张','项','米',r[3]])].map(u=>'<option '+(r[3]===u?'selected':'')+'>'+esc(u)+'</option>').join('')+'</select></label><div class=pair>'+[4,5,6,7].map(k=>input(fields[k]+(k<6?' (m)':'') ,r[k],'required type=number min="'+(k===6?1:0.01)+'" max=9999999 step="'+(k===6?1:.01)+'"')).join('')+'</div><p class=mut>按平方米计费时，小计 = 宽 × 高 × 数量 × 单价。其他单位按数量计费。</p>'+(i<0?'<label class=flex><input type=checkbox checked style="width:auto;margin:0" name=sync>同步新增到'+(ref?'报价明细':'点位与价格表')+'</label>':''),'保存',a=>{
let [id,p,n,u,w,h,num,price,sync]=a,newRow=[id,n,p,u,u==='㎡'?w:1,u==='㎡'?h:1,num,price],other=ref?q.items:q.base
if(activeRows().some((s,j)=>s[0]===id&&i!==j)){alert('点位编号重复，请使用独立编号');return false}
change(()=>{if(i<0){activeRows().push(newRow);if(sync&&!other.some(s=>s[0]===id))other.push(clone(newRow))}else activeRows()[i]=[...newRow,...r.slice(8)]})
})
unitChange(r[3])
}
function unitChange(u){[3,4].forEach(i=>{let el=dlg.querySelectorAll('input')[i];el.parentElement.style.display=u==='㎡'?'block':'none';if(u!=='㎡')el.value=1})}
function removeRow(i){modal('删除'+(ref?'基准点位':'报价物料'),'<p>'+esc(activeRows()[i][1])+' 将从当前表中移除，另一张表保持不变。</p>','删除',()=>change(()=>activeRows().splice(i,1)))}
function data(){
let c=calc()
return [[q.title,q.client,q.date],['点位','物料','位置','单位','宽(m)','高(m)','总面积(㎡)','数量','单价','小计'],...q.items.map(r=>[...r.slice(0,4),...(r[3]==='㎡'?[r[4],r[5],area(r).times(r[6]).toString()]:['','','']),r[6],r[7],amount(r).toFixed(2)]),['未税合计',c.sum.toFixed(2)],['税率',q.rate+'%'],['税额',c.tax.toFixed(2)],['含税总额',c.total.toFixed(2)],['人民币大写',c.upper],['原单大写',q.upper||'未提供'],['核验',c.issues.length+' 处待核对'],...c.issues.map(e=>[e.msg])]
}
function csv(){
let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+data().map(r=>r.map(x=>'"'+(/^[=+@-]/.test(x)?"'":'')+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='物料报价单.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);dlg.close()
}
