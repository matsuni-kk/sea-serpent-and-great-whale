import{buildCourse}from'../src/course.js';import{makeField}from'../src/density.js';import fs from'fs';
const c=buildCourse(),f=makeField(c),col=f.newCol();console.log('L',c.L,'bounds',c.bounds.join(' '),'x',f.xCoast|0,f.xMount|0,f.xHigh|0,f.xGorge|0,f.xBay|0,'box',f.box.map(v=>v|0));
for(const l of c.lines.slice(1))console.log('branch',l.s0|0,l.s1|0,'len',l.L|0,'main',l.s1-l.s0|0);
const W=1500,step=(f.box[2]-f.box[0])/W,H=(f.box[3]-f.box[1])/step|0,b=Buffer.alloc(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=f.box[0]+i*step,z=f.box[1]+j*step,h=f.top(x,z,col),h2=f.top(x+8,z-8,col);b[j*W+i]=h<0?20:Math.max(30,Math.min(255,90+h*.08+(h-h2)*4))}
fs.writeFileSync(process.argv[2],Buffer.concat([Buffer.from(`P5\n${W} ${H}\n255\n`),b]));
// 飛行中心線の余裕
let bad=[];for(const[li,l]of c.lines.entries())for(let s=0;s<l.L;s+=8){const i=s/8|0,x=l.x[i],y=l.y[i],z=l.z[i];f.column(x,z,col);const d=f.density(x,y,z,col);if(d<14)bad.push(li+':'+s+':'+d.toFixed(0))}console.log('tight',bad.join(' '));
