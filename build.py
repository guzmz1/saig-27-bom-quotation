from pathlib import Path as P
import json,base64,re
m=P('node_modules')
p=P('src')
def read(n):return n.read_text('utf8')
s=read(p/'ui.html').replace('/*PRO*/',read(p/'style.css')).replace('STAGEURL','data:image/png;base64,'+base64.b64encode((p/'stage.png').read_bytes()).decode())
icons={i:read(m/'bootstrap-icons/icons'/f'{i}.svg') for i in 'cpu layers-fill pencil plus-lg trash3 moon-stars sun download check-circle-fill shield-check arrow-counterclockwise file-earmark-spreadsheet printer exclamation-triangle-fill x-lg clipboard-check boxes chevron-right lightning-charge folder2-open clock-history gear building calendar3 box-arrow-in-down table arrow-clockwise search funnel three-dots pie-chart magic copy chat-left-text upload'.split()}
lic='\n'.join(read(m/i) for i in ['decimal.js/LICENCE.md','bootstrap-icons/LICENSE','exceljs/LICENSE','papaparse/LICENSE'])+'\n'+read(p/'nzh.txt')
for i in ['decimal.js/decimal.js','nzh/dist/nzh.cn.min.js','exceljs/dist/exceljs.min.js','papaparse/papaparse.min.js']:
 lib=read(m/i).replace('</script','<\\/script')
 s+='<script>\n'+re.sub(r'//# sourceMappingURL=.*','',lib)+'\n</script>'
assets={k:(P('model')/k).read_bytes().decode('utf8') for k in ['weights.json','training.log','epochs.csv','metrics.json']}
s+='<script>\nconst mlAssets='+json.dumps(assets).replace('<','\\u003c')+';\nconst icons='+json.dumps(icons)+';\n'+';\n'.join(read(p/i) for i in ['app.js','engine.js','view.js','projects.js','model.js','export.js'])+'\n</script>\n<!--'+lic.replace('--','- -')+'--></body></html>'
P('index.html').write_text(s,'utf8')
