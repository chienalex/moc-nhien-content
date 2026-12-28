/* Mộc Nhiên Video — hiệu ứng nối giữa hai đoạn.
   Mỗi hiệu ứng là một hàm GLSL nhỏ: vec4 tr(vec2 u), u gốc ở góc trên trái, giá trị 0..1.
   Có sẵn: A(q), B(q) lấy màu đoạn trước / đoạn sau; p tiến độ 0..1; e tiến độ đã làm mềm; r = rộng / cao.
   Bắt buộc: p = 0 phải ra đúng A, p = 1 phải ra đúng B, để không bị giật ở hai đầu. */
const Trans = (() => {
  const HEAD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform sampler2D ta,tb;uniform float p,e,r;
#define PI 3.14159265
vec4 A(vec2 q){return texture2D(ta,q);}
vec4 B(vec2 q){return texture2D(tb,q);}
vec2 mir(vec2 q){return 1.-abs(mod(q,2.)-1.);}
float inn(vec2 q){vec2 s=step(vec2(0.),q)*step(q,vec2(1.));return s.x*s.y;}
float hash(vec2 q){q=fract(q*vec2(123.34,345.45));q+=dot(q,q+34.345);return fract(q.x*q.y);}
float noi(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 q){return clamp((noi(q)*.55+noi(q*2.1+7.)*.28+noi(q*4.3+3.)*.17)*1.35-.17,0.,1.);}
float bump(){return sin(p*PI);}
float cut(float t,float s){return clamp((p*(1.+s)-t)/s,0.,1.);}
vec2 asp(){return r>1.?vec2(1.,1./r):vec2(r,1.);}
vec2 cen(vec2 u){return (u-.5)*asp();}
vec2 unc(vec2 c){return c/asp()+.5;}
vec2 rot(vec2 c,float a){float s=sin(a),k=cos(a);return vec2(c.x*k-c.y*s,c.x*s+c.y*k);}
vec4 S(vec2 q){return p<.5?A(mir(q)):B(mir(q));}
float half1(){return p<.5?4.*p*p*p*2.:4.*(1.-p)*(1.-p)*(1.-p)*2.;}
vec4 blk(){return vec4(0.,0.,0.,1.);}
`;
  // Lia máy: hình trôi theo hướng d, nhòe theo chiều chuyển động.
  const whip = (d) => `vec4 tr(vec2 u){vec2 d=${d};float k=half1()*(p<.5?1.:-1.);float b=bump()*bump()*.22;vec4 c=vec4(0.);for(int i=0;i<14;i++)c+=S(u+d*(k+b*(float(i)/13.-.5)));return c/14.;}`;
  // Lao tới / lùi ra: phóng hình quanh tâm, nhòe theo tia.
  const rush = (a, b, spin) => `vec4 tr(vec2 u){float k=half1();float z=p<.5?mix(1.,${a},k):mix(1.,${b},k);float w=(p<.5?1.:-1.)*k*${spin};float m=bump()*bump()*.35;vec4 c=vec4(0.);for(int i=0;i<14;i++){float t=float(i)/13.-.5;c+=S(unc(rot(cen(u),w+t*m*${spin}*.35)*z*(1.+t*m)));}return c/14.;}`;
  const wipe = (t, s) => `vec4 tr(vec2 u){return mix(A(u),B(u),cut(${t},${s}));}`;
  const push = (d) => `vec4 tr(vec2 u){vec2 q=u+${d}*e;return inn(q)>.5?A(q):B(q-${d});}`;
  // Hình khối mở rộng từ giữa; f là khoảng cách tới viền, âm là bên trong.
  const mask = (f, k) => `float shp(vec2 c){${f}}vec4 tr(vec2 u){float s=e*${k}+.0001;float d=shp(cen(u)/s)*s;float m=1.-smoothstep(-.004,.004,d);if(p<=0.)m=0.;float g=(1.-smoothstep(0.,.012,abs(d)))*step(.001,p)*step(p,.999);return mix(mix(A(u),B(u),m),vec4(1.),g*.85);}`;
  const cube = (sw) => `vec4 face(vec2 q,float a,out float z){float s=sin(a),c=cos(a),d=1.6;float x=(q.x*(1.+.5*(1.-c)/d)-.5*s)/(c-q.x*s/d);z=.5+x*s-.5*c;float k=1.+z/d;vec2 w=vec2(x,q.y*k)+.5;if(c-q.x*s/d<=0.||inn(w)<.5){z=9.;}return vec4(w,c,1.);}
vec4 tr(vec2 u){vec2 q=${sw ? 'u.yx' : 'u'}-.5;q*=1.+.25*bump();float za,zb;vec4 a=face(q,-e*PI*.5,za),b=face(q,(1.-e)*PI*.5,zb);if(za>8.&&zb>8.)return blk();vec4 c=za<zb?A(${sw ? 'a.yx' : 'a.xy'}):B(${sw ? 'b.yx' : 'b.xy'});return vec4(c.rgb*mix(.35,1.,za<zb?a.z:b.z),1.);}`;
  const flip = (sw) => `vec4 tr(vec2 u){vec2 q=${sw ? 'u.yx' : 'u'}-.5;q*=1.+.3*bump();float a=e*PI;if(e>.5)a-=PI;float s=sin(a),c=cos(a),d=1.8;float g=c-q.x*s/d;float x=q.x/g;vec2 w=vec2(x,q.y*(1.+x*s/d))+.5;if(g<=0.||inn(w)<.5)return blk();vec4 o=e<.5?A(${sw ? 'w.yx' : 'w'}):B(${sw ? 'w.yx' : 'w'});return vec4(o.rgb*mix(.4,1.,c),1.);}`;
  // Xé giấy: hai nửa tách ra, mép trắng lởm chởm.
  const tear = (n) => `vec4 tr(vec2 u){vec2 n=normalize(${n});vec2 c=cen(u);float l=dot(c,vec2(-n.y,n.x));float j=(fbm(vec2(l*9.,3.))-.5)*.09+(noi(vec2(l*60.,8.))-.5)*.012;float o=e*e*1.05;float x=dot(c,n);float h=x>j?1.:-1.;vec2 q=c;float gap=abs(x)-o;
if(p<=0.)return A(u);if(gap>j*h){vec2 w=unc(c-n*h*o);float ed=gap-j*h;if(inn(w)>.5)return mix(vec4(.96,.95,.92,1.),A(w),smoothstep(.008,.02,ed+(noi(c*90.)-.5)*.008));}
float sh=smoothstep(0.,.08,j*h-gap);return vec4(B(u).rgb*mix(.55,1.,max(sh,e)),1.);}`;

  const G = (name, ...items) => ({ name, items: items.map(([id, n, code]) => ({ id, name: n, code })) });
  const GROUPS = [
    G('Căn bản',
      ['fade', 'Hòa tan'], ['black', 'Qua đen'], ['white', 'Chớp sáng'], ['zoom', 'Phóng to'],
      ['left', 'Đẩy trái'], ['right', 'Đẩy phải', push('vec2(-1.,0.)')], ['up', 'Đẩy lên'], ['down', 'Đẩy xuống', push('vec2(0.,-1.)')],
      ['wipe', 'Quét phải'], ['wipel', 'Quét trái', wipe('1.-u.x', '.04')], ['wiped', 'Quét xuống', wipe('u.y', '.04')], ['wipeu', 'Quét lên', wipe('1.-u.y', '.04')],
      ['circle', 'Tròn mở', wipe('length(cen(u))/length(asp()*.5)', '.03')], ['circlein', 'Tròn khép', wipe('1.-length(cen(u))/length(asp()*.5)', '.03')]),
    G('Siêu mượt',
      ['rushin', 'Lao tới', rush('.3', '1.8', '0.')], ['rushout', 'Lùi ra', rush('1.9', '.35', '0.')],
      ['whipl', 'Lia trái', whip('vec2(1.,0.)')], ['whipr', 'Lia phải', whip('vec2(-1.,0.)')], ['whipu', 'Lia lên', whip('vec2(0.,1.)')], ['whipd', 'Lia xuống', whip('vec2(0.,-1.)')],
      ['whipx', 'Lia chéo', whip('vec2(.8,.8)')], ['spin', 'Xoay', rush('.9', '.9', '2.4')], ['spinin', 'Xoay lao tới', rush('.35', '1.6', '1.8')]),
    G('Phim',
      ['roll', 'Cuộn phim', 'vec4 tr(vec2 u){float g=.08,y=u.y+e*(1.+g);float b=.05*smoothstep(0.,.12,p)*smoothstep(1.,.88,p);vec4 c=y<1.?A(vec2(u.x,y)):y>1.+g?B(vec2(u.x,y-1.-g)):vec4(.05,.05,.05,1.);if(u.x<b||u.x>1.-b){float h=step(.35,fract(y*14./r*.6));float x=u.x<b?u.x/b:(1.-u.x)/b;h*=step(.25,x)*step(x,.75);return vec4(vec3(mix(.05,.85,h)),1.);}return c;}'],
      ['iris', 'Khẩu độ', 'vec4 tr(vec2 u){vec2 c=rot(cen(u),p*2.2);float d=0.;for(int i=0;i<7;i++){float a=float(i)*PI*2./7.;d=max(d,dot(c,vec2(cos(a),sin(a))));}float o=abs(p*2.-1.);float R=o*o*.85;if(p<=0.||p>=1.)return p<.5?A(u):B(u);float a7=atan(c.y,c.x)*7./PI;float m=smoothstep(R-.004,R+.004,d);vec3 bl=vec3(.05+.05*abs(fract(a7*.5+d*2.)-.5));return vec4(mix((p<.5?A(u):B(u)).rgb,bl,m),1.);}'],
      ['bars', 'Khép màn', 'vec4 tr(vec2 u){float o=abs(p*2.-1.);o=o*o*(3.-2.*o);float m=step(o*.5,abs(u.y-.5));if(p<=0.||p>=1.)m=0.;return mix(p<.5?A(u):B(u),blk(),m);}'],
      ['flash', 'Đèn flash', 'vec4 tr(vec2 u){float f=p<.35?0.:exp(-(p-.35)*7.)*(1.-smoothstep(.8,1.,p));vec4 c=p<.35?A(u):B(u);return vec4(c.rgb+f*1.4,1.);}'],
      ['burn', 'Cháy phim', 'vec4 tr(vec2 u){float n=fbm(cen(u)*5.+2.);float t=n*.7+length(cen(u))*.35;float m=cut(t,.02);float g=cut(t,.32);vec3 fire=mix(vec3(1.,.95,.6),vec3(.9,.25,.02),clamp(1.-g*1.1,0.,1.));vec3 a=mix(A(u).rgb,fire,smoothstep(.02,.5,g)*step(.0001,p));return vec4(mix(a,B(u).rgb,cut(t+.0,.12)*m),1.);}'],
      ['old', 'Phim cũ', 'vec4 tr(vec2 u){float b=bump();float f=floor(p*18.);vec2 j=vec2(hash(vec2(f,1.))-.5,(hash(vec2(f,2.))-.5)*2.)*.05*b;vec4 c=mix(A(mir(u+j)),B(mir(u+j)),smoothstep(.42,.58,p));float l=dot(c.rgb,vec3(.3,.59,.11));c.rgb=mix(c.rgb,vec3(l*1.05,l*.9,l*.68),b);float s=step(.995,noi(vec2(u.x*220.,f*3.)))+step(.985,hash(floor(u*vec2(90.*r,90.))+f));c.rgb+=s*.5*b;c.rgb*=1.-b*.25*hash(vec2(f,5.));return vec4(c.rgb,1.);}']),
    G('Nhiễu sóng',
      ['glitch', 'Giật nhiễu', 'vec4 tr(vec2 u){float b=bump();float f=floor(p*14.);float y=floor(u.y*(8.+16.*hash(vec2(f,9.))));float o=(hash(vec2(y,f))-.5)*step(.45,hash(vec2(y,f+3.)))*b*.45;float k=step(hash(vec2(y,f+7.)),smoothstep(.25,.75,p));if(p<=0.)k=0.;if(p>=1.)k=1.;vec2 q=mir(u+vec2(o,0.));vec2 d=vec2(.02*b,0.);vec3 a=vec3(A(mir(q+d)).r,A(q).g,A(mir(q-d)).b),c=vec3(B(mir(q+d)).r,B(q).g,B(mir(q-d)).b);return vec4(mix(a,c,k),1.);}'],
      ['rgb', 'Lệch màu', 'vec4 tr(vec2 u){vec2 d=vec2(.09*bump(),0.);vec3 a=vec3(A(mir(u+d)).r,A(u).g,A(mir(u-d)).b),b=vec3(B(mir(u+d)).r,B(u).g,B(mir(u-d)).b);return vec4(mix(a,b,e),1.);}'],
      ['vhs', 'Băng từ', 'vec4 tr(vec2 u){float b=bump();float w=sin(u.y*40.+p*50.)*.006*b+(noi(vec2(u.y*30.,p*40.))-.5)*.09*b;float roll=fract(u.y+half1()*.6*(p<.5?1.:-1.)+1.);vec2 q=mir(vec2(u.x+w,roll));vec4 c=p<.5?A(q):B(q);vec4 g=p<.5?A(mir(q+vec2(.015*b,0.))):B(mir(q+vec2(.015*b,0.)));c.r=g.r;c.rgb+=(hash(floor(u*vec2(180.*r,180.))+floor(p*30.))-.5)*.35*b;c.rgb*=1.-.18*b*step(.5,fract(u.y*120.));return vec4(clamp(c.rgb,0.,1.),1.);}'],
      ['ghost', 'Bóng ma', 'vec4 tr(vec2 u){float b=bump()*.16;vec3 a=(A(u).rgb*2.+A(mir(u+vec2(b,0.))).rgb+A(mir(u-vec2(b,0.))).rgb)/4.;vec3 c=(B(u).rgb*2.+B(mir(u+vec2(b,0.))).rgb+B(mir(u-vec2(b,0.))).rgb)/4.;return vec4(mix(a,c,e),1.);}'],
      ['pixel', 'Vỡ điểm ảnh', 'vec4 tr(vec2 u){float n=mix(160.,9.,sin(p*PI));vec2 g=vec2(n*r,n);vec2 q=(floor(u*g)+.5)/g;float k=smoothstep(0.,.12,p)*smoothstep(1.,.88,p);q=mix(u,q,step(.02,k));return mix(A(q),B(q),smoothstep(.4,.6,p));}'],
      ['lines', 'Sọc quét', 'vec4 tr(vec2 u){float n=36.;float i=floor(u.y*n);float d=mod(i,2.)*2.-1.;vec2 q=u+vec2(d*e,0.);return inn(q)>.5?A(q):B(q-vec2(d,0.));}']),
    G('Không gian 3D',
      ['cube', 'Khối ngang', cube(0)], ['cubev', 'Khối dọc', cube(1)], ['flip', 'Lật ngang', flip(0)], ['flipv', 'Lật dọc', flip(1)],
      ['door', 'Mở cửa', 'vec4 tr(vec2 u){float o=e*.5;vec2 q=u;bool l=u.x<.5-o,h=u.x>.5+o;if(l||h){float x=l?u.x/max(.5-o,.0001):(1.-u.x)/max(.5-o,.0001);float k=1.+e*.6*x;vec2 w=vec2(l?x*.5:1.-x*.5,(u.y-.5)/k+.5);float ed=mix(1.,.55,e*x);return vec4(A(w).rgb*ed,1.);}float z=mix(1.35,1.,e);vec2 w=(u-.5)*z+.5;return inn(w)>.5?vec4(B(w).rgb*mix(.3,1.,e),1.):blk();}'],
      ['stack', 'Chồng thẻ', 'vec4 tr(vec2 u){vec2 b=u-vec2(1.-e,0.);if(b.x>=0.&&p>0.)return B(b);float z=mix(1.,1.18,e);vec2 q=(u-.5)*z+.5;if(inn(q)<.5)return blk();float sh=mix(1.,smoothstep(-.12,0.,-b.x-.0)*.4+.6,step(.001,p));return vec4(A(q).rgb*mix(1.,.5,e)*sh,1.);}'],
      ['swap', 'Đổi chỗ', 'vec4 crd(vec2 u,float x,float z,int w){vec2 q=(u-.5-vec2(x,0.))*z+.5;if(inn(q)<.5)return vec4(0.);return w==0?A(q):B(q);}vec4 tr(vec2 u){float s=bump();float z=1.+s*.7,y=1.+s*1.3;vec4 a=crd(u,-s*.3,p<.5?z:y,0),b=crd(u,s*.3,p<.5?y:z,1);a.rgb*=p<.5?1.:1.-s*.5;b.rgb*=p<.5?1.-s*.5:1.;vec4 o=p<.5?(a.a>.5?a:b):(b.a>.5?b:a);if(p<=0.)o=a;if(p>=1.)o=b;return o.a>.5?vec4(o.rgb,1.):blk();}']),
    G('Mặt nạ',
      ['heart', 'Trái tim', mask('c.y=-c.y+.12;c.x=abs(c.x);if(c.y+c.x>1.)return sqrt(dot(c-vec2(.25,.75),c-vec2(.25,.75)))-.3535;c.y+=.45;vec2 g=c-vec2(0.,1.);vec2 h=c-.5*max(c.x+c.y,0.);if(c.y+c.x>1.)return length(c-vec2(.25,.75))-.3535;return sqrt(min(dot(g,g),dot(h,h)))*sign(c.x-c.y);', '3.4')],
      ['star', 'Ngôi sao', mask('float a=atan(c.x,-c.y);float t=PI/5.;a=abs(mod(a+t,2.*t)-t);vec2 q=length(c)*vec2(cos(a),sin(a));return dot(q-vec2(1.,0.),vec2(.384,.923));', '1.9')],
      ['diamond', 'Hình thoi', mask('return (abs(c.x)+abs(c.y)-.7)*.707;', '1.6')],
      ['hexa', 'Lục giác', mask('c=abs(c);return max(c.x*.866+c.y*.5,c.y)-.5;', '1.75')],
      ['clock', 'Kim đồng hồ', wipe('fract(atan(cen(u).x,-cen(u).y)/(2.*PI)+1.)', '.01')],
      ['split', 'Tách đôi', wipe('abs(u.x-.5)*2.', '.02')], ['splitv', 'Mở ngang', wipe('abs(u.y-.5)*2.', '.02')],
      ['diag', 'Quét chéo', wipe('(u.x+u.y)*.5', '.05')]),
    G('Tan biến',
      ['ink', 'Loang mực', wipe('fbm(cen(u)*4.+5.)', '.12')], ['dots', 'Chấm tròn', 'vec4 tr(vec2 u){vec2 c=cen(u)*18.;float d=length(fract(c)-.5);float w=u.x*.5;float R=clamp(p*1.5-w,0.,1.)*.75;return mix(A(u),B(u),p<=0.?0.:smoothstep(R+.02,R-.02,d));}'],
      ['dust', 'Hạt bụi', 'vec4 tr(vec2 u){vec2 g=floor(cen(u)*140.);float h=hash(g+3.);float t=h*.45+u.x*.55;float k=cut(t,.18);vec2 q=u+vec2(-.12,.1*(h-.5))*k*(1.-k)*3.;return mix(A(mir(q)),B(u),smoothstep(.35,.65,k));}'],
      ['paper', 'Cháy giấy', 'vec4 tr(vec2 u){float t=fbm(cen(u)*3.5+1.)*.75+u.y*.25;float k=p*1.25-t;float m=p>=1.?1.:p<=0.?0.:smoothstep(0.,.01,k-.1);float g=p<=0.?0.:smoothstep(-.02,.1,k);vec3 a=A(u).rgb*mix(1.,.06,smoothstep(.0,.6,g));a+=vec3(1.,.42,.06)*smoothstep(.6,1.,g)*1.2;return vec4(mix(a,B(u).rgb,m),1.);}'],
      ['luma', 'Theo sáng tối', 'vec4 tr(vec2 u){vec4 a=A(u);return mix(a,B(u),cut(1.-dot(a.rgb,vec3(.3,.59,.11)),.25));}'],
      ['check', 'Bàn cờ', 'vec4 tr(vec2 u){vec2 g=floor(cen(u)*9.);float t=mod(g.x+g.y,2.)*.5;vec2 f=abs(fract(cen(u)*9.)-.5);float k=clamp(p*2.-t*2.,0.,1.)*.52;return mix(A(u),B(u),p<=0.?0.:step(max(f.x,f.y),k));}'],
      ['blur', 'Nhòe mờ', 'vec4 tr(vec2 u){float b=bump()*.05;vec4 a=vec4(0.),c=vec4(0.);for(int i=0;i<20;i++){float t=float(i);vec2 o=vec2(cos(t*2.4),sin(t*2.4))*sqrt(t/20.)*b/asp();a+=A(mir(u+o));c+=B(mir(u+o));}return mix(a,c,smoothstep(.25,.75,p))/20.;}']),
    G('Gấp, xé',
      ['page', 'Lật trang', 'vec4 tr(vec2 u){float R=.12;vec2 n=normalize(vec2(1.,.35));vec2 c=vec2(u.x,u.y/r);float mx=dot(vec2(1.,1./r),n);float x=dot(c,n);float l=mix(mx+R,-R*2.6-mx*.0,e);if(p<=0.)return A(u);if(p>=1.)return B(u);float d=x-l;if(d>R){vec4 b=B(u);b.rgb*=mix(.55,1.,smoothstep(0.,.18,d-R));return vec4(b.rgb,1.);}float t=d>0.?asin(clamp(d/R,0.,1.)):0.;float back=l+(d>0.?(PI-t)*R:PI*R-d);vec2 q=c+n*(back-x);vec2 w=vec2(q.x,q.y*r);if(inn(w)>.5){vec3 k=mix(A(w).rgb,vec3(.93,.91,.87),.72);return vec4(k*(d>0.?mix(1.,.72,d/R):mix(1.,.94,clamp(-d*3.,0.,1.))),1.);}if(d>0.){vec2 g=c+n*(l+t*R-x);vec2 h=vec2(g.x,g.y*r);if(inn(h)>.5)return vec4(A(h).rgb*mix(1.,.7,d/R),1.);return B(u);}float s=smoothstep(0.,.1,-d);return vec4(A(u).rgb*mix(.75,1.,s),1.);}'],
      ['fold', 'Gấp đôi', 'vec4 tr(vec2 u){float a=e*PI;float c=cos(a);if(p<=0.)return A(u);if(p>=1.)return B(u);if(u.x<.5&&c>=0.)return A(u);if(c>0.){float x=(u.x-.5)/c;if(x<=.5)return vec4(A(vec2(.5+x,(u.y-.5)*(1.+x*sin(a)*.5)+.5)).rgb*mix(.45,1.,c),1.);return B(u);}if(u.x>=.5)return B(u);float x=(.5-u.x)/-c;if(x<=.5)return vec4(B(vec2(.5-x,(u.y-.5)*(1.+x*sin(a)*.5)+.5)).rgb*mix(.45,1.,-c),1.);return A(u);}'],
      ['fan', 'Gấp quạt', 'vec4 tr(vec2 u){float n=6.;float w=1.-e;if(p<=0.)return A(u);if(u.x>w)return B(u);float x=u.x/w;float f=fract(x*n);float d=mod(floor(x*n),2.);float s=mix(1.,d>.5?mix(.45,.9,f):mix(1.05,.7,f),smoothstep(0.,.3,e));return vec4(A(vec2(x,(u.y-.5)*(1.+.12*e*abs(d-f))+.5)).rgb*s,1.);}'],
      ['tear', 'Xé ngang', tear('vec2(.06,1.)')], ['tearv', 'Xé dọc', tear('vec2(1.,.05)')], ['tearx', 'Xé chéo', tear('vec2(.7,.7)')]),
    G('Lắc',
      ['shake', 'Rung lắc', 'vec4 tr(vec2 u){float b=bump();vec2 o=vec2(sin(p*47.),cos(p*39.))*.09*b;vec4 c=vec4(0.);for(int i=0;i<8;i++)c+=S(unc(cen(u)*(1.-.15*b))+o*(1.+float(i)*.05));return c/8.;}'],
      ['bounce', 'Nảy xuống', 'vec4 tr(vec2 u){float t=p,y;if(t<.36)y=7.5625*t*t;else if(t<.7272)y=7.5625*(t-.5454)*(t-.5454)+.75;else if(t<.909)y=7.5625*(t-.8181)*(t-.8181)+.9375;else y=7.5625*(t-.9545)*(t-.9545)+.984375;if(p>=1.)y=1.;y=min(y,1.);return p>0.&&u.y<y?B(vec2(u.x,u.y+1.-y)):vec4(A(u).rgb*mix(1.,.5,p),1.);}'],
      ['twist', 'Vặn lắc', 'vec4 tr(vec2 u){float b=bump();float a=sin(p*PI*4.)*.35*b;vec4 c=vec4(0.);for(int i=0;i<8;i++)c+=S(unc(rot(cen(u),a*(1.+float(i)*.05))*(1.-.25*b)));return c/8.;}'],
      ['beat', 'Nhịp đập', 'vec4 tr(vec2 u){float z=1.-.28*pow(abs(sin(p*PI*2.)),2.);vec2 q=(u-.5)*z+.5;return p<.5?A(q):B(q);}']),
    G('Ánh sáng',
      ['leak', 'Lóe nắng', 'vec4 tr(vec2 u){float b=bump();float x=u.x+(noi(vec2(u.y*2.5,p*3.))-.5)*.5;float g=exp(-pow((x-mix(-.4,1.4,p))*2.2,2.))*b*1.7;vec3 c=mix(A(u),B(u),e).rgb;return vec4(clamp(c+vec3(1.,.55,.18)*g+vec3(1.,.9,.6)*g*g*.6,0.,1.),1.);}'],
      ['bokeh', 'Bokeh', 'vec4 tr(vec2 u){float b=bump();vec3 c=mix(A(u),B(u),e).rgb;vec2 q=cen(u);for(int i=0;i<14;i++){float f=float(i);vec2 o=(vec2(hash(vec2(f,1.)),hash(vec2(f,2.)))-.5)*1.1;o.y-=(p-.5)*.35*(1.+hash(vec2(f,4.)));float R=.04+.09*hash(vec2(f,3.));float d=length(q-o);float m=smoothstep(R,R*.9,d)*(.45+.55*smoothstep(R*.6,R,d));c+=mix(vec3(1.,.75,.35),vec3(1.,.5,.55),hash(vec2(f,5.)))*m*.6*b;}return vec4(clamp(c,0.,1.),1.);}'],
      ['beam', 'Vệt sáng', 'vec4 tr(vec2 u){float x=(u.x+u.y*.35)/1.35;float l=mix(-.15,1.15,e);float d=x-l;vec4 c=d<0.?B(u):A(u);if(p<=0.)c=A(u);if(p>=1.)c=B(u);float g=exp(-abs(d)*16.)*smoothstep(0.,.08,p)*smoothstep(1.,.92,p);return vec4(clamp(c.rgb+vec3(1.,.93,.78)*g*1.3,0.,1.),1.);}'],
      ['glow', 'Bừng sáng', 'vec4 tr(vec2 u){float b=bump();b*=b;vec4 c=mix(A(u),B(u),smoothstep(.4,.6,p));vec4 g=vec4(0.);for(int i=0;i<12;i++){float t=float(i)/12.;vec2 q=mix(u,vec2(.5),t*.6*b);g+=p<.5?A(q):B(q);}g/=12.;return vec4(clamp(c.rgb+g.rgb*g.rgb*b*2.2,0.,1.),1.);}']),
    G('Méo',
      ['swirl', 'Xoáy nước', 'vec4 tr(vec2 u){vec2 c=cen(u);float d=length(c);float k=max(0.,1.-d/.75);float a=k*k*9.*bump()*(p<.5?1.:-1.);vec2 q=mir(unc(rot(c,a)));return mix(A(q),B(q),smoothstep(.4,.6,p));}'],
      ['wave', 'Sóng', 'vec4 tr(vec2 u){float b=bump();vec2 q=mir(u+vec2(sin(u.y*16.+p*14.),cos(u.x*14.+p*12.))*.06*b);return mix(A(q),B(q),e);}'],
      ['ripple', 'Gợn nước', 'vec4 tr(vec2 u){vec2 c=cen(u);float d=length(c);float b=bump();vec2 q=mir(u+c/max(d,.001)*sin(d*42.-p*22.)*.03*b);return mix(A(q),B(q),cut(clamp(d/.72,0.,1.),.5));}'],
      ['bulge', 'Phồng', 'vec4 tr(vec2 u){vec2 c=cen(u);float d=length(c);float k=bump();vec2 q=mir(unc(c*mix(1.,pow(min(d*1.5,1.5)+.02,1.4),k)));return mix(A(q),B(q),smoothstep(.35,.65,p));}'],
      ['squeeze', 'Bóp ngang', 'vec4 tr(vec2 u){float s=abs(p*2.-1.);s=1.-(1.-s)*(1.-s);float x=(u.x-.5)/max(s,.002)+.5;if(x<0.||x>1.)return blk();return p<.5?A(vec2(x,u.y)):B(vec2(x,u.y));}'],
      ['kaleido', 'Vạn hoa', 'vec4 tr(vec2 u){float b=smoothstep(0.,.35,p)*smoothstep(1.,.65,p);vec2 c=rot(cen(u),p*2.);float a=atan(c.y,c.x);float s=PI/3.;a=abs(mod(a,2.*s)-s);vec2 k=length(c)*vec2(cos(a),sin(a));vec2 q=mir(unc(mix(cen(u),k,b)));return mix(A(q),B(q),smoothstep(.35,.65,p));}']),
    G('Lát cắt',
      ['blinds', 'Rèm dọc', wipe('fract(u.x*8.)', '.04')], ['blindsh', 'Rèm ngang', wipe('fract(u.y*10.)', '.04')],
      ['slices', 'So le dọc', 'vec4 tr(vec2 u){float n=6.;float i=floor(u.x*n);float k=smoothstep(0.,1.,clamp(p*1.6-i/n*.6-.0,0.,1.));float d=mod(i,2.)*2.-1.;vec2 q=u+vec2(0.,d*k);return inn(q)>.5?A(q):B(q-vec2(0.,d));}'],
      ['bricks', 'So le ngang', 'vec4 tr(vec2 u){float n=7.;float i=floor(u.y*n);float k=smoothstep(0.,1.,clamp(p*1.6-hash(vec2(i,4.))*.6,0.,1.));float d=mod(i,2.)*2.-1.;vec2 q=u+vec2(d*k,0.);return inn(q)>.5?A(q):B(q-vec2(d,0.));}'],
      ['tiles', 'Ô lật', 'vec4 tr(vec2 u){vec2 n=vec2(4.,max(2.,floor(4./r+.5)));vec2 g=floor(u*n),f=fract(u*n)-.5;float k=clamp(p*1.7-(g.x/n.x+g.y/n.y)*.35,0.,1.);float c=cos(k*PI);float x=f.x/max(abs(c),.001);if(abs(x)>.5)return blk();vec2 q=(g+vec2(x+.5,f.y+.5))/n;vec4 o=c>0.?A(q):B(q);return vec4(o.rgb*mix(.5,1.,abs(c)),1.);}'],
      ['rings', 'Vòng xoay', 'vec4 tr(vec2 u){vec2 c=cen(u);float n=7.;float i=floor(length(c)*n/.72);float d=mod(i,2.)*2.-1.;float a=d*bump()*(1.+i*.18)*1.2;vec2 q=mir(unc(rot(c,p<.5?a:-a)));float k=clamp(p*1.8-i/n*.7-.05,0.,1.);if(p<=0.)k=0.;if(p>=1.)k=1.;return mix(A(q),B(q),smoothstep(.3,.7,k));}'],
      ['boxes', 'Ô ngẫu nhiên', 'vec4 tr(vec2 u){vec2 g=floor(cen(u)*8.+20.);return mix(A(u),B(u),cut(hash(g*.37+1.1),.12));}']),
  ];
  const ITEMS = GROUPS.flatMap((g) => g.items);
  const byId = new Map(ITEMS.map((x) => [x.id, x]));

  function glMixer() {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const vs = sh(gl.VERTEX_SHADER, 'attribute vec2 q;varying vec2 v;void main(){v=vec2(q.x*.5+.5,.5-q.y*.5);gl_Position=vec4(q,0.,1.);}');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = [0, 1].map((i) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    });
    const progs = new Map();
    function program(id) {
      if (progs.has(id)) return progs.get(id);
      const pr = gl.createProgram();
      gl.attachShader(pr, vs);
      const fs = sh(gl.FRAGMENT_SHADER, `${HEAD}${byId.get(id).code}\nvoid main(){gl_FragColor=vec4(tr(v).rgb,1.);}`);
      gl.attachShader(pr, fs);
      gl.bindAttribLocation(pr, 0, 'q');
      gl.linkProgram(pr);
      let o = null;
      if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
        o = { pr };
        for (const n of ['ta', 'tb', 'p', 'e', 'r']) o[n] = gl.getUniformLocation(pr, n);
      } else if (!gl.isContextLost()) console.error('Hiệu ứng', id, gl.getShaderInfoLog(fs));
      progs.set(id, o);
      return o;
    }
    return {
      lost: () => gl.isContextLost(),
      draw(id, a, b, W, H, p, e) {
        const o = program(id);
        if (!o) return null;
        if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
        gl.viewport(0, 0, W, H);
        gl.useProgram(o.pr);
        [a, b].forEach((img, i) => {
          gl.activeTexture(gl.TEXTURE0 + i);
          gl.bindTexture(gl.TEXTURE_2D, tex[i]);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        });
        gl.uniform1i(o.ta, 0); gl.uniform1i(o.tb, 1);
        gl.uniform1f(o.p, p); gl.uniform1f(o.e, e); gl.uniform1f(o.r, W / H);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return cv;
      },
    };
  }

  /** Trả về hàm (ctx, W, H, a, b, type, p) trộn hai khung hình a, b (canvas cỡ W×H) vào ctx. */
  function createMixer() {
    let gl; // chỉ tạo WebGL khi thật sự cần
    return (ctx, W, H, a, b, type, p) => {
      const e = p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2;
      ctx.globalAlpha = 1;
      if (byId.get(type)?.code) {
        if (gl === undefined || gl?.lost()) gl = glMixer();
        const out = gl && gl.draw(type, a, b, W, H, p, e);
        if (out) { ctx.drawImage(out, 0, 0); return; }
      }
      if (type === 'black' || type === 'white') {
        ctx.drawImage(p < .5 ? a : b, 0, 0);
        ctx.globalAlpha = 1 - Math.abs(p * 2 - 1);
        ctx.fillStyle = type === 'black' ? '#000' : '#fff';
        ctx.fillRect(0, 0, W, H);
      } else if (type === 'left') {
        ctx.drawImage(a, -e * W, 0); ctx.drawImage(b, (1 - e) * W, 0);
      } else if (type === 'up') {
        ctx.drawImage(a, 0, -e * H); ctx.drawImage(b, 0, (1 - e) * H);
      } else if (type === 'wipe') {
        ctx.drawImage(a, 0, 0);
        const x = Math.round(e * W);
        if (x > 0) ctx.drawImage(b, 0, 0, x, H, 0, 0, x, H);
      } else {
        const k = type === 'zoom' ? 1 + e * .6 : 1;
        ctx.drawImage(a, (W - W * k) / 2, (H - H * k) / 2, W * k, H * k);
        ctx.globalAlpha = p;
        ctx.drawImage(b, 0, 0);
      }
      ctx.globalAlpha = 1;
    };
  }

  return { GROUPS, ITEMS, createMixer, name: (id) => byId.get(id)?.name || 'Hòa tan' };
})();
