let q=fresh(),ref=false,timer,db,mode='auto',projects=[],current=0,historyList=[],future=[],query='',onlyBad=false
const os=matchMedia('(prefers-color-scheme: dark)'),stamp=()=>new Date().toLocaleString('zh-CN',{hour12:false})
const active=()=>projects[current], newEntry=x=>({data:x,versions:[],time:stamp()})
function status(t){if($('#save'))$('#save').textContent=t}
function save(){
 active().data=q
 let state={projects,current,mode}
 if(!db){try{localStorage.setItem(key,JSON.stringify(state));status('本机保存')}catch{status('未保存，请导出')}return}
 status('正在保存')
 try{let tx=db.transaction('quotes','readwrite')
 tx.objectStore('quotes').put(state,key)
 tx.oncomplete=()=>status('已存本机')
 tx.onabort=()=>status('未保存，请导出')
 }catch{status('未保存，请导出')}
}
async function start(){
 let state
 try{state=await new Promise((ok,no)=>{let req=indexedDB.open(key,1)
 req.onupgradeneeded=()=>req.result.createObjectStore('quotes')
 req.onerror=no;req.onsuccess=()=>{db=req.result;let get=db.transaction('quotes').objectStore('quotes').get(key);get.onsuccess=()=>ok(get.result);get.onerror=no}})}catch{}
 if(!state)try{state=JSON.parse(localStorage.getItem(key))}catch{}
 if(state){({projects,current,mode}=state);q=active().data}else projects=[newEntry(q)]
 render()
}
os.onchange=()=>{if(mode==='auto')theme()}
function theme(){
 const dark=mode==='dark'||mode==='auto'&&os.matches
 document.body.classList.toggle('dark',dark)
 document.querySelectorAll('[data-theme]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.theme===(dark?'dark':'light'))))
}
function cache(){historyList.push(clone(q));if(historyList.length>40)historyList.shift();future=[];active().time=stamp()}
function change(fn){cache();fn();render()}
function travel(dir){let a=dir?future:historyList,b=dir?historyList:future;if(!a.length)return;b.push(q);q=a.pop();active().time=stamp();render()}
function switchTo(i){current=i;q=active().data;historyList=[];future=[];ref=false;query='';onlyBad=false;dlg.close();render();scrollTo(0,0)}
function create(x){projects.unshift(newEntry(x));switchTo(0)}
function demo(){let x=fresh();x.title='错漏演示 · 创新市集';x.items[0][4]=9;x.items[2][7]=210;x.items[4][6]=3;x.items.splice(6,1);x.upper='壹万元整';create(x);toast('已建立独立演示项目')}
const rateOK=v=>/^\d{1,3}(\.\d{1,2})?$/.test(v)&&+v<=100
const upperCase=n=>Nzh.toMoney(n.toFixed(2).replace(/\.00$/,'')).replace(/^人民币/,'')
const norm=t=>String(t).replace(/\s/g,'').replace(/^人民币/,'').replace(/圆/g,'元').replace(/[正整]$/,'')
const mismatch=(v,d)=>v!=null&&v!==''&&(!/^\d+(\.\d+)?$/.test(v)||!D(v).eq(d))
function calc(x=q){
 let sum=D(0),invalid=false,issues=[],map=new Map(),seen=new Set(),bad=new Set(),cost=new Map()
 const add=(msg,i=-1,k=-1,fix=null,b=-1,desc='')=>{issues.push({msg,i,k,fix,b,desc});if(i>=0)bad.add(i)}
 x.base.forEach((s,b)=>{
 if(map.has(s[0]))add(s[0]+' 基准编号重复',-2,-1,null,b)
 else map.set(s[0],b)
 if(!amount(s))add(s[0]+' 基准数值无效',-2,-1,null,b)
 })
 x.items.forEach((r,i)=>{
 let id=r[0],b=map.get(id),s=x.base[b],a=amount(r)
 if(seen.has(id))add(id+' 点位重复',i)
 seen.add(id)
 if(!s)add(id+' 未列入点位表',i)
 for(let k=1;k<8;k++){
 let err=k>=4&&!valid(r[k],k)
 if(err||s&&(k<4?r[k]!==s[k]:+r[k]!==+s[k])){
 let delta=''
 if(s&&a&&amount(s)&&k>=4){let t=r.slice();t[k]=s[k];let diff=a.minus(amount(t));delta='仅修正此项，未税金额'+(diff.gte(0)?'减少':'增加')+' ¥'+fmt(diff.abs())}
 add(id+' '+fields[k]+(err?'无效':'不符'),i,k,s&&amount(s)?()=>{r[k]=s[k];if(k===3&&s[k]!=='㎡')r[4]=r[5]=1}:null,b,'当前 '+r[k]+(s?'，基准 '+s[k]:'')+(delta?'。'+delta:''))
 }}
 if(!a){invalid=true;return}
 sum=sum.plus(a);cost.set(r[2],(cost.get(r[2])||D(0)).plus(a))
 let ar=r[3]==='㎡'?area(r).times(r[6]):D(0)
 if(mismatch(r[8],ar))add(id+' 原单面积不符',i,8,()=>r[8]=r[3]==='㎡'?area(r).times(r[6]).toFixed():'',b,'原单 '+r[8]+'，计算 '+ar.toFixed())
 if(mismatch(r[9],a))add(id+' 原单小计不符',i,9,()=>r[9]=amount(r).toFixed(2),b,'原单 '+r[9]+'，计算 '+fmt(a))
 })
 x.base.forEach((r,b)=>{if(!seen.has(r[0]))add(r[0]+' 缺少'+r[1],-1,-1,amount(r)?()=>x.items.push(clone(r.slice(0,8))):null,b,'按基准补回，未税金额增加 ¥'+fmt(amount(r)))})
 if(!x.items.length&&!x.base.length)add('请添加物料')
 if(!rateOK(x.rate)){invalid=true;add('税率无效',-1,10,()=>x.rate=x.standard)}
 else if(+x.rate!==+x.standard)add('税率与基准不符',-1,10,()=>x.rate=x.standard,-1,'当前 '+x.rate+'%，基准 '+x.standard+'%')
 let tax=invalid?null:sum.times(x.rate).div(100).toDP(2),total=invalid?null:sum.plus(tax)
 if(total?.gte('1000000000000')){invalid=true;add('金额超出上限，请检查数据')}
 let upper=invalid?'请修正数值':upperCase(total)
 if(!invalid){
 for(let [k,t] of [['sum','未税合计'],['tax','税额'],['total','含税总额']]){
 let n={sum,tax,total}[k]
 if(mismatch(x.orig[k],n))add('原单'+t+'不符',-1,11,()=>x.orig[k]=calc(x)[k].toFixed(2),-1,'原单 '+x.orig[k]+'，计算 '+fmt(n))
 }
 if(x.upper&&norm(x.upper)!==norm(upper))add('原单大写不符',-1,11,()=>x.upper=calc(x).upper,-1,'原单 '+x.upper+'，计算 '+upper)
 }
 return {sum:invalid?null:sum,tax:invalid?null:tax,total:invalid?null:total,upper,issues,invalid,bad,cost}
}
function applyAll(x){
 for(let round=0;round<4;round++){
 let issues=calc(x).issues.filter(e=>e.fix)
 if(!issues.length)return
 for(let e of issues)if(e.k<8||e.k===10)e.fix()
 for(let e of calc(x).issues)if(e.fix&&e.k>=8&&e.k!==10)e.fix()
 }
}
function fixAll(){
 let t=clone(q),before=calc();applyAll(t);let after=calc(t)
 modal('核对修复结果',`<p>按基准修正报价，并同步重算已录入的原单金额及大写。重复或未知点位留给你确认。</p><div class="summary"><div>含税总额　¥${fmt(before.total)} → ¥${fmt(after.total)}</div>待核对　${before.issues.length} → ${after.issues.length} 处</div><p>修复前会保留版本快照，可随时还原。</p>`,'确认修复',()=>{snapshot('自动修复前');change(()=>{q=t;onlyBad=false;query='';ref=false});toast('已修复，剩余 '+after.issues.length+' 处待核对')})
}
