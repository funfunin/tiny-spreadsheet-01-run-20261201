// Tiny spreadsheet evaluator — full make.fun SPEC subset (refs, ranges, IF,
// lookups, dates, coercions, error precedence, #CIRC! on cycles). Pure
// computation: reads /input, writes values.txt to /output, deterministic.
import fs from'node:fs';
const{MAKEFUN_INPUT_DIR:I='/input',MAKEFUN_OUTPUT_DIR:O='/output'}=process.env;
const E=c=>({e:c});
const[V0,NA,RF,NM,DV,NP,CI]='#VALUE!|#N/A|#REF!|#NUM!|#DIV/0!|#NAME?|#CIRC!'.split('|').map(E);
const e=v=>v!==null&&typeof v==='object'&&typeof v.e==='string',fin=x=>Number.isFinite(x)?x:NM;
let C,Y,G;
const R=/\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?[1-9]\d{0,2}(?::\$?[A-Z]\$?[1-9]\d{0,2})?)(?![A-Za-z0-9_.(])|([A-Za-z_][A-Za-z0-9_.]*)|(<>|<=|>=|[-+*/^&=<>%(),]))/y;
const rc=s=>[s.charCodeAt(0)-64,+s.slice(1)];
const parse=src=>{
const ts=[];
let m;
R.lastIndex=0;
while((m=R.exec(src)))ts.push(m);
let i=0;
G=[];
const op=v=>ts[i]&&ts[i][5]===v,bin=(n,o)=>()=>{
let a=n();
while(ts[i]&&o.includes(ts[i][5]))a=['b',ts[i++][5],a,n()];
return a;
};
const prim=()=>{
const t=ts[i++];
if(!t)return['n',''];
if(t[1])return['l',+t[1]];
if(t[2])return['l',t[2].slice(1,-1).replace(/""/g,'"')];
if(t[3]){
const s=t[3].replace(/\$/g,'').split(':'),p=rc(s[0]),q=s[1]?rc(s[1]):p,g=['g',Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[0],q[0]),Math.max(p[1],q[1]),s[1]?0:1];
return G.push(g),g;
}
if(t[4]){
const w=t[4].toUpperCase();
if(!op('('))return({TRUE:['l',true],FALSE:['l',false]}[w]||['n',w]);
i++;
const a=[];
for(;!op(')');op(',')&&i++)a.push(cmp());
i++;
return['f',w,a];
}
const x=cmp();
return i++,x;
};
const un=()=>op('-')||op('+')?['u',ts[i++][5],un()]:prim(),pc=()=>{
let a=un();
while(op('%')){i++;a=['p',a];}
return a;
};
const cmp=bin(bin(bin(bin(bin(pc,'^'),'*/'),'+-'),'&'),'<><=>=');
return cmp();
};
const ct=s=>s[0]==="'"?s.slice(1):s==='TRUE'?true:s==='FALSE'?false:/^-?\d+(\.\d+)?$/.test(s)?+s:s;
const ld=t=>{
const m=new Map(),o=[];
for(const l of t.split('\n')){
if(!l)continue;
const i=l.indexOf('\t'),f=l.slice(0,i),c=f.charCodeAt(0)-64,r=+f.slice(1),s=l.slice(i+1);
if(s[0]==='='){
const a=parse(s.slice(1));
m.set(c+','+r,{f:1,a,g:G});
o.push([f,c,r]);
}else m.set(c+','+r,{f:0,v:ct(s)});
}
return[m,o];
};
const cy=()=>{
const k=[...C.keys()].filter(j=>C.get(j).f),y=new Set();
const nb=j=>k.filter(q=>{
const[c,r]=q.split(',');
return C.get(j).g.some(g=>c>=g[1]&&c<=g[3]&&r>=g[2]&&r<=g[4]);
});
for(const j of k){
const s=new Set(nb(j));
for(const x of s)for(const q of nb(x))s.add(q);
if(s.has(j))y.add(j);
}
return y;
};
const N=v=>typeof v==='number'?v:v===null?0:e(v)?v:typeof v==='boolean'?v?1:0:(m=>m?m[2]?m[1]/100:+m[1]:V0)(/^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/.exec(v));
const S=v=>typeof v==='string'?v:v===null?'':e(v)?v:typeof v==='boolean'?v?'TRUE':'FALSE':+v.toPrecision(15)+'';
const B=v=>typeof v==='boolean'?v:e(v)?v:v===null?false:typeof v==='number'?v!==0:({TRUE:true,FALSE:false}[v.toUpperCase()]??V0);
const K=v=>typeof v==='number'?0:typeof v==='string'?1:2;
const D=(a,b)=>{
a=a===null?[0,'',false][K(b)]:a;
b=b===null?[0,'',false][K(a)]:b;
const x=K(a),y=K(b);
if(x-y)return x<y?-1:1;
if(x===1){a=a.toLowerCase();b=b.toLowerCase();}
return a<b?-1:a>b?1:0;
};
const qf=n=>n[0]==='g'?[n[1],n[2],n[3],n[4]]:null;
function*co(q){
for(let r=q[1];r<=q[3];r++)for(let c=q[0];c<=q[2];c++)yield val(c,r);
}
const nm=a=>{
const o=[];
for(const n of a){
const q=qf(n),vs=q?co(q):[N(ev(n))];
for(const v of vs){
if(e(v))return v;
if(!q||typeof v==='number')o.push(v);
}
}
return o;
};
const ag=(a,f)=>{
const x=nm(a);
return e(x)?x:f(x);
};
const lk=(v,l,t)=>{
const w=K(v);
let f=-1,k=-1;
for(const x of l){
k++;
if(x===null||e(x)||K(x)!==w)continue;
const o=D(x,v);
if(t===0&&o===0)return k;
if(t!==0){
if(t===1?o<=0:o>=0)f=k;
else break;
}
}
return f;
};
const wh=v=>e(v)?v:Math.trunc(v);
const sd=(a,l)=>{
const t=S(ev(a[0]));
if(e(t))return t;
const n=a[1]?wh(N(ev(a[1]))):1;
if(e(n))return n;
if(n<0)return V0;
return l?t.slice(0,n):t.slice(-n||t.length);
};
const pt=(a,k)=>{
const n=wh(N(ev(a[0])));
if(e(n))return n;
if(n<61||n>2958465)return NM;
const d=new Date((n-25569)*864e5);
return[d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()][k];
};
const AR={SUM:0,AVERAGE:0,MIN:0,MAX:0,COUNT:0,CONCAT:0,IF:'23',VLOOKUP:'34',INDEX:'23',MATCH:'23',LEFT:'12',RIGHT:'12',LEN:'11',DATE:'33',YEAR:'11',MONTH:'11',DAY:'11'};
const FN={
SUM:a=>ag(a,x=>fin(x.reduce((p,v)=>p+v,0))),
AVERAGE:a=>ag(a,x=>x.length?fin(x.reduce((p,v)=>p+v,0)/x.length):DV),
MIN:a=>ag(a,x=>x.length?Math.min(...x):0),
MAX:a=>ag(a,x=>x.length?Math.max(...x):0),
COUNT(a){
let n=0;
for(const x of a){
const q=qf(x),vs=q?co(q):[ev(x)];
for(const v of vs)if(q?typeof v==='number':v!==null&&!e(N(v)))n++;
}
return n;
},
IF(a){
const c=B(ev(a[0]));
if(e(c))return c;
return c?ev(a[1]):a[2]?ev(a[2]):false;
},
VLOOKUP(a){
const v=ev(a[0]);
if(e(v))return v;
if(v===null)return NA;
const q=qf(a[1]);
if(!q)return V0;
const c=wh(N(ev(a[2])));
if(e(c))return c;
const p=a[3]?B(ev(a[3])):true;
if(e(p))return p;
if(c<1)return V0;
if(c>q[2]-q[0]+1)return RF;
const k=lk(v,co([q[0],q[1],q[0],q[3]]),p?1:0);
return k<0?NA:val(q[0]+c-1,q[1]+k);
},
INDEX(a){
const q=qf(a[0]);
if(!q)return V0;
let r=wh(N(ev(a[1])));
if(e(r))return r;
let c=1;
if(a[2]){
c=wh(N(ev(a[2])));
if(e(c))return c;
}else if(q[1]===q[3]&&q[2]>q[0]){
c=r;
r=1;
}
if(r<1||c<1)return V0;
if(r>q[3]-q[1]+1||c>q[2]-q[0]+1)return RF;
return val(q[0]+c-1,q[1]+r-1);
},
MATCH(a){
const v=ev(a[0]);
if(e(v))return v;
if(v===null)return NA;
const q=qf(a[1]);
if(!q)return V0;
let t=1;
if(a[2]){
t=wh(N(ev(a[2])));
if(e(t))return t;
t=Math.sign(t);
}
if(q[1]!==q[3]&&q[0]!==q[2])return NA;
const k=lk(v,co(q),t);
return k<0?NA:k+1;
},
CONCAT(a){
let s='';
for(const n of a){
const q=qf(n);
for(const v of q?co(q):[ev(n)]){
const t=S(v);
if(e(t))return t;
s+=t;
}
}
return s;
},
LEFT:a=>sd(a,1),
RIGHT:a=>sd(a,0),
LEN(a){
const t=S(ev(a[0]));
return e(t)?t:t.length;
},
DATE(a){
const p=a.map(n=>wh(N(ev(n)))),x=p.find(e);
if(x)return x;
if(p[0]<1900||p[0]>9999)return NM;
const d=new Date(0);
d.setUTCFullYear(p[0],p[1]-1,p[2]);
const s=d.getTime()/864e5+25569;
return s<61||s>2958465?NM:s;
},
YEAR:a=>pt(a,0),
MONTH:a=>pt(a,1),
DAY:a=>pt(a,2),
};
const ev=n=>{
switch(n[0]){
case'l':return n[1];
case'g':return n[5]?val(n[1],n[2]):V0;
case'n':return NP;
case'u':return n[1]==='+'?ev(n[2]):(x=>e(x)?x:x===0?0:-x)(N(ev(n[2])));
case'p':return(x=>e(x)?x:x/100)(N(ev(n[1])));
case'f':{
const f=FN[n[1]];
if(!f)return NP;
const r=AR[n[1]];
if(r&&(n[2].length<+r[0]||n[2].length>+r[1]))return V0;
return f(n[2]);
}
default:return bn(n[1],ev(n[2]),ev(n[3]));
}
};
const bn=(o,a,b)=>{
if(o==='&'){
const s=S(a);
if(e(s))return s;
const t=S(b);
return e(t)?t:s+t;
}
if('<><=>='.includes(o)){
if(e(a))return a;
if(e(b))return b;
const r=D(a,b);
return{'=':r===0,'<>':r!==0,'<':r<0,'>':r>0,'<=':r<=0,'>=':r>=0}[o];
}
const x=N(a);
if(e(x))return x;
const y=N(b);
if(e(y))return y;
return(z=>e(z)?z:fin(z))({'+':x+y,'-':x-y,'*':x*y,'/':y===0?DV:x/y,'^':x===0?y===0?NM:y<0?DV:0:(p=>Number.isNaN(p)?NM:p)(x**y)}[o]);
};
const nr=v=>v===null?0:v===undefined?V0:v;
const val=(c,r)=>{
const k=c+','+r,x=C.get(k);
if(!x)return null;
if(!x.f)return x.v;
if(Y.has(k))return CI;
if(x.v===undefined)x.v=nr(ev(x.a));
return x.v;
};
const fmt=v=>e(v)?v.e:typeof v==='boolean'?v?'TRUE':'FALSE':typeof v==='string'?JSON.stringify(v):v===null?'0':v+'';
for(const id of fs.readdirSync(I)){
const[m,o]=ld(fs.readFileSync(I+'/'+id+'/workbook.txt','utf8'));
C=m;
Y=cy();
fs.mkdirSync(O+'/'+id,{recursive:true});
fs.writeFileSync(O+'/'+id+'/values.txt',o.map(([f,c,r])=>f+'\t'+fmt(val(c,r))+'\n').join(''));
}
