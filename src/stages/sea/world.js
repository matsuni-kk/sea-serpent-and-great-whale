// 海の面。中身は元からある course / density / layout / road / fight をそのまま使う(1コマも変えない。tools/same.mjs で照合)
import{buildCourse,at}from'../../course.js';import{makeField}from'../../density.js';import{makeLayout}from'../../layout.js';import{roadObs}from'../../road.js';import{K}from'../../fight.js';
export default{id:'sea',course:buildCourse,field:makeField,
 // レースの障害物のうち、壊せる壁・羽根・岩の山を道中に使う(road.js)。最後の海の中心から近い船は片付ける
 layout(C){const L=makeLayout(C);L.obs=roadObs(L);L.girders=L.girders.filter(g=>g.s<14000||g.s>20700);const E=at(C.main,C.L-1),A=[E.x+E.hx*K.AD-E.hz*K.LX,0,E.z+E.hz*K.AD+E.hx*K.LX],far=q=>Math.hypot(q.x-A[0],q.z-A[2])>520;L.sea.items=L.sea.items.filter(far);L.sea.rotors=L.sea.rotors.filter(far);L.gates=[];return L}};
