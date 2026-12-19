import json, csv
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parent
def read(name):
    return json.loads((root/name).read_text('utf8'))
net=read('weights.json')
metrics=read('metrics.json')
w=np.load(root/'weights.npz',allow_pickle=False)
for k in w.files:
    np.testing.assert_array_equal(net[k],w[k])
with (root/'synthetic.csv').open(encoding='utf-8-sig') as f:
    data=list(csv.DictReader(f))
keys={s:{(r['material'],r['unit'],r['price']) for r in data if r['split']==s} for s in metrics['split']}
assert not (keys['train']&keys['test'] or keys['train']&keys['validation'] or keys['validation']&keys['test'])
rows=[r for r in data if r['split']=='test']
ids=[net['catalog'].index([r['material'],r['unit']]) for r in rows]
x=np.column_stack([np.eye(8)[ids],(np.log([float(r['price']) for r in rows])-w['log_mean'])/w['log_std']])
pred=(np.tanh(x@w['W1']+w['b1'])@w['W2']+w['b2']).argmax(1)
truth=[net['labels'].index(r['label']) for r in rows]
cm=np.zeros((3,3),dtype=int)
np.add.at(cm,(truth,pred),1)
np.testing.assert_array_equal(cm,metrics['confusion_rows_true'])
with (root/'epochs.csv').open() as f:
    epochs=list(csv.DictReader(f))
assert len(epochs)==metrics['epochs']
assert int(min(epochs,key=lambda r:float(r['val_loss']))['epoch'])==metrics['selected_epoch']
print(f'OK: {cm.trace()}/{len(rows)} ({cm.trace()/len(rows):.2%})')
