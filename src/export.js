function output(){
 let c=calc()
 modal('导出报价',c.invalid||!q.items.length?'请修正无效数值并补充明细后导出。':`<p>含税总额 ¥${fmt(c.total)}　${c.issues.length?'待核对 '+c.issues.length+' 处':'已核验'}</p>`+btn('file-earmark-spreadsheet','下载 Excel 报价单','workbook(false)','primary wide')+btn('printer','预览 / 打印 PDF','preview()','wide')+btn('download','下载 CSV 表格','csv()','wide')+btn('clipboard-check','下载核验报告','downloadReport()','wide'))
}
async function workbook(template){
 try{
 let x=template?fresh():clone(q),c=calc(x),book=new ExcelJS.Workbook()
 let sheet=book.addWorksheet('物料报价',{views:[{state:'frozen',ySplit:3}],pageSetup:{paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0}})
 const navy='FF172E63',blue='FF2859DD',pale='FFEAF0FF',white='FFFFFFFF'
 function band(row,bg,fg){
 row.height=26;for(let i=1;i<=10;i++){
 let t=row.getCell(i);t.fill={type:'pattern',pattern:'solid',fgColor:{argb:bg}};t.font={name:'微软雅黑',bold:true,color:{argb:fg},size:11};t.alignment={vertical:'middle',horizontal:'center'}
 }}
 ;[12,24,16,9,10,10,16,10,14,17].forEach((width,i)=>sheet.getColumn(i+1).width=width)
 for(let text of [x.title+' · 物料报价单','客户　'+x.client+'　　报价单位　'+(x.vendor||'________')+'　　'+x.date]){
 let r=sheet.addRow([text]);band(r,navy,white);sheet.mergeCells(r.number,1,r.number,10)
 }
 band(sheet.addRow(['点位','物料名称','位置','单位','宽(m)','高(m)','总面积(㎡)','数量','单价','小计']),blue,white)
 const fx=(formula,value)=>({formula,result:Number(value)})
 x.items.forEach((r,i)=>{
 let n=i+4,m=r[3]==='㎡'
 let row=sheet.addRow([...r.slice(0,4),m?+r[4]:null,m?+r[5]:null,m?fx(`E${n}*F${n}*H${n}`,area(r).times(r[6])):null,+r[6],+r[7],fx(`ROUND(${m?'G':'H'}${n}*I${n},2)`,amount(r))])
 row.height=24;row.eachCell((cell,j)=>{cell.alignment={vertical:'middle',horizontal:j<5?'center':'right'};if(j>8)cell.numFmt='#,##0.00';if(i%2)cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFF4F7FD'}}})
 })
 let n=4+x.items.length
 for(let [t,v] of [['未税合计',fx('ROUND(SUM(J4:J'+(n-1)+'),2)',c.sum)],['税率',D(x.rate).div(100).toNumber()],['税额',fx(`ROUND(J${n}*J${n+1},2)`,c.tax)],['含税总额',fx(`J${n}+J${n+2}`,c.total)]]){
 let r=sheet.addRow([t]);r.getCell(10).value=v;band(r,pale,navy);r.getCell(10).numFmt=t==='税率'?'0.00%':'#,##0.00';sheet.mergeCells(r.number,1,r.number,9)
 }
 for(let [a,b] of [['人民币大写',c.upper],['核验',c.issues.length+' 处待核对，大写为导出时快照'],...c.issues.map(e=>['差异',e.msg+' '+e.desc]),...x.notes.map(t=>['备注',t]),['签字','报价人 ______________　　　　　客户确认 ______________']]){
 let r=sheet.addRow([a,b]);r.height=26;sheet.mergeCells(r.number,2,r.number,10)
 }
 download(await book.xlsx.writeBuffer(),template?'物料报价模板.xlsx':x.title+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
 dlg.close()
 }catch(e){modal('Excel 导出失败','<p>'+esc(e.message)+'</p>')}
}
function preview(){
 let [head,cols,...lines]=data()
 let html=`<h1>${esc(head[0])} · 物料报价单</h1><p>客户　${esc(q.client)}　　　报价单位　${esc(q.vendor||'____________')}　　　${esc(q.date)}</p><table><thead><tr>${cols.map(c=>'<th>'+esc(c)+'</th>').join('')}</tr></thead><tbody>${lines.map(r=>'<tr>'+r.map((v,i)=>'<td colspan="'+(i===r.length-1?11-r.length:1)+'">'+esc(v)+'</td>').join('')+'</tr>').join('')}</tbody></table><p>${q.notes.map(esc).join('<br>')}</p><br><p>报价人签字　________________　　客户确认　________________</p>`
 $('#paper').innerHTML=html;modal('报价预览','<div class=preview>'+html+'</div>'+btn('printer','打印 / 保存 PDF','dlg.close();window.print()','primary wide'))
}
start()
