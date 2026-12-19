"""Train the demo unit-price classifier using synthetic records only."""
import csv, json, os, sys, time, platform
from pathlib import Path
from datetime import datetime, timezone
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np
root=Path(__file__).resolve().parent
catalog=[('主舞台背景板','㎡',135),('舞台地毯','㎡',32),('签到背景墙','㎡',120),
         ('签到桌布','套',85),('导视立牌','块',160),('桁架门头','㎡',185),
         ('展位楣板','㎡',65),('折叠桌椅','套',95)]
labels=['偏低','常规','偏高']
seed=271218
rng=np.random.default_rng(seed)
epochs=60
batch=128
logfile=(root/'training.log').open('w',encoding='utf8')
def log(s):
    msg=datetime.now(timezone.utc).isoformat(timespec='milliseconds')+' '+s
    print(msg,file=logfile,flush=True)
    print(msg)
def dump(path,obj):
    (root/path).write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding='utf8')
log(f"start python={platform.python_version()} numpy={np.__version__} seed={seed} source=synthetic_only")
log(f"model=9-24-3 tanh softmax Adam batch={batch} epochs={epochs} criterion=cross_entropy")
# Labels describe generating regimes, not fixed cut-offs or actual market data.
cat=np.repeat(np.arange(8),1800)
y=np.tile(np.repeat(np.arange(3),600),8)
noise=rng.normal(np.array([-.43,0,.43])[y],np.array([.14,.10,.14])[y])
cents=np.rint(np.array([v[2] for v in catalog])[cat]*np.exp(noise)*100).astype(int)
# Group equal (category, rounded price) so that duplicates cannot leak between splits.
_,inv=np.unique(np.stack((cat,cents),axis=1),axis=0,return_inverse=True)
u=rng.random(int(inv.max())+1)[inv.reshape(-1)]
parts=[np.flatnonzero(u<.70),np.flatnonzero((u>=.70)&(u<.85)),np.flatnonzero(u>=.85)]
train,val,test=parts
sizes=dict(zip(['train','validation','test'],map(len,parts)))
log('grouped_split='+json.dumps(sizes))
with (root/'synthetic.csv').open('w',encoding='utf-8-sig',newline='') as f:
    writer=csv.writer(f)
    writer.writerow(['split','material','unit','price','label'])
    for name,ix in zip(sizes,parts):
        for i in ix:writer.writerow([name,*catalog[cat[i]][:2],f'{cents[i]/100:.2f}',labels[y[i]]])
v=np.log(cents/100)
mean=float(v[train].mean());std=float(v[train].std())
X=np.column_stack([np.eye(8)[cat],(v-mean)/std])
Y=np.eye(3)[y]
params=[rng.normal(0,.25,(9,24)),np.zeros(24),rng.normal(0,.25,(24,3)),np.zeros(3)]
m=[np.zeros_like(a) for a in params];s=[np.zeros_like(a) for a in params]
def forward(x,p):
    w,b,o,c=p
    h=np.tanh(x@w+b)
    z=h@o+c
    z=np.exp(z-z.max(axis=1,keepdims=True))
    return h,z/z.sum(axis=1,keepdims=True)
def metrics(ix,p):
    _,pred=forward(X[ix],p)
    return float(-np.log(pred[np.arange(len(ix)),y[ix]].clip(1e-15)).mean()),float((pred.argmax(1)==y[ix]).mean())
bestval=float('inf')
step=0
start=time.perf_counter()
with (root/'epochs.csv').open('w',encoding='utf8',newline='') as f:
    writer=csv.writer(f)
    writer.writerow(['epoch','learning_rate','train_loss','train_accuracy','val_loss','val_accuracy','elapsed_s'])
    for epoch in range(1,epochs+1):
        lr=.008 if epoch<=30 else .002 if epoch<=50 else .0007
        order=rng.permutation(train)
        for i in range(0,len(train),batch):
            ix=order[i:i+batch]; x=X[ix];h,p=forward(x,params)
            d=(p-Y[ix])/len(ix)
            dh=(d@params[2].T)*(1-h*h)
            grads=[x.T@dh,dh.sum(0),h.T@d,d.sum(0)]
            step+=1
            for j,g in enumerate(grads):
                m[j]=.9*m[j]+.1*g
                s[j]=.999*s[j]+.001*g*g
                params[j]-=lr*(m[j]/(1-.9**step))/(np.sqrt(s[j]/(1-.999**step))+1e-8)
        tl,ta=metrics(train,params);vl,va=metrics(val,params)
        writer.writerow([epoch,lr,tl,ta,vl,va,round(time.perf_counter()-start,5)])
        log(f'epoch={epoch:02d} lr={lr} train_loss={tl:.6f} train_acc={ta:.6f} val_loss={vl:.6f} val_acc={va:.6f}')
        if vl<bestval:
            bestval=vl;chosen=epoch;best=[a.copy() for a in params]
weights=dict(zip(['W1','b1','W2','b2'],best))
np.savez(root/'weights.npz',**weights,log_mean=mean,log_std=std)
dump('weights.json',dict(version='price-mlp-1',catalog=[row[:2] for row in catalog],labels=labels,log_mean=mean,log_std=std,activation='tanh',output='softmax',**{k:v.tolist() for k,v in weights.items()}))
loss,acc=metrics(test,best)
cm=np.zeros((3,3),int)
np.add.at(cm,(y[test],forward(X[test],best)[1].argmax(1)),1)
result=dict(source='synthetic_only',seed=seed,epochs=epochs,selected_epoch=chosen,selection='min validation loss',split=sizes,parameter_count=sum(a.size for a in best),labels=labels,validation_loss=bestval,test_loss=loss,test_accuracy=acc,correct=int(cm.trace()),confusion_rows_true=cm.tolist())
dump('metrics.json',result)
log('selected_best '+json.dumps(result))
log('finished weights.npz weights.json metrics.json')
logfile.close()
