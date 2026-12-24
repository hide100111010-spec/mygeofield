// 座標計算（平面直角座標 ⇔ 緯度経度、GRS80。国土地理院の計算式）
(function(g){
const a=6378137,F=298.257222101,m0=.9999,n=1/(2*F-1),R=Math.PI/180;
const p=k=>n**k;
const A=[1+p(2)/4+p(4)/64,-3/2*(n-p(3)/8-p(5)/64),15/16*(p(2)-p(4)/4),-35/48*(p(3)-5/16*p(5)),315/512*p(4),-693/1280*p(5)];
const al=[0,n/2-2/3*p(2)+5/16*p(3)+41/180*p(4)-127/288*p(5),13/48*p(2)-3/5*p(3)+557/1440*p(4)+281/630*p(5),61/240*p(3)-103/140*p(4)+15061/26880*p(5),49561/161280*p(4)-179/168*p(5),34729/80640*p(5)];
const be=[0,n/2-2/3*p(2)+37/96*p(3)-p(4)/360-81/512*p(5),p(2)/48+p(3)/15-437/1440*p(4)+46/105*p(5),17/480*p(3)-37/840*p(4)-209/4480*p(5),4397/161280*p(4)-11/504*p(5),4583/161280*p(5)];
const de=[0,2*n-2/3*p(2)-2*p(3)+116/45*p(4)+26/45*p(5)-2854/675*p(6),7/3*p(2)-8/5*p(3)-227/45*p(4)+2704/315*p(5)+2323/945*p(6),56/15*p(3)-136/35*p(4)-1262/105*p(5)+73814/2835*p(6),4279/630*p(4)-332/35*p(5)-399572/14175*p(6),4174/315*p(5)-144838/6237*p(6),601676/22275*p(6)];
const Z=[0,[33,129.5],[33,131],[36,132+1/6],[33,133.5],[36,134+1/3],[36,136],[36,137+1/6],[36,138.5],[36,139+5/6],[40,140+5/6],[44,140.25],[44,142.25],[44,144.25],[26,142],[26,127.5],[26,124],[26,131],[20,136],[26,154]];
const Ab=m0*a/(1+n)*A[0];
const S0=f=>{let s=A[0]*f;for(let j=1;j<6;j++)s+=A[j]*Math.sin(2*j*f);return m0*a/(1+n)*s};
const k=2*Math.sqrt(n)/(1+n);
function toXY(lat,lon,z){const[f0,l0]=Z[z],f=lat*R,dl=(lon-l0)*R,s=Math.sin(f);
 const t=Math.sinh(Math.atanh(s)-k*Math.atanh(k*s)),tb=Math.sqrt(1+t*t);
 const xi=Math.atan2(t,Math.cos(dl)),et=Math.atanh(Math.sin(dl)/tb);let x=xi,y=et;
 for(let j=1;j<6;j++){x+=al[j]*Math.sin(2*j*xi)*Math.cosh(2*j*et);y+=al[j]*Math.cos(2*j*xi)*Math.sinh(2*j*et)}
 return{X:Ab*x-S0(f0*R),Y:Ab*y}}
function toLL(X,Y,z){const[f0,l0]=Z[z],xi=(X+S0(f0*R))/Ab,et=Y/Ab;let x=xi,y=et;
 for(let j=1;j<6;j++){x-=be[j]*Math.sin(2*j*xi)*Math.cosh(2*j*et);y-=be[j]*Math.cos(2*j*xi)*Math.sinh(2*j*et)}
 const c=Math.asin(Math.sin(x)/Math.cosh(y));let f=c;for(let j=1;j<7;j++)f+=de[j]*Math.sin(2*j*c);
 return{lat:f/R,lon:l0+Math.atan2(Math.sinh(y),Math.cos(x))/R}}
// 1度あたりの距離(m)
function mpd(lat){const s=Math.sin(lat*R),e2=2/F-1/F/F,w=1-e2*s*s;return{n:a*(1-e2)/w**1.5*R,e:a*Math.cos(lat*R)/Math.sqrt(w)*R}}
// from から to への北・東成分(m)、距離、真方位
function delta(f,t){const m=mpd((f.lat+t.lat)/2),N=(t.lat-f.lat)*m.n,E=(t.lon-f.lon)*m.e;return{N,E,d:Math.hypot(N,E),b:(Math.atan2(E,N)/R+360)%360}}
function shift(q,N,E){const m=mpd(q.lat);return{lat:q.lat+N/m.n,lon:q.lon+E/m.e}}

// ---- 取り込みの読み取り ----
const nk=s=>String(s??'').normalize('NFKC').trim();
const num=s=>{const v=nk(s).replace(/[,\s]/g,'').replace(/^[−‐ー▲△]/,'-');return v!==''&&isFinite(v)?+v:NaN};
function decode(buf){try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{return new TextDecoder('shift_jis').decode(buf)}}
function csv(t){const o=[];let r=[],c='',q=false;t=t.replace(/^\uFEFF/,'');
 for(let i=0;i<t.length;i++){const h=t[i];if(q){if(h==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=h}
  else if(h==='"')q=true;else if(h===','||h==='\t'){r.push(c);c=''}else if(h==='\n'){r.push(c);o.push(r);r=[];c=''}else if(h!=='\r')c+=h}
 if(c||r.length){r.push(c);o.push(r)}return o.filter(x=>x.some(y=>y.trim()))}
// 文字列→Shift_JIS（SIMA用）。使えない文字は ? にして知らせる
let SJ;function sjis(t){if(!SJ){SJ=new Map;const d=new TextDecoder('shift_jis');for(let a=0x81;a<=0xFC;a++){if(a>0x9F&&a<0xE0)continue;for(let b=0x40;b<=0xFC;b++){if(b===0x7F)continue;const c=d.decode(new Uint8Array([a,b]));if(c.length===1&&c!=='\uFFFD'&&!SJ.has(c))SJ.set(c,[a,b])}}for(let a=0xA1;a<=0xDF;a++)SJ.set(String.fromCharCode(0xFF61+a-0xA1),[a])}
 const o=[],bad=new Set;for(const c of t){const n=c.charCodeAt(0);if(n<0x80)o.push(n);else{const v=SJ.get(c);if(v)o.push(...v);else{o.push(63);bad.add(c)}}}return{buf:new Uint8Array(o),bad:[...bad]}}
const ZONE='ⅠⅡⅢⅣⅤⅥⅦⅧⅨ';
function zoneOf(s,d){s=String(s??'');const i=ZONE.indexOf(s.trim()[0]);if(s.trim()&&i>=0)return i+1;const m=nk(s).match(/\d+/);const v=m?+m[0]:0;return v>=1&&v<=19?v:d}
function kindOf(fn){const b=nk(fn).toUpperCase();if(/(^|[^A-Z])(S_S|T_S|TT_S)_\d/.test(b))return'節点';if(/(^|[^A-Z])(TH|H)_\d/.test(b))return'補助点';if(/(^|[^A-Z])(TKT|TT|T)_\d/.test(b))return'多角点';if(/(^|[^A-Z])(TKS|S)_\d/.test(b))return'三角点';return'基準点'}
function mk(o){const l=toLL(o.X,o.Y,o.zone);return{...o,...l,id:`${o.name}|${o.X.toFixed(3)}|${o.Y.toFixed(3)}`}}
// 国土地理院「基準点成果等閲覧サービス」のKML。緯度経度（表示用の値）を平面直角座標に直す
function readKml(t,fn,zone){let L;
 if(/^\s*\{/.test(t))L=(JSON.parse(t).features||[]).filter(f=>f.geometry?.type==='Point').map(f=>({A:Object.fromEntries(Object.entries(f.properties||{}).map(([k,v])=>[nk(k),nk(v)])),nm:f.properties?.name,c:f.geometry.coordinates}));
 else{const d=new DOMParser().parseFromString(t,'text/xml');if(d.querySelector('parsererror'))throw Error('KMLを読めません。書き出し直してください');const tx=(e,n)=>e.getElementsByTagNameNS('*',n)[0]?.textContent||'';
  L=[...d.getElementsByTagNameNS('*','Placemark')].map(e=>{const A={};for(const m of tx(e,'description').matchAll(/<tr>\s*<td>(.*?)<\/td>\s*<td>(.*?)<\/td>\s*<\/tr>/g))A[nk(m[1])]=nk(m[2].replace(/<[^>]*>/g,''));return{A,nm:tx(e,'name'),c:tx(e,'coordinates').trim().split(',')}})}
 return gsiPts(L,fn,zone)}
function gsiPts(L,fn,zone){const out=[],bad=[];let lv=0;
 L.forEach(({A,nm:n0,c},i)=>{const lo=num(c[0]),la=num(c[1]),nm=nk(n0||A['点名']).replace(/\s+/g,'');
  if(/水準点/.test(A['種別']||'')){lv++;return}if(!nm||!(la>20&&la<46&&lo>122&&lo<154)){bad.push(`${i+1}番目`);return}
  const q=toXY(la,lo,zone),g=/^[1-4]級/.exec(A['等級']||'')?.[0]||'',ad=A['助言番号']||'',m=/^([HR])(\d+)/.exec(ad),y=m?(m[1]==='H'?1988:2018)+ +m[2]:null,stop=/停止|不良/.test(A['成果状態']||'');
  // 正常＝平成28年の地震に対応済みの成果。停止＝地震の後、改定されていない成果
  out.push(mk({name:nm,X:q.X,Y:q.Y,z:null,zone,kind:/街区三角/.test(A['種別'])?'三角点':/街区多角/.test(A['種別'])?'多角点':g?g+'基準点':'基準点',addr:'',mat:'',code:A['成果ID']||'',day:'',dead:'',dat:A['成果区分']||'',fix:false,gsi:1,adv:ad,org:A['計画機関名']||'',wk:A['作業内容']||'',stop,era0:stop&&!(y>2016)?'pre16':'post16',src:fn}))});
 return{pts:out,bad,lv,n:L.length}}
// 国土交通省の道路基準点（国道の距離標）。緯度経度の度分秒を平面直角座標に直す
function readRoad(rows,H,fn,zone){const out=[],bad=[],ix=n=>H.indexOf(n);
 for(let i=1;i<rows.length;i++){const g=n=>nk(rows[i][ix(n)]),v=k=>{const d=num(g(k+'(度)')),m=num(g(k+'(分)')),s=num(g(k+'(秒)'));return m>=0&&m<60&&s>=0&&s<60?d+m/60+s/3600:NaN},la=v('緯度'),lo=v('経度'),nm=g('地点標名称'),rt=g('路線'),of=g('事務所');
  if(!nm||!(la>20&&la<46&&lo>122&&lo<154)){bad.push(`${i+1}行目`);continue}
  // 長崎県は1系、そのほかの九州は2系
  const z=/^長崎/.test(of)?1:/^九州/.test(g('地方整備局'))?2:zone,q=toXY(la,lo,z),x=[/現道/.test(g('現旧新区分'))?'':g('現旧新区分'),/^0*$/.test(g('補助番号'))?'':'補助'+g('補助番号')].filter(Boolean).join('・'),h=num(g('標高')),how=g('緯度経度取得方法'),pr=g('緯度経度適用パラメータ');
  out.push(mk({name:`${/国道/.test(g('道路種別'))?`国道${+rt||rt}号`:'高速'+rt} ${nm}k${x?`(${x})`:''}`,X:q.X,Y:q.Y,z:isNaN(h)?null:h,zone:z,kind:'道路基準点',addr:of,mat:'距離標のそばの金属鋲',code:g('ucode'),day:g('業務完了日'),dead:'',dat:'世界測地系',fix:false,how:how+(/TKY2JGD/i.test(pr)?'（日本測地系から変換）':''),src:fn}))}
 return{pts:out,bad}}
function readCsv(t,fn,zone,kind){const rows=csv(t),out=[],bad=[];if(!rows.length)return{pts:out,bad};
 const D=rows[0].map(nk);if(D.includes('地点標名称')&&D.includes('緯度(度)'))return readRoad(rows,D,fn,zone);
 // 閲覧サービスの座標を一覧にしたCSV。KMLと同じ扱いにする（ふつうのCSVとして読むと、ほかの点と重複する）
 if(D.includes('助言番号')&&D.includes('緯度')&&D.includes('経度')){const g=(r,n)=>r[D.indexOf(n)]??'';return{...gsiPts(rows.slice(1).filter(r=>r.some(x=>x)).map(r=>({A:Object.fromEntries(D.map((h,i)=>[h,nk(r[i]??'')])),nm:g(r,'点名'),c:[g(r,'経度'),g(r,'緯度')]})),fn,zone),gsi:true}}
 const H=rows[0].map(nk),f=(...n)=>{for(const x of n){const i=H.findIndex(h=>x instanceof RegExp?x.test(h):h===x);if(i>=0)return i}return-1};
 let c={name:f('街区点・補助点名称','点名','点名称','名称',/点.*名/,/点番/,/^名/),X:f('X座標','X',/^X/i),Y:f('Y座標','Y',/^Y/i),cX:f('補正後X座標'),cY:f('補正後Y座標'),cz:f('補正後標高'),z:f('標高',/^(Z|H|標高)/i),dead:f('廃点情報'),zone:f('座標系'),dat:f('測地系'),addr:f('所在地'),mat:f('材質区分',/材質|標識/),code:f('基準点コード'),day:f('測量年月日'),kd:f('種別'),era:f('成果の時期'),chk:f('数値の確認'),pf:f('PDF'),ps:f('PDFサイズ')};
 let st=1;if(c.X<0||c.Y<0||c.name<0){const r=rows[0],k=r.findIndex((_,i)=>i>0&&!isNaN(num(r[i]))&&!isNaN(num(r[i+1])));if(k<0)return{pts:out,bad:['見出し行に 点名・X座標・Y座標 が見つかりません']};c=Object.fromEntries(Object.keys(c).map(x=>[x,-1]));c.name=k-1;c.X=k;c.Y=k+1;c.z=k+2;st=0}
 const K=kind||kindOf(fn);
 for(let i=st;i<rows.length;i++){const r=rows[i],g=x=>c[x]>=0?r[c[x]]:'';let X=num(g('cX')),Y=num(g('cY')),fix=true;if(!X||!Y){X=num(g('X'));Y=num(g('Y'));fix=false}
  const name=nk(g('name'));if(!name||isNaN(X)||isNaN(Y)||Math.abs(X)>1e6||Math.abs(Y)>1e6||(!X&&!Y)){bad.push(`${i+1}行目`);continue}
  const z=num(fix?g('cz')||g('z'):g('z')),rX=num(g('X')),rY=num(g('Y')),ap=fix&&!isNaN(rX)&&!isNaN(rY)&&Math.abs(X-rX)+Math.abs(Y-rY)>.0005,tk=nk(g('dat'));
  out.push(mk({name,X,Y,z:isNaN(z)?null:z,zone:zoneOf(g('zone'),zone),kind:kind||nk(g('kd'))||K,...(nk(g('era'))==='地震前'?{era0:'pre16'}:nk(g('era'))==='補正済み'?{era0:'post16'}:{}),...(nk(g('chk'))?{chk:nk(g('chk'))}:{}),...(nk(g('pf'))?{pf:nk(g('pf')).split('/').pop(),ps:+nk(g('ps'))||0}:{}),addr:nk(g('addr')),mat:/^\d$/.test(nk(g('mat')))?'区分'+nk(g('mat')):nk(g('mat')),code:nk(g('code')),day:nk(g('day')),dead:nk(g('dead')),dat:tk==='2'?'世界測地系':tk==='1'?'日本測地系':tk,fix,...(ap?{X0:rX,Y0:rY,zfix:!!nk(g('cz'))}:{}),src:fn}))}
 return{pts:out,bad}}
function readSima(t,fn,zone,kind){const by=new Map,pts=[],lots=[];let L=null;
 for(const ln of t.split(/\r?\n/)){const r=ln.split(',').map(s=>s.trim());
  if(r[0]==='A01'){const X=num(r[3]),Y=num(r[4]);if(isNaN(X)||isNaN(Y))continue;const z=num(r[5]);const q=mk({name:nk(r[2])||r[1],X,Y,z:isNaN(z)?null:z,zone,kind:kind||'基準点',addr:'',src:fn});by.set(r[1],q);pts.push(q)}
  else if(r[0]==='D00')L={name:nk(r[2])||r[1],v:[]};else if(r[0]==='B01'&&L){const q=by.get(r[1]);if(q)L.v.push(q)}
  else if(r[0]==='D99'&&L){if(L.v.length>2)lots.push(L);L=null}}
 return{pts,lots}}
// PDFの文字から座標の候補を拾う
const NUM='([+\\-−]?\\s?\\d{1,3}(?:,?\\d{3})*\\.\\d{2,4})';
function pdfCands(lines){const out=[],full=lines.map(nk).join('\n');
 const nm=full.match(/(?:街区点名|基準点名|点\s*名\s*称|点\s*名|名\s*称)\s*[:：]?\s*([^\s:：]{2,20})/);
 const x=full.match(new RegExp('X\\s*(?:座標)?\\s*(?:\\(m\\))?\\s*[=:]?\\s*'+NUM)),y=full.match(new RegExp('Y\\s*(?:座標)?\\s*(?:\\(m\\))?\\s*[=:]?\\s*'+NUM));
 const v=s=>num(s.replace(/\s/g,'').replace('−','-'));
 if(x&&y)out.push({name:nm?nm[1]:'',X:v(x[1]),Y:v(y[1])});
 else for(const l of lines.map(nk)){const m=l.match(new RegExp('^\\s*(\\S.*?)\\s+'+NUM+'\\s+'+NUM));if(m){const w=m[1].split(/\s+/);const X=v(m[2]),Y=v(m[3]);if(Math.abs(X)>300&&Math.abs(Y)>300)out.push({name:w[w.length-1],X,Y})}}
 return out}
// GeoJSON を少しずつ読んで Feature を1件ずつ渡す
class FeatureScanner{constructor(cb){this.cb=cb;this.b='';this.i=0;this.d=0;this.q=false;this.e=false;this.s=-1}
 push(t){this.b+=t;const b=this.b,L=b.length;let{i,d,q,e,s}=this;
  for(;i<L;i++){const c=b.charCodeAt(i);if(q){if(e)e=false;else if(c===92)e=true;else if(c===34)q=false;continue}
   if(c===34)q=true;else if(c===123){d++;if(d===2)s=i}else if(c===125){if(d===2&&s>=0){const o=b.slice(s,i+1);s=-1;if(o.includes('"Feature"'))this.cb(JSON.parse(o))}d--}}
  const cut=s>=0?s:i;this.b=b.slice(cut);this.i=i-cut;this.s=s>=0?0:-1;this.d=d;this.q=q;this.e=e}}
// ---- 法務省 登記所備付地図データ（地図XML） ----
// push(文字列) を繰り返し、筆が1つ読めるたびに cb(輪郭[[X,Y,…]…], 属性) を呼ぶ。任意座標なら head.arb=true
class MojXml{constructor(cb){this.cb=cb;this.b='';this.h={};this.P=new Map;this.C=new Map;this.F=new Map;this.o=null;this.st=0}
 push(t){let b=this.b+t;// 最後のタグの手前で切る。「<X>」と数値の間で切ると座標が抜ける
  const e=Math.max(0,b.lastIndexOf('<')),rest=b.slice(e);b=b.slice(0,e);
  if(!this.h.ok){const m=k=>b.match(new RegExp('<'+k+'>([^<]*)<'))?.[1];if(!b.includes('<空間属性>')&&b.length<2e4){this.b=b+rest;return}const z=nk(m('座標系')||'');this.h={ok:1,map:m('地図名')||'',city:m('市区町村名')||'',code:m('市区町村コード')||'',geo:m('測地系判別')||'',zone:+(z.match(/公共座標(\d+)系/)?.[1]||0)};if(!this.h.zone){this.h.arb=true;return}}
  this.b=rest;const re=/<(?:zmn:)?(X|Y|大字名|丁目名|小字名|予備名|地番|精度区分|座標値種別)>([^<]*)|<(?:zmn:)?(GM_Point|GM_Curve|GM_Surface|筆) id="([^"]*)"|<(?:zmn:)?(GM_PointRef\.point|GM_CompositeCurve\.generator|形状) idref="([^"]*)"|<(?:zmn:)?(GM_Ring|筆界未定構成筆|\/筆界未定構成筆|\/筆)>/g;let m;
  while(m=re.exec(b)){const k=m[1]||m[3]||m[5]||m[7],v=m[2]??m[4]??m[6];switch(k){
   case'X':this.x=+v;break;
   case'Y':if(this.k==='P')this.P.set(this.id,[this.x,+v]);else if(this.k==='C')this.o.push([this.x,+v]);break;
   case'GM_Point':this.k='P';this.id=v;break;
   case'GM_Curve':this.k='C';this.C.set(v,this.o=[]);break;
   case'GM_Surface':this.k='F';this.F.set(v,this.o=[]);break;
   case'GM_PointRef.point':if(this.k==='C')this.o.push(v);break;
   case'GM_Ring':if(this.k==='F')this.o.push([]);break;
   case'GM_CompositeCurve.generator':if(this.k==='F'&&this.o.length)this.o[this.o.length-1].push(v);break;
   case'筆':this.k='H';this.o={};this.sub=false;break;
   case'筆界未定構成筆':this.sub=true;break;case'/筆界未定構成筆':this.sub=false;break;
   case'形状':if(this.k==='H'&&!this.sub)this.o.f=v;break;
   case'/筆':if(this.k==='H'){const f=this.F.get(this.o.f);this.cb(f?f.map(r=>this.ring(r)).filter(r=>r.length>5):[],this.o);this.k=''}break;
   default:if(this.k==='H'&&!this.sub)this.o[k]=v}}}
 ring(ids){const cs=ids.map(i=>(this.C.get(i)||[]).map(p=>typeof p==='string'?this.P.get(p):p).filter(Boolean)).filter(c=>c.length),same=(a,b)=>a&&b&&Math.abs(a[0]-b[0])<5e-4&&Math.abs(a[1]-b[1])<5e-4,o=[];
  cs.forEach((c,i)=>{const L=o[o.length-1],a=c[0],z=c[c.length-1];let rev;if(!i){const n=cs[1];rev=!!n&&!(same(z,n[0])||same(z,n[n.length-1]))&&(same(a,n[0])||same(a,n[n.length-1]))}else rev=!same(L,a)&&same(L,z);for(const p of rev?c.slice().reverse():c)if(!same(p,o[o.length-1]))o.push(p)});
  return o.flat()}}
// ---- ZIP・シェープファイル ----
const inflate=(b,f)=>new Response(b.stream().pipeThrough(new DecompressionStream(f)));
async function unzip(file){const tail=await file.slice(Math.max(0,file.size-66000)).arrayBuffer(),v=new DataView(tail);let e=tail.byteLength-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('zipを開けませんでした');
 if(v.getUint32(e+16,true)===0xFFFFFFFF||v.getUint16(e+10,true)===0xFFFF)throw Error('4GBを超えるzipは直接読めません。展開してからフォルダごと追加してください');const n=v.getUint16(e+10,true),size=v.getUint32(e+12,true),off=v.getUint32(e+16,true),d=await file.slice(off,off+size).arrayBuffer(),c=new DataView(d),out=[];let p=0;
 for(let i=0;i<n;i++){const fl=c.getUint16(p+8,true),m=c.getUint16(p+10,true),cs=c.getUint32(p+20,true),us=c.getUint32(p+24,true),nl=c.getUint16(p+28,true),xl=c.getUint16(p+30,true),cl=c.getUint16(p+32,true),lo=c.getUint32(p+42,true),nb=new Uint8Array(d,p+46,nl),name=fl&0x800?new TextDecoder().decode(nb):decode(nb);p+=46+nl+xl+cl;
  if(!name.endsWith('/')&&!name.includes('__MACOSX'))out.push({name:name.split('/').pop(),size:us,async raw(){const h=new DataView(await file.slice(lo,lo+30).arrayBuffer()),s=lo+30+h.getUint16(26,true)+h.getUint16(28,true),b=file.slice(s,s+cs);if(m&&m!==8)throw Error('対応していない圧縮形式です');return m?inflate(b,'deflate-raw').body:b.stream()},async file(){const h=new DataView(await file.slice(lo,lo+30).arrayBuffer()),s=lo+30+h.getUint16(26,true)+h.getUint16(28,true),b=file.slice(s,s+cs);if(m&&m!==8)throw Error('対応していない圧縮形式です');return new File([m?await inflate(b,'deflate-raw').blob():b],this.name)}})}return out}
// 圧縮なしのzipを作る
const CT=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^c>>>1:c>>>1;t[i]=c>>>0}return t})();
function zipStore(ent){const P=[],C=[];let off=0,cl=0;for(const[name,data]of ent){const u=new Uint8Array(data.buffer?data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength):data),nb=new TextEncoder().encode(name);let c=~0;for(let i=0;i<u.length;i++)c=CT[(c^u[i])&255]^c>>>8;c=~c>>>0;
  const h=(cen)=>{const b=new Uint8Array((cen?46:30)+nb.length),v=new DataView(b.buffer);let p=0;const s=x=>{v.setUint16(p,x,true);p+=2},l=x=>{v.setUint32(p,x,true);p+=4};l(cen?0x02014b50:0x04034b50);if(cen)s(20);s(20);s(0x800);s(0);s(0);s(33);l(c);l(u.length);l(u.length);s(nb.length);s(0);if(cen){s(0);s(0);s(0);l(0);l(off)}b.set(nb,p);return b};
  const L=h(0),Z=h(1);P.push(L,u);C.push(Z);cl+=Z.length;off+=L.length+u.length}
 const e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,ent.length,true);e.setUint16(10,ent.length,true);e.setUint32(12,cl,true);e.setUint32(16,off,true);return new Blob([...P,...C,e.buffer],{type:'application/zip'})}
function dbf(buf,enc){const v=new DataView(buf),n=v.getUint32(4,true),hl=v.getUint16(8,true),rl=v.getUint16(10,true),td=new TextDecoder(enc||'shift_jis'),f=[];let o=1;for(let p=32;p<hl-1&&v.getUint8(p)!==13;p+=32){const b=new Uint8Array(buf,p,11),z=b.indexOf(0),l=v.getUint8(p+16);f.push({k:td.decode(b.subarray(0,z<0?11:z)),o,l});o+=l}
 return{n,keys:f.map(x=>x.k),get:(i,k)=>{const q=f.find(x=>x.k===k);return q?td.decode(new Uint8Array(buf,hl+i*rl+q.o,q.l)).trim():''}}}
function*shp(buf){const v=new DataView(buf);let p=100,i=0;while(p+12<=buf.byteLength){const len=v.getInt32(p+4)*2,q=p+8,t=v.getInt32(q,true);const rs=[];if(t%10===5&&t<30){const np=v.getInt32(q+36,true),nt=v.getInt32(q+40,true),b=q+44+np*4;for(let k=0;k<np;k++){const s=v.getInt32(q+44+k*4,true),e=k+1<np?v.getInt32(q+48+k*4,true):nt,r=[];for(let j=s;j<e;j++)r.push(v.getFloat64(b+j*16,true),v.getFloat64(b+j*16+8,true));rs.push(r)}}yield{i:i++,rs};p=q+len}}
// ---- 熊本地震の座標補正（国土地理院 PatchJGD 用パラメータ） ----
const KURUME={"3986":[[2432,2433],[2436,2437]],"3987":[[2431,2437]],"3988":[[2430,2438]],"3989":[[2430,2440]],"3990":[[2431,2442]],"3991":[[2431,2445]],"3992":[[2433,2448]],"3993":[[2434,2449]],"3994":[[2434,2449]],"3995":[[2434,2434],[2436,2452]],"3996":[[2436,2458]],"3997":[[2438,2458]],"3998":[[2438,2458]],"3999":[[2438,2457]],"4000":[[2440,2458]],"4001":[[2440,2458]],"4002":[[2444,2458]],"4003":[[2446,2458]],"4004":[[2446,2450]]};
const cell=(la,lo)=>[Math.floor(la*120+1e-9),Math.floor((lo-100)*80+1e-9)];
const inKurume=(la,lo)=>{const[y,x]=cell(la,lo);return!!KURUME[y]?.some(r=>x>=r[0]&&x<=r[1])};
const meshKey=c=>{const n=k=>+c[k];return[(+c.slice(0,2)*80)+n(4)*10+n(6),(+c.slice(2,4)*80)+n(5)*10+n(7)]};
// box=[南,北,西,東]（度）を渡すと、その範囲だけ残す（全国版は大きいため）
function readPar(t,box){const m={};let n=0;for(const l of t.split(/\r?\n/)){const r=l.match(/^\s*(\d{8})\s+([-+]?[\d.]+)\s+([-+]?[\d.]+)/);if(r){const[y,x]=meshKey(r[1]);if(box&&(y/120<box[0]||y/120>box[1]||x/80+100<box[2]||x/80+100>box[3]))continue;m[y+','+x]=[+r[2],+r[3]];n++}}return{m,n}}
// メッシュ四隅の値から補間。四隅がそろわない場所は適用範囲外(null)
function patch(par,la,lo){const fy=la*120,fx=(lo-100)*80,y=Math.floor(fy),x=Math.floor(fx),u=fx-x,w=fy-y,q=[[y,x],[y,x+1],[y+1,x],[y+1,x+1]].map(k=>par[k.join(',')]);if(q.some(z=>!z))return null;const f=i=>(1-w)*((1-u)*q[0][i]+u*q[1][i])+w*((1-u)*q[2][i]+u*q[3][i]);return[f(0),f(1)]}
const api={zipStore,unzip,inflate,dbf,shp,inKurume,readPar,patch,toXY,toLL,mpd,delta,shift,nk,num,decode,csv,readCsv,readKml,readSima,pdfCands,FeatureScanner,MojXml,sjis,mk,kindOf,zoneOf,R};
if(typeof module!=='undefined')module.exports=api;else g.Geo=api;
})(this);
