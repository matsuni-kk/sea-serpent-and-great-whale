// 月面の台本。どこで何が起きるかだけを置く。教える順は 見せる → 使うと得 → 使わないと苦しい → ボス
// 壊せる物 [道のりm, 種類, 左右m, 上下m, {auto:手前何mで勝手に崩れるか}]
export const SRC=[
 [1050,'tower',-16,-6,{auto:175}],[1760,'crate',14,-4],[2760,'tower',-18,-6],
 [4100,'boul',22,4],[5020,'tower',-20,-4],[5480,'boul',18,6],[6000,'boul',-22,4],[6640,'crate',14,0],
 [7520,'tower',20,-4],[11300,'crate',-14,-2],
 [11990,'boul',18,2],[12700,'tower',-18,-4],[13340,'boul',20,-2],[13980,'boul',-18,6],[14660,'tower',18,-6],[15320,'crate',-14,0],
 [15980,'tower',18,-6],[16620,'silo',-20,-6],[17260,'crate',14,2],[17800,'silo',22,-6],[18360,'tower',-18,-6],[18980,'crate',12,0],[19620,'silo',-20,-6]];
// 射出レール: 3本の通り道[左右,上下]。lead=灯りが走り始めてから貨物が横を抜けるまでの秒
export const LANE=[[-21,-2],[0,3],[21,-2]];
export const PODS={s0:7950,s1:10900,v:235,lead:1.45,iv:[2.5,1.75],r:7,seq:[[0],[2],[1],[0],[2],[0,2],[1],[2],[0,1],[2],[0],[1,2],[0],[0,2],[1]]};
// 敵の編隊 [道のりm, 種類, 数, 動き, 左右, 全滅で落とす物]
export const WAVES=[
 [40,'hopper',7,'pass',1],[560,'hopper',6,'cross',-1],[980,'gunner',3,'over',1],[1500,'hopper',8,'chain',1,'P'],[1980,'gunner',3,'hunt',1,'A'],[2560,'skip',6,'hop',1],[2860,'gunner',4,'pass',-1,'S'],
 [3520,'mule',1,'mule',1],[3900,'hopper',8,'chain',-1],[4320,'mirror',1,'glint',1],[4640,'mule',2,'mule',-1,'P'],[5180,'skip',7,'hop',-1],[5560,'dozer',1,'guard',1],[5600,'hopper',8,'ring',-1,'S'],[6120,'mule',2,'mule',1],[6560,'mole',1,'burrow',-1],
 [7560,'gunner',4,'pass',1],[8150,'hopper',9,'cross',1],[8620,'gunner',4,'over',-1,'B'],[9100,'hopper',9,'chain',1],[9560,'dozer',2,'guard',-1,'S'],[10050,'skip',7,'hop',-1],[10480,'gunner',5,'over',1],
 [11300,'mirror',2,'glint',-1],[12000,'lamp',1,'lamp',1],[12350,'skip',7,'hop',1],[12850,'mule',2,'mule',1,'S'],[13250,'lamp',2,'lamp',-1],[13650,'mole',2,'burrow',-1],[14080,'hopper',9,'chain',-1],[14420,'lamp',3,'lamp',1,'B'],[14800,'dozer',2,'guard',1],
 [15950,'gunner',3,'hunt',-1,'A'],[16480,'crawler',1,'heavy',1,'S'],[16900,'hopper',10,'pass',1],[17300,'mirror',2,'glint',-1],[17600,'dozer',2,'guard',-1],[17900,'mole',2,'burrow',1],[18250,'hopper',10,'ring',-1,'P'],[18600,'gunner',5,'tail',1],[18900,'hopper',10,'cross',1],
 [19650,'hopper',6,'pass',1,'S']];
export const TEMPO=[[1950,2950,4.5],[5500,6750,5],[9900,10850,5],[13900,15050,4.5],[17500,18950,5]];
export const DECK={前哨平原:[['hopper',6,'pass'],['gunner',3,'head'],['hopper',6,'cross']],採掘場:[['gunner',3,'head'],['hopper',7,'chain'],['gunner',3,'dive']],射出レール:[['hopper',7,'pass'],['gunner',4,'over'],['hopper',7,'cross']],永久影:[['hopper',7,'ring'],['gunner',4,'head'],['hopper',7,'chain']],基地外縁:[['gunner',4,'head'],['hopper',8,'pass'],['gunner',4,'dive']],火口の縁:[['gunner',4,'head']]};
export const SPD=[[0,145],[3500,162],[7400,176],[11800,142],[15900,166],[19800,150]];
