import * as L from './web/luat.js'; import { make, cham } from './nguoimay.mjs'; import { DOS, duyenCua } from './web/duyen.js';
// Cân độ khó. node can.mjs <phần> <số phần> <kiểu> <số đội> <cấp trang bị, bỏ trống là không đeo>, kiểu: dau là đội khởi đầu 1 sao, di là đội có sao theo tiến độ ở mức Thường, max là đội 5 sao ở Ác Mộng. In ra [ải, đội, điểm, nhịp tay, số kết duyên], điểm âm là thua
const A=Object.keys(L.HERO),[pt,np,kieu,nd]=[+process.argv[2],+process.argv[3],process.argv[4],+process.argv[5]||16];let q=11;const r=()=>(q=q*16807%2147483647)/2147483647;
let q2=77;const r2=()=>(q2=q2*16807%2147483647)/2147483647;
const CC={C:[2,3,4,5,5,5,5,5,5,5,5,5],B:[1,1,2,2,3,3,4,4,5,5,5,5],A:[1,1,1,1,2,2,3,3,3,4,4,4],S:[1,1,1,1,1,1,1,2,2,2,2,3],SS:[1,1,1,1,1,1,1,1,1,1,1,2],SSS:[1,1,1,1,1,1,1,1,1,1,1,1]};
const play=(i,t,s,kho,gap)=>{const dl=+process.argv[6]||0,D=[...DOS].sort(()=>r2()-.5),doo=dl?Object.fromEntries(t.map((id,j)=>[id,{k:D[j],lv:dl}])):{};L.setMap(i,kho);const S=L.create(t,s,doo),b=cham(make(L),gap);while(!S.over&&S.t<900){b(S);L.step(S,1/30);S.ev=[]}return S.over>0?S.gate/20:-1+S.wave/L.WAVES.length};
const o=[];let n=0;const ds=kieu==='max'?[5,6,7,8,9,10,11]:[...Array(12).keys()];
for(const i of ds){const T=kieu==='dau'?[.4,1,1.6,2.2].map(g=>[['finn','mira','tobin','elara'],g]):Array.from({length:nd},()=>{let t;do t=[...A].sort(()=>r()-.5).slice(0,4);while(!t.some(x=>L.HERO[x].air));return[t,1]});
for(const [t,g] of T){if(n++%np!==pt)continue;const s=Object.fromEntries(A.map(x=>[x,kieu==='max'?5:kieu==='dau'?1:CC[L.HERO[x].rank][i]]));o.push([i,t,play(i,t,s,kieu==='max'?1:0,g),g,duyenCua(t).length])}}console.log(JSON.stringify(o));
