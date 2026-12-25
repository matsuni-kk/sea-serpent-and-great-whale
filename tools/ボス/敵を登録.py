# 立体と絵がそろった敵を、面の look.js の big: に足す。 使い方: 敵を登録.py 面 …
import sys,os,re
T={'space':[('sail',16,'space'),('guard',6,'space'),('mimic',6,'space')],'ship':[('crab',16,'ship2'),('pusher',6,'ship2'),('welder',6,'ship')],'moon':[('hopper',16,'moon'),('mirror',6,'moon2'),('mole',6,'moon2')],
'under':[('spider',16,'under'),('beetle',6,'under'),('lizard',6,'under')],'storm':[('fish',16,'storm'),('mine',16,'storm'),('sub',6,'storm')],'deep':[('squid',16,'deep'),('angler',6,'deep'),('eel',6,'deep')],
'sky':[('manta',16,'sky'),('rotor',6,'sky'),('jelly',6,'sky')],'ice':[('seal',16,'ice'),('wolf',6,'ice'),('bat',16,'ice')],'desert':[('fish',16,'desert'),('scorpion',6,'desert'),('cobra',6,'desert')],'jungle':[('hornet',24,'jungle'),('mantis',6,'jungle'),('trap',6,'jungle')]}
for s in sys.argv[1:]:
    p=f'src/stages/{s}/look.js';t=open(p).read();add=[]
    for n,m,x in T[s]:
        if f'{s}_{n}:{{' in t:continue
        if not all(os.path.exists(f'assets/boss/{f}')for f in[f'{s}_{n}.bin']+[f'{x}_foes_{k}.webp'for k in'ano']):print('まだ',s,n);continue
        add.append(f"{s}_{n}:{{max:{m},tex:'{x}_foes',det:.2,col:0,sw:[{'70,190'if m>9 else'90,240'}]}}")
    if not add:print(s,'足す物なし');continue
    a=','.join(add)
    if re.search(r"(?<![\w.])big:\{(?=\w+:\{)",t):u=re.sub(r"(?<![\w.])big:\{(?=\w+:\{)",lambda m:'big:{'+a+',',t,count=1)
    else:u=re.sub(r"export default\{id:'\w+',",lambda m:m[0]+'big:{'+a+'},',t,count=1)
    if u==t:print(s,'入れる場所が見つからない');continue
    open(p+'.tmp','w').write(u);os.replace(p+'.tmp',p);print(s,'登録',len(add))
