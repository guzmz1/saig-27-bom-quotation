function project(isNew=false){
 const t=isNew?{title:'',client:'',date:new Date().toLocaleDateString('sv-SE'),standard:6,vendor:''}:q
 modal(isNew?'新建项目':'编辑项目',input('项目名称',t.title)+input('客户',t.client)+input('报价单位（可选）',t.vendor,'')+input('日期',t.date,'required type=date')+input('基准税率 (%)',t.standard,'type=number required min=0 max=100 step=0.01')+(isNew?'<label>初始内容<select name=x><option>空白报价</option><option>使用示例清单</option><option>复制当前项目</option></select></label>':''),'保存',a=>{
 let [title,client,vendor,date,standard,kind]=a
 let data={title,client,vendor,date,standard}
 if(!isNew)return change(()=>Object.assign(q,data))
 let x=kind==='复制当前项目'?clone(q):fresh()
 if(kind==='空白报价'){x.items=[];x.base=[]}
 create({...x,...data,rate:standard})
 })
}
function library(){
 modal('我的项目',btn('plus-lg','新建项目','project(true)','primary wide')+projects.map((p,i)=>`<div class="line sep"><button class="item ${i===current?'selected':''}" onclick="switchTo(${i})">${esc(p.data.title)}${i===current?' · 当前':''}<small>${p.data.items.length} 项　¥${fmt(calc(p.data).total)}　${esc(p.time)}</small></button>${projects.length>1?btn('trash3','','discard('+i+')','plain','删除项目'):''}</div>`).join('')+btn('download','备份全部项目','backup()','wide')+btn('upload','从备份追加项目','pick(true)','wide'))
}
function discard(i){modal('删除项目','<p>「'+esc(projects[i].data.title)+'」及其历史版本会从本机删除，无法撤销。</p>','确认删除',()=>{projects.splice(i,1);switchTo(i<current?current-1:Math.min(projects.length-1,current))})}
function snapshot(label){let v=active().versions;v.unshift({label,time:stamp(),data:clone(q)});v.splice(15);save()}
function versions(){modal('版本记录','<p>每个项目保留最近 15 个快照，本次编辑还可撤销 40 步。</p>'+btn('plus-lg','保存当前快照','saveVersion()','wide primary')+active().versions.map((v,i)=>`<div class="line sep"><div>${esc(v.label)} · ¥${fmt(calc(v.data).total)}<br><small>${esc(v.time)}</small></div>${btn('arrow-counterclockwise','还原','restore('+i+')')}</div>`).join(''))}
function saveVersion(){modal('保存版本',input('版本名称','报价 V'+(active().versions.length+1)),'保存',a=>{snapshot(a[0]);toast('已保存版本')})}
function restore(i){let t=clone(active().versions[i].data);modal('还原报价','<p>将还原到 ¥'+fmt(calc(t).total)+'，还原前自动保存快照。</p>','还原',()=>{snapshot('还原前');change(()=>{q=t;query='';onlyBad=false;ref=false})})}
function settings(){modal('偏好设置','<label>外观<select name=x>'+[['auto','跟随系统'],['light','浅色'],['dark','深色']].map(([k,t])=>`<option value="${k}" ${mode===k?'selected':''}>${t}</option>`).join('')+'</select></label><p>报价在当前浏览器本机保存。移动文件、更换浏览器或清理浏览器数据前，请先备份。</p>'+btn('download','备份全部项目','backup()','wide')+btn('upload','从备份追加项目','pick(true)','wide'),'应用',a=>{mode=a[0];render()})}
function download(bytes,name,type='application/octet-stream'){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
}
function backup(){download(JSON.stringify({format:'DS27',projects}),'点算项目备份.json','application/json')}
function downloadReport(){let c=calc();download('\uFEFF'+[q.title+' 核验报告',q.client+' '+q.date,'未税 ¥'+fmt(c.sum)+' 税额 ¥'+fmt(c.tax)+' 含税 ¥'+fmt(c.total),c.upper,'原单大写 '+(q.upper||'未提供'),c.issues.length+' 处待核对',...c.issues.map(e=>e.msg+' '+e.desc),...q.notes].join('\r\n'),'核验报告.txt','text/plain')}
function pick(backupOnly=false){
 if(backupOnly===true){$('#file').accept='.json';$('#file').click();return}
 modal('导入报价','<p>支持 .xlsx 或 UTF-8 CSV，首张表须包含点位、物料、位置、单位、数量、单价。按面积计价另需宽、高。可用当前报价导出 Excel 模板。</p><p>如需核验，先在“点位与价格表”准备独立基准，再导入报价。导入前自动保留快照。</p>'+btn('upload','选择报价单','selectSheet(false)','wide primary')+btn('boxes','选择基准表','selectSheet(true)','wide')+btn('download','下载示例模板','workbook(true)','wide'))
}
let importBase=false
function selectSheet(b){importBase=b;$('#file').accept='.xlsx,.csv';$('#file').click()}
function validateBackup(x){
 const text=t=>typeof t==='string',num=t=>text(t)||typeof t==='number'
 if(!x||![x.title,x.date,x.client,x.vendor,x.upper].every(text)||!rateOK(x.standard)||!num(x.rate)||!x.orig||!Object.values(x.orig).every(num)||!x.notes?.every(text))throw Error('备份项目数据不完整')
 for(let arr of [x.items,x.base])if(!Array.isArray(arr)||arr.some(r=>!Array.isArray(r)||r.length<8||!r.slice(0,4).every(text)||!r.slice(4,8).every(num)||!r.slice(8).every(t=>t==null||num(t))))throw Error('无效物料数据')
 calc(x)
}
$('#file').onchange=async function(){
 let file=this.files[0];this.value='';if(!file)return
 try{
 if(file.size>20*1024*1024)throw Error('文件超过 20 MB，请拆分后导入')
 if(/\.json$/i.test(file.name)){
 let {format,projects:list}=JSON.parse(await file.text())
 if(format!=='DS27'||!list?.length)throw Error('请选择点算 Pro JSON 备份')
 for(let p of list){validateBackup(p.data);p.versions.forEach(v=>validateBackup(v.data))}
 modal('恢复本机备份','<p>将追加 '+list.length+' 个项目，保留现有项目。</p>','确定追加',()=>{projects=list.concat(projects);switchTo(0)})
 return
 }
 let lines=[]
 if(/\.xlsx$/i.test(file.name)){
 let book=new ExcelJS.Workbook();await book.xlsx.load(await file.arrayBuffer())
 let sheet=book.worksheets[0]
 if(sheet.rowCount>3000||sheet.columnCount>100)throw Error('请将首张工作表控制在 3000 行、100 列以内')
 sheet.eachRow(r=>{let cells=[];r.eachCell((cell,col)=>{
 if(cell.isMerged && cell.master.address!==cell.address)return
 let v=cell.value
 if(cell.formula){v=cell.result??cell.value.result;if(v==null)throw Error('请先在 Excel 中重算并保存，或将公式粘贴为值')}
 else if(typeof v==='object')v=cell.text
 if(typeof v==='number'&&cell.numFmt?.includes('%'))v=D(v).times(100).toFixed()+'%'
 cells[col-1]=String(v??'').trim()
 });lines.push(cells)})
 }else if(/\.csv$/i.test(file.name)){
 let parsed=Papa.parse(await file.text(),{skipEmptyLines:'greedy',delimitersToGuess:[',','\t',';']})
 if(parsed.errors.length)throw Error('CSV 格式异常，请检查分隔符或引号')
 lines=parsed.data
 }else throw Error('请选择 XLSX、CSV 或备份文件')
 parseRows(lines,importBase)
 }catch(e){modal('未能导入','<p>'+esc(e.message)+'</p>')}
}
function parseRows(lines,base){
 let clean=t=>String(t||'').replace(/\s|[（(].*?[）)]/g,'')
 let h=lines.findIndex(l=>l.some(v=>['点位','编号','点位编号'].includes(clean(v)))&&l.some(v=>clean(v)==='数量'))
 if(h<0)throw Error('未识别表头，请使用示例模板')
 let names=lines[h].map(clean)
 let indices=['点位|编号|点位编号','物料|物料名称|名称','位置|区域','单位','宽|宽度','高|高度','数量','单价|未税单价','总面积|面积','小计|金额|未税小计'].map(alias=>names.findIndex(n=>alias.split('|').includes(n)))
 for(let k of [0,1,2,3,6,7])if(indices[k]<0)throw Error('缺少列 '+fields[k])
 let rows=[],orig={},upper='',rate=q.rate,end=false
 for(let line of lines.slice(h+1)){
 let label=clean(line[0]),answer=String(line.slice(1).find(t=>t!=null&&t!=='')??'').trim()
 if(['未税合计','税率','税额','含税总额','人民币大写','原单大写','核验','含税合计'].includes(label)){
 end=true
 if(label==='税率')rate=answer.replace('%','')
 if(label==='人民币大写'||label==='原单大写'&&answer&&answer!=='未提供')upper=answer
 if(label==='税额')orig.tax=answer
 if(label==='未税合计')orig.sum=answer
 if(['含税合计','含税总额'].includes(label))orig.total=answer
 continue
 }
 if(end||!line.some(t=>t))continue
 let r=indices.map(j=>String(line[j]??'').trim())
 if(!r.slice(0,4).every(Boolean))throw Error('第 '+(rows.length+1)+' 项点位、物料、位置或单位为空')
 if(['m2','m²','平方米','平米'].includes(r[3].toLowerCase()))r[3]='㎡'
 if(r[3]!=='㎡')r[4]=r[5]=1
 if(base&&(!amount(r)||rows.some(v=>v[0]===r[0])))throw Error('基准数据无效或编号重复：'+r[0])
 rows.push(base?r.slice(0,8):r)
 }
 if(!rows.length||rows.length>2000)throw Error('请导入 1 至 2000 行物料')
 modal('确认导入'+(base?'基准表':'报价单'),`<p>将替换本项目的${base?'点位与价格表':'报价明细和原单核对值'}，共 ${rows.length} 项。另一张表保持原样。</p>${rows.slice(0,4).map(r=>'<div class="line sep">'+esc(r[0]+' '+r[1])+'<b>¥'+fmt(amount(r))+'</b></div>').join('')}`,'确认导入',()=>{snapshot('导入前');change(()=>{ref=base;onlyBad=false;query='';if(base)q.base=rows;else Object.assign(q,{items:rows,rate,orig,upper})})})
}
