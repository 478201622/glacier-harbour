'use strict'
const screenV="#version 300 es\nprecision highp float;\nout vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,.0,1.);}"
const shadowF="#version 300 es\nprecision highp float;\nin vec4 tint,param;in vec3 wp;uniform float upperLimit;uniform sampler2D spruceMap;void main(){if(upperLimit>0.&&wp.z>upperLimit)discard;if(abs(param.w*255.-21.)<.43&&texture(spruceMap,vec2(tint.r,1.-tint.g)).a<.4)discard;}"
const skies="#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DShadow;\nuniform vec3 eye,front,up,right,sun,sx,sy,focus;\nuniform float aspect,lens,time,rangeZ,lightSize,exposure;\nuniform vec4 light,season;\nuniform vec2 viewport;\nuniform int pass,palette;\nconst float PI=3.141592654;\n#define DAY light.x\n#define EVE light.y\n#define NIGHT light.z\n#define SNOW light.w\n#define ICE (season.y+season.z)\n#define FEST season.z\n#define THAW season.w\nconst vec3 honey=vec3(1.,.425,.126);\nfloat sat(float x){return clamp(x,0.,1.);}\nfloat hash(vec2 p){\n vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));\n p3+=dot(p3,p3.yzx+33.33);\n return fract((p3.x+p3.y)*p3.z);\n}\nfloat noise2(vec2 uv){\n vec2 p=floor(uv),t=fract(uv);t=t*t*(3.-2.*t);\n return mix(mix(hash(p),hash(p+vec2(1.,0.)),t.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),t.x),t.y);\n}\nfloat field(vec2 p){\n mat2 r=mat2(1.656,1.047,-1.047,1.656);\n return .528*noise2(p)+.264*noise2(r*p+1.7)+.135*noise2(r*r*p-13.7)+.073*noise2(r*r*r*p+7.);\n}\nvec3 horizon(){\n return DAY*vec3(.734,.829,.902)+EVE*vec3(.95,.66,.438)+NIGHT*vec3(.071,.162,.264)+SNOW*vec3(.473,.585,.713);\n}\nvec3 keyTone(){\n return DAY*vec3(1.,.905,.779)+EVE*vec3(1.,.593,.327)+NIGHT*vec3(.179,.299,.462)+SNOW*vec3(.45,.545,.677);\n}\nvec3 encode(vec3 x){\n x=max(vec3(.0),x*exposure);\n vec3 y=x*(x+.112)/(x*(.982*x+.365)+.201);\n return sqrt(clamp(y,vec3(.0),vec3(1.)));\n}\nvec4 clipV(vec3 p){\n vec3 v=p-eye;\n float z=dot(v,front);\n return vec4(dot(v,right)*lens/aspect,dot(v,up)*lens,z*1.0000394-.06800134,z);\n}\nvec3 shadowCoord(vec3 p){\n vec3 v=p-focus;\n return vec3(vec2(dot(v,sx),dot(v,sy))/lightSize,-dot(v,sun)/rangeZ);\n}\nin vec2 uv;\nout vec4 C;\nuniform sampler2D detail;\nfloat starLayer(vec2 q,float count,float key){\n vec2 p=q*count,i=floor(p);\n float a=hash(i+key);\n vec2 u=fract(p)-.5+.58*vec2(hash(i-1.6)-.5,hash(i+1.6)-.5);\n float s=.024+.083*pow(a,10.);\n float pix=clamp(length(fwidth(p))*.34,.002,.19);\n return (1.-smoothstep(0.,s+pix,length(u)))*smoothstep(.874,1.,a)*(.83+.17*sin(5.3*a*time+key))*(s/(s+pix));\n}\n// Vertically stratified light along two travelling, folded curtains.\n// Arclength varies with height. The same ray evaluated in the opposite\n// hemisphere gives the exact planar reflection of the curtain.\nvec3 aurora(vec3 d,float phase){\n float a=atan(d.x,d.y),h=asin(clamp(d.z,-.9999,.9999));\n vec2 wind=vec2(time*.023+phase*3.21,time*.0089);\n float fold=.111*sin(3.*a+.29*phase+wind.x)+.044*sin(8.*a+wind.x*1.63-phase)+.021*sin(16.*a-wind.x*1.1+phase);\n float bottom=.273+.109*phase+.087*sin(a*2.-wind.x*.45+phase*4.05)+fold*(1.0-.16*phase);\n bottom+=.034*sin(a*17.+phase+wind.x*.67)+.019*cos(a*24.1+wind.x*2.41+phase*2.73);\n float amp=.53+.34*sin(a*4.-phase*4.65+wind.x*1.04)+.11*sin(17.*a+wind.x);\n vec3 glow=vec3(0.);\n for(int i=0;i<7;i++){\n    float j=float(i)/6.-.5;\n    float x=a+j*.071+.127*(h-.31)+.029*sin(6.*a+2.*h+wind.x);\n    float ripple=.015*sin(19.*x+wind.x*1.8)+.013*sin(x*42.-wind.x*1.37)+.043*(noise2(vec2(13.*x+wind.x,.39*phase))-.5);\n    float y=(h-bottom-ripple-.11*j*(.6+sin(9.*x+wind.x*1.33)))*(.90+.41*cos(x*2.+wind.x));\n    float curtain=smoothstep(-.009,.022,y)*exp(-max(0.,y)*8.24);\n    float volume=exp(-4.0*abs(y-.039))*smoothstep(-.16,.01,y)*.088;\n    float shaft=noise2(vec2(162.*x-wind.x*1.56,wind.y+.53*j));\n    float filament=.26+.564*noise2(vec2(62.*x-wind.x,wind.y+.57*j))+.437*shaft+.291*noise2(vec2(337.*x-wind.x*2.7,wind.y*2.));\n    float foldglint=.64+.39*noise2(vec2(18.*x+wind.x*2.75,phase))+.27*sin(22.*x+wind.x);\n    vec3 jade=mix(vec3(.027,1.05,.55),vec3(.31,.299,.983),phase*.83);\n    vec3 iris=mix(vec3(.301,.117,.69),vec3(.82,.137,1.09),phase);\n    vec3 tint=mix(jade,iris,sat(smoothstep(.035,.22,y)+.34*phase));\n    glow+=(curtain*filament*foldglint+volume)*tint;\n }\n float crown=1.-smoothstep(1.32,1.51,h);\n return glow*(.013+.242*amp)*crown;\n}\nuniform float showcase,indoor;\nvoid main(){\n vec2 k=uv*2.-1.;\n vec3 d=normalize(front+(k.x*aspect*right+k.y*up)/lens);\n float z=clamp(d.z,0.,1.),solar=max(0.,dot(d,sun));\n vec3 zen=DAY*vec3(.081,.204,.369)+EVE*vec3(.095,.161,.237)+NIGHT*vec3(.003,.009,.043)+SNOW*vec3(.181,.265,.414);\n vec3 low=horizon();\n vec3 sky=mix(low,zen,pow(smoothstep(-.04,.904,z),.304));\n float west=smoothstep(-.8,.9,-d.x);\n sky+=EVE*vec3(.493,.205,.059)*exp(-abs(z-.067)*7.)*(.48+.93*west);\n sky*=1.-.11*EVE*(1.-west);\n sky+=vec3(.312,.126,.056)*EVE*pow(west,4.)*exp(-z*3.43);\n sky+=vec3(1.,.626,.267)*(.116*pow(solar,12.)+.47*pow(solar,138.)+2.3*smoothstep(.9998,.99993,solar))*(DAY+EVE);\n vec2 q=d.xy/(.057+z);\n vec2 drift=vec2(time*.00034,0.);\n vec3 wind=texture(detail,q*vec2(.054,.103)+drift).rgb;\n float silk=texture(detail,q*vec2(.092,.249)+wind.rr*.084+drift*.96).r;\n float cloud=smoothstep(.438-SNOW*.212,.842-SNOW*.15,wind.r*.58+silk*.42)*smoothstep(.018,.18,z);\n if(NIGHT>.001&&z>.0){\n   vec2 s=d.xy/(.93+z);\n   vec2 band=vec2(d.x-.32*d.z,d.z+.39*d.x-.535);\n   float chi=texture(detail,band*.63).r;\n   float dust=pow(chi,2.)*exp(-8.9*abs(band.y-.11*sin(band.x*3.2)));\n   vec3 cosmos=vec3(.118,.129,.247)*dust;\n   cosmos+=vec3(1.,.906,.868)*(starLayer(s,103.,6.1)*.85+starLayer(s,192.,12.11)*(.36+dust));\n   float moon=distance(d,normalize(vec3(-.423,.897,.282)));\n   cosmos+=vec3(.981,.925,.82)*(.041*exp(-moon*6.)+.138*exp(-moon*35.)+(1.-smoothstep(.0171,.0188,moon))*(.74+.57*texture(detail,d.xz*3.).r));\n   if(ICE>.001){\n     cosmos+=(aurora(d,0.)+aurora(d,1.)*(.69+.28*FEST))*ICE;\n     cosmos+=vec3(.02,.046,.059)*exp(-12.*abs(z-.291));\n   }\n   sky=sky*(1.-.21*NIGHT)+cosmos*NIGHT*smoothstep(.006,.157,z);\n }\n vec3 veil=vec3(1.14,1.16,1.19)*DAY+vec3(1.18,.794,.624)*EVE+vec3(.066,.107,.192)*NIGHT+vec3(.817,.884,.951)*SNOW;\n sky=mix(sky,veil,cloud*(.66*DAY+.615*EVE+.245*NIGHT+.856*SNOW));\n float deck=smoothstep(.353,.691,wind.r*.66+silk*.34)*smoothstep(.062,.344,z);\n sky*=1.-deck*(.162*DAY+.146*EVE+.079*SNOW);\n sky+=vec3(.174,.108,.063)*west*EVE*deck;\n if(showcase>.5&&indoor<.5){\n    vec2 q=k-vec2(.095,.062);\n    float fall=exp(-1.5*dot(q,q));\n    vec3 paper=mix(vec3(.079,.133,.186),vec3(.497,.626,.697),fall);\n    vec3 blue=mix(vec3(.009,.025,.054),vec3(.062,.151,.246),fall);\n    vec3 infinity=mix(paper,blue,NIGHT);\n    vec3 clouds=mix(infinity,sky*vec3(.69,.76,.84),(.065+.364*NIGHT)*smoothstep(.04,.53,d.z));\n    sky=clouds*(1.-.118*k.y);\n }\n C=vec4(encode(sky),1.);\n}\n"
const geomV="#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DShadow;\nuniform vec3 eye,front,up,right,sun,sx,sy,focus;\nuniform float aspect,lens,time,rangeZ,lightSize,exposure;\nuniform vec4 light,season;\nuniform vec2 viewport;\nuniform int pass,palette;\nconst float PI=3.141592654;\n#define DAY light.x\n#define EVE light.y\n#define NIGHT light.z\n#define SNOW light.w\n#define ICE (season.y+season.z)\n#define FEST season.z\n#define THAW season.w\nconst vec3 honey=vec3(1.,.425,.126);\nfloat sat(float x){return clamp(x,0.,1.);}\nfloat hash(vec2 p){\n vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));\n p3+=dot(p3,p3.yzx+33.33);\n return fract((p3.x+p3.y)*p3.z);\n}\nfloat noise2(vec2 uv){\n vec2 p=floor(uv),t=fract(uv);t=t*t*(3.-2.*t);\n return mix(mix(hash(p),hash(p+vec2(1.,0.)),t.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),t.x),t.y);\n}\nfloat field(vec2 p){\n mat2 r=mat2(1.656,1.047,-1.047,1.656);\n return .528*noise2(p)+.264*noise2(r*p+1.7)+.135*noise2(r*r*p-13.7)+.073*noise2(r*r*r*p+7.);\n}\nvec3 horizon(){\n return DAY*vec3(.734,.829,.902)+EVE*vec3(.95,.66,.438)+NIGHT*vec3(.071,.162,.264)+SNOW*vec3(.473,.585,.713);\n}\nvec3 keyTone(){\n return DAY*vec3(1.,.905,.779)+EVE*vec3(1.,.593,.327)+NIGHT*vec3(.179,.299,.462)+SNOW*vec3(.45,.545,.677);\n}\nvec3 encode(vec3 x){\n x=max(vec3(.0),x*exposure);\n vec3 y=x*(x+.112)/(x*(.982*x+.365)+.201);\n return sqrt(clamp(y,vec3(.0),vec3(1.)));\n}\nvec4 clipV(vec3 p){\n vec3 v=p-eye;\n float z=dot(v,front);\n return vec4(dot(v,right)*lens/aspect,dot(v,up)*lens,z*1.0000394-.06800134,z);\n}\nvec3 shadowCoord(vec3 p){\n vec3 v=p-focus;\n return vec3(vec2(dot(v,sx),dot(v,sy))/lightSize,-dot(v,sun)/rangeZ);\n}\nvec3 portFinish(int d,vec3 base,int materialId){\nivec3 rgb=ivec3(round(base*255.));\nint id=(rgb.r<<16)+(rgb.g<<8)+rgb.b;\nif(d==1||d==7){switch(id){\ncase 12076088:return (palette==0?vec3(110.,89.,78.)/255.:palette==1?vec3(80.,104.,120.)/255.:palette==2?vec3(146.,103.,69.)/255.:vec3(149.,68.,55.)/255.);\ncase 10826793:return (palette==0?vec3(96.,81.,76.)/255.:palette==1?vec3(70.,92.,108.)/255.:palette==2?vec3(128.,87.,58.)/255.:vec3(133.,60.,50.)/255.);\ncase 8660519:return (palette==0?vec3(60.,81.,77.)/255.:palette==1?vec3(53.,73.,86.)/255.:palette==2?vec3(95.,72.,60.)/255.:vec3(109.,57.,49.)/255.);\ncase 14062152:return (palette==0?vec3(134.,119.,96.)/255.:palette==1?vec3(137.,150.,155.)/255.:palette==2?vec3(173.,130.,89.)/255.:vec3(152.,116.,86.)/255.);\ncase 3035738:return (palette==0?vec3(59.,97.,91.)/255.:palette==1?vec3(51.,77.,93.)/255.:palette==2?vec3(98.,90.,73.)/255.:vec3(75.,85.,81.)/255.);\ncase 3298377:return (palette==0?vec3(61.,92.,85.)/255.:palette==1?vec3(65.,90.,96.)/255.:palette==2?vec3(80.,84.,71.)/255.:vec3(81.,83.,74.)/255.);\ncase 10507570:return (palette==0?vec3(132.,86.,55.)/255.:palette==1?vec3(121.,93.,73.)/255.:palette==2?vec3(137.,96.,61.)/255.:vec3(136.,81.,56.)/255.);\ncase 7878433:return (palette==0?vec3(105.,70.,54.)/255.:palette==1?vec3(94.,80.,73.)/255.:palette==2?vec3(112.,70.,50.)/255.:vec3(113.,64.,49.)/255.);\ncase 4072737:return (palette==0?vec3(56.,46.,41.)/255.:palette==1?vec3(48.,50.,55.)/255.:palette==2?vec3(64.,46.,38.)/255.:vec3(61.,44.,39.)/255.);\ncase 13536851:return (palette==0?vec3(180.,137.,97.)/255.:palette==1?vec3(169.,137.,110.)/255.:palette==2?vec3(180.,137.,97.)/255.:vec3(183.,134.,88.)/255.);\ncase 5582371:return (palette==0?vec3(78.,60.,50.)/255.:palette==1?vec3(69.,64.,67.)/255.:palette==2?vec3(84.,58.,43.)/255.:vec3(83.,55.,45.)/255.);\ncase 16179898:return (palette==0?vec3(213.,206.,185.)/255.:palette==1?vec3(215.,213.,201.)/255.:palette==2?vec3(225.,209.,180.)/255.:vec3(223.,212.,186.)/255.);\ncase 14400913:return (palette==0?vec3(190.,178.,154.)/255.:palette==1?vec3(191.,190.,187.)/255.:palette==2?vec3(205.,183.,151.)/255.:vec3(210.,189.,160.)/255.);\ncase 11029556:return (palette==0?vec3(128.,88.,69.)/255.:palette==1?vec3(101.,91.,85.)/255.:palette==2?vec3(133.,87.,62.)/255.:vec3(141.,80.,59.)/255.);\ncase 7878444:return (palette==0?vec3(102.,67.,57.)/255.:palette==1?vec3(85.,75.,70.)/255.:palette==2?vec3(114.,73.,51.)/255.:vec3(107.,62.,50.)/255.);\ncase 14721874:return vec3(194.,153.,98.)/255.;\ncase 12940101:return (palette==0?vec3(105.,131.,122.)/255.:palette==1?vec3(120.,135.,139.)/255.:palette==2?vec3(181.,125.,84.)/255.:vec3(168.,114.,82.)/255.);\ncase 10036524:return (palette==0?vec3(121.,66.,57.)/255.:palette==1?vec3(97.,73.,73.)/255.:palette==2?vec3(117.,72.,47.)/255.:vec3(135.,61.,50.)/255.);\ncase 16758609:return vec3(255.,193.,120.)/255.;\ncase 16757082:return vec3(255.,194.,129.)/255.;\ncase 16767130:return vec3(255.,214.,158.)/255.;\ncase 16762484:return vec3(236.,187.,134.)/255.;\ncase 14775865:return vec3(191.,123.,75.)/255.;\ncase 16771004:return vec3(255.,223.,177.)/255.;\ncase 16751431:return vec3(243.,160.,91.)/255.;\ndefault:break;}}\nif(d==2||d==7){switch(id){\ncase 12141109:return (palette==0?vec3(116.,76.,61.)/255.:palette==1?vec3(83.,102.,116.)/255.:palette==2?vec3(121.,83.,57.)/255.:vec3(146.,68.,53.)/255.);\ncase 10106925:return (palette==0?vec3(97.,63.,52.)/255.:palette==1?vec3(67.,82.,93.)/255.:palette==2?vec3(102.,72.,50.)/255.:vec3(121.,57.,46.)/255.);\ncase 13271601:return (palette==0?vec3(145.,115.,84.)/255.:palette==1?vec3(137.,141.,137.)/255.:palette==2?vec3(155.,115.,73.)/255.:vec3(148.,115.,82.)/255.);\ncase 11283746:return (palette==0?vec3(132.,56.,43.)/255.:palette==1?vec3(128.,58.,48.)/255.:palette==2?vec3(131.,64.,49.)/255.:vec3(137.,52.,38.)/255.);\ncase 742244:return (palette==0?vec3(49.,85.,83.)/255.:palette==1?vec3(52.,73.,84.)/255.:palette==2?vec3(78.,83.,77.)/255.:vec3(59.,83.,80.)/255.);\ncase 16752972:return vec3(250.,192.,129.)/255.;\ncase 16759379:return vec3(255.,191.,119.)/255.;\ncase 9724995:return (palette==0?vec3(131.,98.,73.)/255.:palette==1?vec3(120.,98.,83.)/255.:palette==2?vec3(136.,97.,69.)/255.:vec3(136.,92.,65.)/255.);\ncase 7423280:return (palette==0?vec3(102.,73.,53.)/255.:palette==1?vec3(95.,79.,69.)/255.:palette==2?vec3(106.,72.,51.)/255.:vec3(106.,68.,49.)/255.);\ncase 15524552:return vec3(220.,216.,201.)/255.;\ndefault:break;}}\nif(d==3||d==7){switch(id){\ncase 10761764:return (palette==0?vec3(72.,98.,91.)/255.:palette==1?vec3(75.,96.,110.)/255.:palette==2?vec3(114.,78.,56.)/255.:vec3(141.,69.,52.)/255.);\ncase 9719604:return (palette==0?vec3(121.,84.,59.)/255.:palette==1?vec3(108.,87.,73.)/255.:palette==2?vec3(126.,83.,56.)/255.:vec3(128.,80.,58.)/255.);\ncase 5319203:return (palette==0?vec3(73.,55.,46.)/255.:palette==1?vec3(65.,58.,55.)/255.:palette==2?vec3(80.,51.,41.)/255.:vec3(78.,52.,41.)/255.);\ncase 12813391:return (palette==0?vec3(157.,119.,83.)/255.:palette==1?vec3(144.,128.,111.)/255.:palette==2?vec3(163.,120.,81.)/255.:vec3(160.,120.,85.)/255.);\ncase 13603152:return vec3(184.,145.,96.)/255.;\ncase 16760419:return vec3(255.,202.,134.)/255.;\ndefault:break;}}\nif(d==5||d==7){switch(id){\ncase 12598610:return vec3(168.,47.,56.)/255.;\ncase 11940407:return vec3(159.,40.,40.)/255.;\ncase 15246931:return vec3(205.,153.,91.)/255.;\ncase 16758093:return vec3(255.,193.,122.)/255.;\ndefault:break;}}\nif((d==4||d==7)&&materialId==5&&base.r>base.g*2.32)return (palette==0?vec3(112.,71.,54.)/255.:palette==1?vec3(75.,97.,108.)/255.:palette==2?vec3(116.,76.,53.)/255.:vec3(135.,59.,48.)/255.)*(base.r/.623);\nif((d==4||d==6)&&materialId==5)return mix(base,vec3(dot(base,vec3(.252,.656,.092))),.29);\nreturn base;}\nlayout(location=0)in vec3 P;\nlayout(location=1)in vec4 N;\nlayout(location=2)in vec4 Color;\nlayout(location=3)in vec4 Material;\nuniform vec4 pose[64];\nuniform float size[64];\nuniform vec4 rot[24],shift[24];\nuniform int skin,district;\nuniform vec3 pitchRoll;\nout vec3 wp,localPoint,wn,baseN;\nout vec4 tint,param;\nout float indirect,occlusion;\nvec3 qrotate(vec4 q,vec3 v){return v+2.*cross(q.xyz,q.w*v+cross(q.xyz,v));}\nmat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}\nvoid main(){\n vec4 tr=pose[gl_InstanceID];\n vec3 v=P,n=N.xyz;\n indirect=0.;occlusion=1.;\n if(skin>0){\n    int j=clamp(int(round(N.w*127.)),0,23);\n    v=qrotate(rot[j],v)+shift[j].xyz;\n    n=qrotate(rot[j],n);\n }else{\n    indirect=max(0.,N.w);\n    occlusion=1.+min(0.,N.w)*.68;\n }\n if(abs(Material.w*255.-13.)<.24){\n    float gust=sin(time*5.87+P.z*5.1+P.x*13.)+.41*sin(time*10.12-P.z*5.3+P.y*8.);\n    v.xy+=vec2(.036,.019)*gust;v.z+=.035*gust;\n }\n v*=size[gl_InstanceID];\n localPoint=P;baseN=N.xyz;\n v.xz=turn(pitchRoll.x)*v.xz;n.xz=turn(pitchRoll.x)*n.xz;\n v.yz=turn(pitchRoll.y)*v.yz;n.yz=turn(pitchRoll.y)*n.yz;\n v.xy=turn(tr.w)*v.xy;n.xy=turn(tr.w)*n.xy;\n wp=v+tr.xyz;wn=n;tint=Color;param=Material;\n if(district>0&&pass!=1)tint.rgb=portFinish(district,Color.rgb,int(Material.w*255.+.5));\n gl_Position=pass==1?vec4(shadowCoord(wp),1.):clipV(wp);\n}\n"
const mainF="#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DShadow;\nuniform vec3 eye,front,up,right,sun,sx,sy,focus;\nuniform float aspect,lens,time,rangeZ,lightSize,exposure;\nuniform vec4 light,season;\nuniform vec2 viewport;\nuniform int pass,palette;\nconst float PI=3.141592654;\n#define DAY light.x\n#define EVE light.y\n#define NIGHT light.z\n#define SNOW light.w\n#define ICE (season.y+season.z)\n#define FEST season.z\n#define THAW season.w\nconst vec3 honey=vec3(1.,.425,.126);\nfloat sat(float x){return clamp(x,0.,1.);}\nfloat hash(vec2 p){\n vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));\n p3+=dot(p3,p3.yzx+33.33);\n return fract((p3.x+p3.y)*p3.z);\n}\nfloat noise2(vec2 uv){\n vec2 p=floor(uv),t=fract(uv);t=t*t*(3.-2.*t);\n return mix(mix(hash(p),hash(p+vec2(1.,0.)),t.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),t.x),t.y);\n}\nfloat field(vec2 p){\n mat2 r=mat2(1.656,1.047,-1.047,1.656);\n return .528*noise2(p)+.264*noise2(r*p+1.7)+.135*noise2(r*r*p-13.7)+.073*noise2(r*r*r*p+7.);\n}\nvec3 horizon(){\n return DAY*vec3(.734,.829,.902)+EVE*vec3(.95,.66,.438)+NIGHT*vec3(.071,.162,.264)+SNOW*vec3(.473,.585,.713);\n}\nvec3 keyTone(){\n return DAY*vec3(1.,.905,.779)+EVE*vec3(1.,.593,.327)+NIGHT*vec3(.179,.299,.462)+SNOW*vec3(.45,.545,.677);\n}\nvec3 encode(vec3 x){\n x=max(vec3(.0),x*exposure);\n vec3 y=x*(x+.112)/(x*(.982*x+.365)+.201);\n return sqrt(clamp(y,vec3(.0),vec3(1.)));\n}\nvec4 clipV(vec3 p){\n vec3 v=p-eye;\n float z=dot(v,front);\n return vec4(dot(v,right)*lens/aspect,dot(v,up)*lens,z*1.0000394-.06800134,z);\n}\nvec3 shadowCoord(vec3 p){\n vec3 v=p-focus;\n return vec3(vec2(dot(v,sx),dot(v,sy))/lightSize,-dot(v,sun)/rangeZ);\n}\nin vec3 wp,localPoint,wn,baseN;\nuniform float upperLimit;\nin vec4 tint,param;\nin float indirect,occlusion;\nuniform highp sampler2DShadow shade,shadeB,moveDepth;\nuniform mat3 axisA,axisB;\nuniform float lightFade;\nuniform highp sampler2D inkBook,refl,detail,glaze,spruceMap,surfaceMap;\nuniform vec3 localCenter,beacon,boat;\nuniform vec4 point[6],pointHue[6];\nuniform vec2 beam;\nuniform float mobile,showcase,indoor,part,blendOut,planeZ,reflectedNow,dressing;\nuniform int isGlass,phaseMask,subject;\nuniform float distantLobby;\nuniform vec4 band;\nout vec4 C;\nfloat mapLight(vec3 p,vec3 face,mat3 axis,highp sampler2DShadow mapTex){\n vec3 co=vec3((p-focus)*axis)/vec3(lightSize,lightSize,rangeZ);\n float edge=max(abs(co.x),abs(co.y));\n if(edge>.999||abs(co.z)>1.)return 1.;\n vec3 q=co*.5+.5;\n float px=1./float(textureSize(mapTex,0).x);\n // Match the receiver plane at each PCF tap. Grazing sunlight must not\n // etch the texel grid into a perfectly flat dressed stone.\n vec3 plane=face*axis;\n float direction=plane.z>0.?-1.:1.;\n float nd=max(.152,abs(plane.z));\n vec2 slope=plane.xy*(direction/nd)*lightSize/rangeZ;\n float offset=(.021+(.81*(abs(plane.x)+abs(plane.y))/nd+.175)*(2.*lightSize*px));\n q.z-=min(.74,offset)/(rangeZ*2.);\n float r=0.;\n if(pass==0){\n   for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){\n      vec2 shift=vec2(float(i),float(j))*px*1.05;\n      r+=texture(mapTex,q+vec3(shift,dot(slope,shift)));\n   }\n   r/=9.;\n }else r=texture(mapTex,q);\n return mix(r,1.,smoothstep(.93,.996,edge));\n}\nfloat shadeAt(vec3 p,vec3 n,vec3 face,float nd){\n vec3 sampleP=p+n*(showcase>.5?.017:.045);\n float r=mapLight(sampleP,face,axisA,shade);\n if(lightFade>.0001)r=mix(r,mapLight(sampleP,face,axisB,shadeB),lightFade);\n if(mobile>.1){\n   vec3 u=p+n*.018-localCenter;\n   vec3 c=vec3(dot(u,sx)/18.,dot(u,sy)/18.,-dot(u,sun)/rangeZ)*.5+.5;\n   if(all(greaterThan(c,vec3(0.)))&&all(lessThan(c,vec3(1.)))){\n     c.z-=(.018+.014*(1.-nd))/(2.*rangeZ);\n     r*=texture(moveDepth,c);\n   }\n }\n return r;\n}\nfloat fifth(float t){float f=t*t;return t*f*f;}\nvec3 frostView(vec3 rd){\n return horizon()*(.52+.12*rd.z)+vec3(.107,.27,.5)*pow(max(0.,rd.z),2.)*(1.-NIGHT*.72);\n}\nvec2 mapping(vec3 p,vec3 n){\n vec3 a=abs(n);return a.z>max(a.x,a.y)?p.xy:a.x>a.y?p.yz:p.xz;\n}\nvec3 icebay(vec3 v,float dist){\n vec2 uv=gl_FragCoord.xy/viewport,xy=wp.xy;\n float frozen=ICE;\n vec2 swell=texture(detail,xy*vec2(.013,.079)+vec2(time*.0065,time*.0121)).gb\n           +texture(detail,xy*vec2(.021,.125)-vec2(.0035*time,.013*time)).gb-1.;\n vec2 line=texture(detail,xy*vec2(.047,.36)+vec2(-time*.0091,time*.017)).gb-.5;\n vec4 q=texture(glaze,xy*.0192);\n vec4 z=texture(detail,xy*vec2(.063,.032));\n vec2 cap=texture(detail,xy*vec2(.087,.873)+vec2(time*.0131,time*.0334)).gb-.5;\n // Low swells cross shorter wind ripples. Preserve ripple contrast in\n // the distance by sampling filtered heights, not just the normal map.\n vec2 wind=xy*vec2(.017,.118)+vec2(.003,-.018)*time;\n float chop=texture(detail,wind+.052*swell).r;\n float lift=texture(detail,xy*vec2(.0102,.0281)+vec2(.015,.021)*time).r;\n vec2 drift=xy+vec2(2.7*lift,1.88*lift+.28*chop);\n float a=texture(glaze,(drift+vec2(.089,-.821)*time)*vec2(.0147,.0199)).a-.5;\n float b=texture(glaze,(mat2(.942,.336,-.336,.942)*drift+vec2(-.061,-.654)*time)*vec2(.0243,.0345)).a-.5;\n float c=texture(glaze,(mat2(.983,-.182,.182,.983)*xy+vec2(.116,-.344)*time)*vec2(.052,.069)).a-.5;\n float ripples=clamp(a*1.15+b*.74+c*.631+(chop-.5)*.48+(lift-.5)*.34,-1.,1.);\n vec2 perturb=swell*.168+line*.088+cap*.064+vec2(.018*a-.013*b,.043*ripples);\n vec2 dp=xy-boat.xy;\n float wake=exp(-abs(length(dp*vec2(1.,1.28))-5.6)*.89)*(.5+.5*cos(3.5*length(dp)-time*2.5));\n perturb+=wake*normalize(dp+vec2(.01))*.25;\n vec2 dn=mix(perturb,(z.gb-.5)*.016+swell*.0035,frozen);\n vec3 nn=normalize(vec3(dn,1.));\n float nod=max(.0,dot(v,nn));\n float fres=fifth(1.-nod);\n vec2 reflected=uv+dn*vec2(.139,.244)*(1.-.73*smoothstep(85.,335.,dist));\n vec3 image=(reflectedNow>.5&&planeZ<.1)?texture(refl,clamp(reflected,vec2(.001),vec2(.999))).rgb:encode(frostView(reflect(-v,nn)));\n // The unfrozen bay receives sky and shore separately. The sea at a steep\n // viewing angle is much less chromatic than the meltwater under the falls.\n float shelf=smoothstep(-120.,-51.,xy.y+8.6*(z.r-.5));\n float farSky=smoothstep(.11,.83,nod);\n float variation=.932+.09*z.r+.068*q.b+.093*line.g;\n vec3 pool=(vec3(.129,.213,.261)*DAY+vec3(.157,.131,.116)*EVE\n           +vec3(.015,.028,.041)*NIGHT+vec3(.197,.289,.364)*SNOW);\n pool*=variation*(1.-.28*shelf);\n pool+=shelf*vec3(.001,.013,.009)*(1.-NIGHT);\n vec3 mirror=mix(pool,vec3(.082,.163,.201)*(.45+.44*z.r)*(1.-.57*NIGHT),frozen);\n vec3 key=keyTone();\n float sunRing=pow(max(0.,dot(normalize(v+sun),nn)),mix(131.,230.,frozen));\n float clarity=mix(.154+.287*(1.-farSky)+.39*fres,.745+.216*fres,frozen);\n vec3 tintRef=mix(vec3(.94,.971,.982),vec3(.987,.966,.927),EVE);\n float reflLuma=dot(image,vec3(.2126,.7152,.0722));\n vec3 weather=mix(vec3(reflLuma),image,.62+.33*frozen);\n vec3 ink=mix(encode(mirror),weather*tintRef,clarity);\n float waterWeight=(1.-frozen)*(.86-.53*NIGHT)*(.73+.27*farSky);\n ink+=waterWeight*vec3(.059,.071,.079)*ripples;\n ink+=waterWeight*(.068+.021*SNOW)*smoothstep(.45,.92,ripples+line.y*.3)*vec3(.91,.969,1.);\n ink+=waterWeight*vec3(.029,.026,.02)*smoothstep(.54,.76,lift)*EVE;\n float crest=smoothstep(.075,.459,line.r*.44+line.g*.38+cap.r*.37-.096*swell.r);\n ink+=vec3(.092,.103,.113)*crest*(1.-frozen)*(.858-.58*NIGHT);\n ink*=1.-(1.-frozen)*.109*smoothstep(.088,.47,-cap.g-.38*line.g);\n ink+=sunRing*key*(.73-.48*frozen)*(1.-.55*SNOW);\n float lane=length((xy-vec2(-2.,-111.))/vec2(51.,16.));\n float trail=exp(-abs(lane-1.)*22.)*frozen;\n ink+=trail*vec3(.029,.121,.137)*(.57+.54*q.g);\n ink+=vec3(.036,.151,.192)*frozen*(1.-smoothstep(.0001,.013,abs(abs(lane-1.)-.112)))*(.19+.61*q.r+.344*z.r);\n float scuff=smoothstep(.46,.88,q.g)*(.26+.74*q.b);\n float flake=(.18*q.r+.093*scuff+.049*max(0.,z.a-.45));\n ink+=vec3(.61,.883,1.)*frozen*flake*(.57+.43*(1.-smoothstep(3.,90.,dist)));\n ink+=vec3(.75,.839,.88)*(.074+.199*(1.-frozen))*wake;\n ink+=vec3(.14,.155,.175)*(1.-frozen)*smoothstep(.42,.82,swell.x+line.y*.36)*.52;\n return ink;\n}\nvoid main(){\n if(upperLimit>0.&&wp.z>upperLimit)discard;\n if(pass==2&&(dressing>.5?wp.y>=68.854:wp.z<planeZ-.015))discard;\n vec3 toEye=eye-wp;\n float dist=max(.002,length(toEye));\n if(distantLobby!=0.){\n   float stipple=fract(41.3189*fract(dot(gl_FragCoord.xy,vec2(.1477137,.6511847))));\n   if(distantLobby>0.?stipple<distantLobby:stipple>=-distantLobby)discard;\n }\n if(phaseMask>0){\n   float q=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));\n   if(phaseMask>=4){\n     if((phaseMask==4&&q<band.x)||(phaseMask==5&&q>=band.x))discard;\n   }else{\n     float level=smoothstep(band.x,band.y,dist)+smoothstep(band.z,band.w,dist);\n     if(phaseMask==1&&q<level||phaseMask==2&&(q>=level||q<level-1.)||phaseMask==3&&q>=level-1.)discard;\n   }\n }\n vec3 v=toEye/dist;\n int mat=int(floor(param.w*255.+.5));\n if(dressing>.5&&pass==0&&reflectedNow>.5&&abs(wp.y-68.856)<.0024&&abs(wn.y)>.81){\n     float radius=length(wp.xz-vec2(11.941,22.969));\n     if(radius<.750){\n        vec3 silver=texture(refl,gl_FragCoord.xy/viewport).rgb*vec3(.915,.965,.992);\n        float rim=smoothstep(.700,.752,radius);\n        C=vec4(mix(silver,vec3(.569,.719,.788),.045+.248*rim),1.);\n        return;\n     }\n }\n if(mat==20){C=vec4(icebay(v,dist),1.);return;}\n if(mat==11&&pass==2&&planeZ>.1)discard;\n vec3 n=normalize(wn+vec3(.00001));\n if(dot(n,v)<-.025)n=-n;\n vec3 g=normalize(cross(dFdx(wp),dFdy(wp))+vec3(1.e-15));\n if(dot(g,n)<0.)g=-g;\n if(abs(dot(g,n))<.1)n=g;\n vec2 coord=mapping(localPoint,baseN);\n vec4 tex=texture(detail,coord*.144);\n vec4 big=texture(detail,coord*.021);\n vec4 micro=texture(detail,coord*1.73);\n float grain=(tex.g*.48+tex.b*.17+micro.a*.35-.5);\n vec3 albedo=tint.rgb*tint.rgb;\n float access=isGlass==1?1.:mix(.52,1.,tint.a);\n float alpha=isGlass==1?tint.a:1.,rough=max(.074,param.x),metal=param.y;\n float snow=0.,glacial=0.,glass=0.,mirMetal=0.;\n vec4 chip=texture(surfaceMap,coord*vec2(.693,.738));\n vec4 strata=texture(surfaceMap,coord*vec2(.082,.156)+big.g*.061);\n float detailFade=1.-smoothstep(27.,146.,dist);\n float dGas=1.-smoothstep(8.,44.,dist);\n vec3 alb=tint.rgb;\n if(mat==21){\n   vec4 needle=texture(spruceMap,vec2(tint.x,1.-tint.y));\n   if(needle.a<.319)discard;\n   alpha=1.;snow=smoothstep(.44,.64,needle.r);\n   albedo=needle.rgb*needle.rgb*mix(vec3(.58,.71,.65),vec3(.97),snow);\n   n=normalize(vec3(.085,.048,.775)+v*.386);\n   rough=.98;\n   albedo*=.421+.671*smoothstep(.09,.8,tint.y);\n }else if(mat==14){\n   vec3 fac=normalize(mix(g,n,.74));\n   vec2 bank=localPoint.xy*.0041+localPoint.z*vec2(.002,.0056);\n   vec4 t=texture(detail,bank);\n   float ridge=texture(detail,bank*3.4+vec2(.11,0.)).r;\n   float threshold=.584+.46*(t.r-.46)+.18*(ridge-.46)+.27*(strata.b-.5)+.16*(strata.g-.5);\n   snow=smoothstep(threshold-.05,threshold+.018,fac.z+.1*max(.0,fac.x));\n   vec3 rock=mix(vec3(.061,.089,.13),vec3(.274,.318,.381),t.r*.77+ridge*.23);\n   albedo=mix(rock*(.54+.78*strata.g+.24*strata.a),albedo*(.809+.26*ridge+.111*(strata.a-.47)),snow);\n   n=normalize(fac+vec3((t.gb-.5)*.424,.0));\n }else if(mat==2){\n   snow=1.;\n   albedo*=.844+.192*big.r+.126*tex.r+grain*.214+.132*(strata.g-.54);\n   float carry=smoothstep(.41,.84,big.r*.731+chip.b*.269);\n   albedo*=mix(vec3(.903,.952,1.),vec3(1.),carry);\n   n=normalize(n+vec3((big.gb-.5)*.153+(tex.gb-.5)*.051,0.));\n }else if(mat==12||mat==9){\n   glacial=1.;\n   vec2 fp=vec2(coord.x,localPoint.z+.132*coord.x+1.52*big.r);\n   vec4 t=texture(detail,fp*vec2(.032,.086));\n   float strat=texture(detail,fp*vec2(.028,.472)+t.rr*.021).r;\n   float fiss=texture(glaze,coord*.038+big.gb*.031).r;\n   float deep=smoothstep(.166,.724,t.r*.62+.38*big.r);\n   albedo=mix(albedo*vec3(.318,.55,.729),min(albedo*vec3(1.27,1.13,1.19)+vec3(.032,.071,.081),vec3(.97)),deep);\n   albedo*=.705+.276*strat+.142*tex.r+.128*strata.g+.21*(strata.b-.5);\n   albedo+=vec3(.048,.177,.243)*fiss;\n   n=normalize(n+vec3((t.gb-.5)*.142+(tex.gb-.5)*.067,0.));\n   if(mat==9){\n     glacial=.0;\n     if(abs(baseN.z)>.69||wp.z<13.208){\n       vec2 flow=wp.xy*vec2(.112,.319);\n       vec4 wave=texture(detail,flow+time*vec2(.192,.041));\n       vec4 smallWave=texture(detail,flow.yx*vec2(.83,2.13)+time*vec2(-.031,.381));\n       vec2 eddy=(wp.xy-vec2(33.,67.))*vec2(1.,.662);\n       float d=length(eddy),rip=.5+.5*sin(d*14.-time*9.4+wave.r*6.);\n       float white=1.-smoothstep(.57,3.51,d+.8*(wave.r-.5)+.529*smallWave.r);\n       vec2 tilt=(wave.gb-.5)*.46+(smallWave.gb-.5)*.194+eddy*(rip-.5)*.063/(1.+.26*d);\n       n=normalize(vec3(tilt,1.));\n       rough=.156;metal=.16;\n       albedo=mix(vec3(.005,.156,.204),vec3(.022,.389,.409),sat(.44*wave.r+.21*rip+.286*smallWave.r));\n       albedo=mix(albedo,vec3(.644,.957,.986),white*smoothstep(.23,.746,smallWave.r+.17*rip));\n       alpha=.965;\n     }else{\n       vec2 f=vec2((wp.y-.31*wp.x),wp.z);\n       float v1=texture(detail,f*vec2(.427,.048)+vec2(.04*sin(time+wp.z*.72),time*.572)).r;\n       float v2=texture(detail,vec2(f.x*1.047+v1*.126,f.y*.086+time*1.131)).g;\n       float v3=texture(detail,f*vec2(.227,.112)+vec2(.05,time*.723)).r;\n       float foam=smoothstep(.246,.795,v1*.522+v2*.217+v3*.28);\n       n=normalize(n+vec3((v3-.5)*.35,(v2-.5)*.37,(v1-.5)*.126));\n       albedo=mix(vec3(.017,.306,.491),vec3(.748,.978,1.),foam);\n       alpha=.365+.481*foam;\n     }\n   }\n   if(FEST>.025&&wp.y< -24.&&wp.z<17.)albedo+=FEST*vec3(.094,.36,.466);\n }else if(mat==5){\n   vec2 u=coord;\n   if(abs(baseN.z)>.68)u=coord.yx;\n   vec4 knots=texture(surfaceMap,vec2(u.x*.266,u.y*.671)+.0192*(big.gb-.5));\n   float board=u.y*5.17+.025*(tex.r-.5);\n   float bevel=abs(fract(board)-.5)*2.;\n   float cut=smoothstep(.951,.997,bevel)*(1.-smoothstep(.018,.235,fwidth(board)));\n   float wood=knots.r+.26*(chip.r-.5);\n   float value=hash(vec2(floor(board),floor(wp.z*0.+2.)));\n   float plank=.912+.172*value;\n   float grainVal=.48+.367*tex.r+.16*big.r+.53*wood+.137*grain;\n   albedo*=grainVal*mix(1.,plank*(1.-cut*.29),detailFade);\n   float polish=smoothstep(.54,.8,wood*.648+strata.b*.352);\n   albedo+=vec3(.096,.057,.03)*polish*detailFade;\n   rough=clamp(rough+.19*(wood-.5)-.17*polish,.18,.925);\n   n=normalize(n+vec3((tex.gb-.5)*.069,(knots.r-.5)*.097)*detailFade);\n }else if(mat==1&&abs(rough*255.-214.)<.32){\n   // Every corner block is cut in the mesh. Use 3-D triplanar stone grain,\n   // continuous through each return. The model owns all the joints.\n   vec3 weights=abs(n);weights*=weights;weights/=max(.001,dot(weights,vec3(1.)));\n   vec3 strata3=vec3(texture(surfaceMap,wp.yz*.503).g,texture(surfaceMap,wp.xz*.503).g,texture(surfaceMap,wp.xy*.503).g);\n   float pepper=dot(strata3,weights)-.5;\n   vec2 seamfree=vec2(wp.x+wp.y*.84+wp.z*.038,wp.z);\n   vec4 oxide=texture(surfaceMap,seamfree*vec2(.225,.116)*.58);\n   float run=texture(detail,seamfree*vec2(.071,.016)).r;\n   float old=smoothstep(.55,.864,oxide.b*.75+run*.33);\n   albedo*=.981+.240*pepper+.093*grain+.181*(run-.5)+.087*(oxide.a-.33);\n   albedo*=mix(vec3(1.),vec3(.876,.877,.831),old);\n   albedo*=.843+.157*smoothstep(12.,21.,wp.z);\n   n=normalize(n+vec3(.015,.017,.034)*pepper*detailFade);\n }else if(mat==1||mat==15){\n   albedo*=.456+.326*tex.r+.226*big.r+grain*.27+.266*strata.g+.23*strata.b+.174*(chip.g-.5);\n   n=normalize(n+vec3((chip.ga-.5)*.24,(strata.g-.5)*.156)*detailFade);\n   albedo=mix(albedo,albedo*vec3(.67,.79,.81),smoothstep(.67,.919,strata.b)*.7);\n   float r=texture(detail,coord*.375).r;\n   albedo+=.056*smoothstep(.713,.86,r);\n   if(mat==1&&wp.z<.86)albedo*=.63+.37*smoothstep(.05,.88,wp.z);\n }else if(mat==4){\n   albedo*=.756+.236*tex.r+.176*micro.r+.102*chip.a;\n   rough=clamp(rough+.21*(chip.g-.5)-.069,.09,.953);\n   mirMetal=1.;\n }else if(mat==8){\n   glass=1.;\n }else if(mat==7){\n   albedo*=.875+.195*tex.r;\n }else if(mat==11){\n   vec2 flow=abs(n.z)>.7?wp.xy:coord;\n   vec4 wave=texture(detail,flow*vec2(.28,.57)+vec2(time*-.044,time*.031));\n   vec4 paired=texture(detail,flow*vec2(.71,.46)+vec2(.076*time,-.037*time)+.127*wave.gb);\n   vec2 direction=wave.gb+paired.bg-1.;\n   n=normalize(n+vec3(direction*.236,0.));\n   albedo=mix(vec3(.024,.116,.149),vec3(.069,.339,.392),sin(wave.r*1.74)*.74);\n   albedo*=.73+.32*paired.r+.22*wave.r;\n   if(abs(baseN.z)<.6)albedo*=1.43;\n   rough=.135;\n }else if(mat==6){\n   float weave=.5+.5*cos(coord.x*452.)*sin(coord.y*443.);\n   albedo*=.7+.2*micro.r+.208*tex.r+.198*chip.a+.21*(weave-.5)*(1.-smoothstep(.005,.022,length(fwidth(coord))));\n   rough=.89;\n }\n // Archive and observatory have an identical pair of slightly curved leaves.\n if(dist<7.2&&wp.z>22.059&&wp.z<22.12&&abs(wn.z)>.94&&alb.g>.55&&wp.y>74.9&&wp.y<77.6){\n    bool orbit=wp.x>0.;\n    vec3 d=orbit?wp-vec3(11.336,77.201,22.0805):wp-vec3(-24.070,75.426,22.1035);\n    float a=orbit?.132:.188;\n    vec2 p=(orbit?-1.:1.)*mat2(cos(a),sin(a),-sin(a),cos(a))*d.xy;\n    float vlen=abs(d.z+(abs(p.x)-.113)*.07011);\n    if(abs(p.x)<.225&&abs(p.y)<.153&&vlen<.0008){\n       vec2 uv=vec2(.5+p.x/.444,(orbit?.75:.25)-p.y/.606);\n       vec3 dye=texture(inkBook,uv).rgb;\n       albedo*=mix(dye*dye,vec3(1.),smoothstep(4.,7.1,dist));\n       metal=0.;rough=.815;\n    }\n }\n if(mat==12)albedo=mix(vec3(dot(albedo,vec3(.2126,.7152,.0722))),albedo,.718+.17*FEST);\n float nv=max(0.,dot(n,v)),nl=max(.0,dot(n,sun));\n float fres=fifth(1.-nv);\n float vis=mat==14?1.:shadeAt(wp,n,g,nl);\n float hemi=.458+.542*(n.z*.5+.5);\n vec3 sky=DAY*vec3(.376,.484,.61)+EVE*vec3(.278,.325,.412)+NIGHT*vec3(.089,.155,.258)+SNOW*vec3(.48,.567,.641);\n vec3 ambient=sky*hemi*(.662+.298*vis)*occlusion;\n // Broad reflected pools from the chandelier and the ice vault. The six live\n // lamps add nearby contact and specular highlights. This term belongs to the room.\n vec3 hall=wp-vec3(-6.,44.,15.08);\n float music=0.;\n if(showcase<.5&&abs(hall.x)<21.35&&hall.y>-.3&&hall.y<44.33&&hall.z>-.16&&hall.z<27.){\n    float H=abs(hall.x);\n    float side=smoothstep(8.,12.8,H);\n    float ground=1.-smoothstep(6.,13.,hall.z);\n    float downlight=(1.-smoothstep(8.,16.,hall.z))*(.66+.34*n.z);\n    float windows=smoothstep(12.,20.,H);\n    float boards=smoothstep(29.,32.,hall.y)*(1.-smoothstep(38.8,41.5,hall.y))*(1.-smoothstep(8.,11.,H));\n    float centre=1.-smoothstep(4.,18.,length(vec2(hall.x,(hall.y-21.5)*.74)));\n    float glint=(.6+.4*cos((hall.y-8.)*1.0472))*side*ground;\n    float red=step(1.3*alb.b,alb.r);\n    vec3 reflected=vec3(.408,.257,.171)*(.245+.925*centre+.436*glint+.531*downlight+.209*ground);\n    reflected+=vec3(.106,.233,.359)*(.22+windows*.46+smoothstep(6.,16.,hall.z)*.626)*hemi;\n    reflected+=boards*mix(vec3(.678,.374,.211),vec3(.071,.476,.655),smoothstep(3.,12.,hall.z))*(.668+.332*n.z);\n    reflected+=vec3(.225,.137,.094)*red*ground;\n    ambient+=reflected*mix(.315,.574,NIGHT+.265*EVE)*mix(.42,1.,occlusion);\n    music=1.;\n }\n vec3 warm=vec3(0.);\n vec3 pLight=vec3(0.);\n vec3 halfvec=normalize(v+sun);\n float gloss=mix(238.,8.,rough*rough);\n float reflPow=pow(sat(dot(halfvec,n)),gloss);\n float swift=.266+.734*smoothstep(0.,.7,nl);\n float glow=param.z;\n float early=.42+.24*EVE+.61*NIGHT;\n vec3 bounce=honey*(indirect*1.41*(early+.21));\n if(pass==0&&mat!=14&&dist<87.){\n   for(int i=0;i<6;i++){\n     vec3 q=point[i].xyz-wp;\n     float rr=max(.002,dot(q,q));\n     if(rr<point[i].w*point[i].w){\n        float d=sqrt(rr);vec3 l=q/d;\n        float att=sat(1.-d/point[i].w);\n        float nlamp=max(.0,dot(n,l));\n        vec3 intensity=pointHue[i].rgb*pointHue[i].w*att*att/(.94+.448*rr);\n        float shine=pow(sat(dot(normalize(l+v),n)),gloss);\n        warm+=intensity*(.197+.831*nlamp);\n        pLight+=intensity*(.043+.44*metal+.18*glacial)*shine;\n     }\n   }\n }\n vec3 solar=keyTone()*(1.236*DAY+1.37*EVE+.636*NIGHT+.287*SNOW);\n vec3 direct=solar*vis*nl;\n if(glacial>.5){\n   float edge=pow(max(.0,dot(-v,sun)),2.);\n   direct+=vec3(.053,.236,.351)*(.48+.47*NIGHT)*(.13+.65*edge+.33*fres);\n }\n vec3 spec=mix(vec3(.033),albedo,.8*metal)+fres*vec3(.268);\n vec3 color=albedo*((ambient+bounce)*access+direct*mix(1.,access,.29)+warm*mix(1.,access,.77))*(1.-.22*metal)+pLight;\n if(music>.5&&mat==4){\n    float edge=pow(1.-abs(dot(v,n)),3.);\n    float l=pow(sat(dot(normalize(v+normalize(vec3(7.-hall.x,19.-hall.y,11.-hall.z))),n)),26.);\n    color+=albedo*vec3(.63,.475,.284)*(.155+.287*edge+1.333*l);\n    color+=vec3(.244,.468,.577)*.096*edge;\n }\n if(mat==6)color+=pow(1.-nv,3.2)*albedo*(.18+.408*nl);\n if(mat==0&&metal<.06)color*=.95+.088*chip.b;\n color+=spec*reflPow*swift*vis*solar*mix(2.72,.41,rough);\n color+=mix(albedo,vec3(.79,.861,.93),.17)*frostView(reflect(-v,n))*(metal*.429+.069*fres);\n if(subject==1){\n   float fill=sat(dot(n,normalize(v+vec3(-.18,-.247,.42))));\n   float rim=pow(1.-abs(dot(n,v)),3.);\n   color+=albedo*(vec3(.265,.196,.124)*(.129+.871*fill)+vec3(.125,.201,.336)*rim);\n   color+=vec3(.061,.096,.153)*rim*(.322+.678*smoothstep(.0,.84,n.z))+.028*albedo;\n   if(mat==16)color+=albedo*vec3(.184,.146,.083);\n }else if(subject==2){\n   color+=albedo*(.092+.192*NIGHT)*vec3(.924,.592,.395);\n   if(mat==4)color+=albedo*(.047+.127*pow(sat(n.z),6.))+.033*fres;\n }\n if(snow>.1){\n   float fluff=pow(1.-nv,3.5);\n   color+=snow*(.073+fluff*.143)*sky;\n   color+=snow*vis*solar*pow(sat(micro.a),34.)*2.3*dGas;\n }\n if(glacial>.1){\n   vec3 cold=mix(vec3(.062,.146,.207),vec3(.288,.48,.646),big.r*tex.r);\n   color+=cold*(.199+.516*fres+.181*NIGHT);\n   color=mix(color,vec3(.326,.667,.812),smoothstep(.85,1.,big.r)*.33);\n   color+=FEST*float(wp.y< -24.)*vec3(.081,.427,.59)*(.29+.703*tex.r);\n }\n if(mat==9){\n   float roughwater=smoothstep(.59,.72,abs(baseN.z));\n   vec3 skyIce=frostView(reflect(-v,n));\n   float boil=smoothstep(.27,.694,albedo.r);\n   color+=skyIce*(.139+.416*pow(1.-abs(dot(n,v)),3.8))*roughwater;\n   color+=mix(vec3(.173,.215,.255),vec3(.016,.112,.138),roughwater)+boil*vec3(.338,.41,.479);\n }\n if(mat==11){\n   float w=texture(detail,coord*vec2(.13,.31)-time*.011).g;\n   vec3 reflection=frostView(reflect(-v,n));\n   if(planeZ>1.&&reflectedNow>.5&&pass==0&&abs(baseN.z)>.75){\n      vec2 m=clamp(gl_FragCoord.xy/viewport+n.xy*vec2(.276,.609),.002,.998);\n      vec3 rr=texture(refl,m).rgb;\n      reflection=rr*rr;\n   }\n   float level=smoothstep(.47,.9,abs(baseN.z));\n   color=mix(color,vec3(.011,.092,.103)*(.62+.6*w)+.213*albedo,level*.397);\n   color+=reflection*(.178+.66*pow(1.-nv,2.1))*(.365+.635*level);\n   color+=vec3(.073,.169,.177)*smoothstep(.69,.99,w)*(.42+.58*level);\n   glow*=.117;\n }\n if(glass>.5){\n   float frost=smoothstep(.69,.866,micro.r*.243+tex.r*.757);\n   color=mix(color,frostView(reflect(-v,n)),.57+.37*fres);\n   color+=vec3(.31,.437,.548)*frost+spec*vis*reflPow;\n   alpha=min(.772,alpha*.707+.29*fres+.057*frost);\n }\n if(glow>.001){\n   float f=mat==13?(.946+.14*sin(time*7.421+localPoint.z*7.)+.139*cos(time*12.23+localPoint.x*5.)) : 1.;\n   if(mat==13){\n      float flame=texture(detail,vec2((localPoint.x+localPoint.y)*1.23,localPoint.z*.692-time*.231)).r;\n      float tearing=smoothstep(.162,.683,flame)*.791+.187;\n      alpha*=tearing;\n      f*=.688+.761*tearing;\n   }\n   vec3 hot=pow(max(alb,vec3(.001)),vec3(2.67));\n   if(mat==10&&glow>.451&&abs(n.z)<.438){\n      vec2 uv=coord;\n      float shade=texture(surfaceMap,uv*vec2(.174,.162)).b;\n      float band=.58+.42*smoothstep(.18,.69,shade);\n      float pane=pow(.5+.5*sin(uv.x*43.+tex.r*2.1),5.);\n      hot*=mix(1.,band+.141*pane-.117,detailFade*.63+.31);\n      if(subject!=1&&music<.5){\n         float live=smoothstep(.19,.86,texture(surfaceMap,uv*.117).b);\n         hot*=vec3(1.,1.017,1.17)*(.501+.389*NIGHT+.192*EVE)*(.72+.36*live);\n      }\n   }\n   color+=hot*glow*(1.42+1.547*NIGHT)*f;\n }\n if(mat==10||mat==13){\n   color+=vec3(.181,.045,.007)*step(alb.b,alb.r)*(.38+.61*NIGHT);\n   if(part>.5)color+=honey*part*1.7;\n }\n vec3 delta=wp-beacon;\n float spine=dot(delta.xy,beam);\n if(spine>0.&&spine<116.){\n  float radius=length(vec2(dot(delta.xy,vec2(-beam.y,beam.x)),delta.z+.132*spine));\n  color+=honey*NIGHT*(1.-smoothstep(spine*.092,spine*.227+1.,radius))*2.1/(1.+spine*spine*.00125);\n }\n float air=(.00067*DAY+.00091*EVE+.00133*NIGHT+.00323*SNOW)*(.77+.56*exp(-max(0.,wp.z)*.032));\n air*=mix(.73,1.52,smoothstep(88.,387.,dist));\n float haze=1.-exp(-max(.0,dist-10.)*air);\n if(mat==14)haze=max(haze,.097);\n vec3 fog=horizon()*(.938-.31*max(.0,-v.z));\n fog=mix(fog,vec3(.524,.559,.579),EVE*(.66+.21*max(.0,-v.z)));\n fog+=vec3(.196,.101,.073)*pow(sat(dot(-v,sun)),8.)*(DAY+EVE);\n color=mix(color,fog,min(.972,haze*(1.-.913*showcase)));\n C=vec4(encode(color),alpha);\n}\n"
const glowF="#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DShadow;\nuniform vec3 eye,front,up,right,sun,sx,sy,focus;\nuniform float aspect,lens,time,rangeZ,lightSize,exposure;\nuniform vec4 light,season;\nuniform vec2 viewport;\nuniform int pass,palette;\nconst float PI=3.141592654;\n#define DAY light.x\n#define EVE light.y\n#define NIGHT light.z\n#define SNOW light.w\n#define ICE (season.y+season.z)\n#define FEST season.z\n#define THAW season.w\nconst vec3 honey=vec3(1.,.425,.126);\nfloat sat(float x){return clamp(x,0.,1.);}\nfloat hash(vec2 p){\n vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));\n p3+=dot(p3,p3.yzx+33.33);\n return fract((p3.x+p3.y)*p3.z);\n}\nfloat noise2(vec2 uv){\n vec2 p=floor(uv),t=fract(uv);t=t*t*(3.-2.*t);\n return mix(mix(hash(p),hash(p+vec2(1.,0.)),t.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),t.x),t.y);\n}\nfloat field(vec2 p){\n mat2 r=mat2(1.656,1.047,-1.047,1.656);\n return .528*noise2(p)+.264*noise2(r*p+1.7)+.135*noise2(r*r*p-13.7)+.073*noise2(r*r*r*p+7.);\n}\nvec3 horizon(){\n return DAY*vec3(.734,.829,.902)+EVE*vec3(.95,.66,.438)+NIGHT*vec3(.071,.162,.264)+SNOW*vec3(.473,.585,.713);\n}\nvec3 keyTone(){\n return DAY*vec3(1.,.905,.779)+EVE*vec3(1.,.593,.327)+NIGHT*vec3(.179,.299,.462)+SNOW*vec3(.45,.545,.677);\n}\nvec3 encode(vec3 x){\n x=max(vec3(.0),x*exposure);\n vec3 y=x*(x+.112)/(x*(.982*x+.365)+.201);\n return sqrt(clamp(y,vec3(.0),vec3(1.)));\n}\nvec4 clipV(vec3 p){\n vec3 v=p-eye;\n float z=dot(v,front);\n return vec4(dot(v,right)*lens/aspect,dot(v,up)*lens,z*1.0000394-.06800134,z);\n}\nvec3 shadowCoord(vec3 p){\n vec3 v=p-focus;\n return vec3(vec2(dot(v,sx),dot(v,sy))/lightSize,-dot(v,sun)/rangeZ);\n}\nin vec2 uv;\nuniform sampler2D beauty;\nuniform vec2 stepSize;\nuniform float prefilter;\nout vec4 C;\nvec3 lum(vec2 p){\n vec3 c=texture(beauty,p).rgb;\n if(prefilter>.5){\n   c=(texture(beauty,p+vec2(.38,.38)/viewport).rgb+texture(beauty,p-vec2(.38,.38)/viewport).rgb+c*2.)*.25;\n   c*=smoothstep(.534,.873,max(c.r,max(c.g,c.b)))*smoothstep(.33,.68,dot(c,vec3(.356,.539,.105)));\n }\n return c;\n}\nvoid main(){\n vec3 acc=lum(uv)*.205;\n acc+=(lum(uv+stepSize*1.38)+lum(uv-stepSize*1.38))*.228;\n acc+=(lum(uv+stepSize*3.25)+lum(uv-stepSize*3.25))*.118;\n acc+=(lum(uv+stepSize*5.12)+lum(uv-stepSize*5.12))*.0515;\n C=vec4(acc,1.);\n}\n"
const postF="#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DShadow;\nuniform vec3 eye,front,up,right,sun,sx,sy,focus;\nuniform float aspect,lens,time,rangeZ,lightSize,exposure;\nuniform vec4 light,season;\nuniform vec2 viewport;\nuniform int pass,palette;\nconst float PI=3.141592654;\n#define DAY light.x\n#define EVE light.y\n#define NIGHT light.z\n#define SNOW light.w\n#define ICE (season.y+season.z)\n#define FEST season.z\n#define THAW season.w\nconst vec3 honey=vec3(1.,.425,.126);\nfloat sat(float x){return clamp(x,0.,1.);}\nfloat hash(vec2 p){\n vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));\n p3+=dot(p3,p3.yzx+33.33);\n return fract((p3.x+p3.y)*p3.z);\n}\nfloat noise2(vec2 uv){\n vec2 p=floor(uv),t=fract(uv);t=t*t*(3.-2.*t);\n return mix(mix(hash(p),hash(p+vec2(1.,0.)),t.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),t.x),t.y);\n}\nfloat field(vec2 p){\n mat2 r=mat2(1.656,1.047,-1.047,1.656);\n return .528*noise2(p)+.264*noise2(r*p+1.7)+.135*noise2(r*r*p-13.7)+.073*noise2(r*r*r*p+7.);\n}\nvec3 horizon(){\n return DAY*vec3(.734,.829,.902)+EVE*vec3(.95,.66,.438)+NIGHT*vec3(.071,.162,.264)+SNOW*vec3(.473,.585,.713);\n}\nvec3 keyTone(){\n return DAY*vec3(1.,.905,.779)+EVE*vec3(1.,.593,.327)+NIGHT*vec3(.179,.299,.462)+SNOW*vec3(.45,.545,.677);\n}\nvec3 encode(vec3 x){\n x=max(vec3(.0),x*exposure);\n vec3 y=x*(x+.112)/(x*(.982*x+.365)+.201);\n return sqrt(clamp(y,vec3(.0),vec3(1.)));\n}\nvec4 clipV(vec3 p){\n vec3 v=p-eye;\n float z=dot(v,front);\n return vec4(dot(v,right)*lens/aspect,dot(v,up)*lens,z*1.0000394-.06800134,z);\n}\nvec3 shadowCoord(vec3 p){\n vec3 v=p-focus;\n return vec3(vec2(dot(v,sx),dot(v,sy))/lightSize,-dot(v,sun)/rangeZ);\n}\nin vec2 uv;\nuniform highp sampler2D beauty,zBuffer,lustre;\nuniform float focal,filmic,indoor,showcase;\nout vec4 C;\nfloat zAt(vec2 a){return .03400067/(1.0000197-texture(zBuffer,a).x);}\nfloat luma(vec3 rgb){return dot(rgb,vec3(.2126,.7152,.0722));}\nvoid main(){\n vec2 pixel=1./viewport;\n vec3 col=texture(beauty,uv).rgb;\n float Z=zAt(uv);\n vec2 dir=vec2(.87,.49);\n float radius=clamp(.218*lens*viewport.y/Z,2.1,29.);\n float occlusion=0.;\n if(Z<258.){\n   for(int i=0;i<11;i++){\n      dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;\n      vec2 off=dir*pixel*radius*(.106+.089*float(i));\n      float a=Z-zAt(uv+off),b=Z-zAt(uv-off);\n      float falloff=.163+min(2.2,.022*Z);\n      occlusion+=smoothstep(.012,.15,(a+b)/falloff)*(1.-smoothstep(.72,3.27,max(abs(a),abs(b))/falloff));\n   }\n }\n vec3 a=texture(beauty,uv+vec2(0.,pixel.y)).rgb,b=texture(beauty,uv-vec2(0.,pixel.y)).rgb;\n vec3 c=texture(beauty,uv+vec2(pixel.x,0.)).rgb,d=texture(beauty,uv-vec2(pixel.x,0.)).rgb;\n float edge=abs(luma(a-b))+abs(luma(c-d));\n vec3 soft=(a+b+c+d)*.25;\n col=mix(col,soft,.208*smoothstep(.13,.56,edge));\n col+=.185*(col-soft)*(1.-smoothstep(.08,.26,edge));\n if(focal>.0){\n   float confusion=abs(1.-focal/max(.05,Z));\n   float blur=clamp((confusion-.2)*.0065*lens*viewport.y/max(.85,focal),.0,viewport.y*.0052);\n   if(blur>.43){\n      vec3 gather=col;\n      float weight=1.;\n      for(int i=0;i<14;i++){\n         dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;\n         vec2 pt=uv+pixel*dir*blur*sqrt((float(i)+.58)/14.);\n         float other=zAt(pt);\n         float keep=Z<focal?.98:smoothstep(.03,.24,other/focal-1.);\n         gather+=texture(beauty,pt).rgb*keep;\n         weight+=keep;\n      }\n      col=mix(col,gather/weight,.892*smoothstep(.42,1.426,blur));\n   }\n }\n col*=1.-occlusion*.034;\n vec3 halo=texture(lustre,uv).rgb;\n col+=halo*(vec3(1.)-col)*(.12+.36*NIGHT+.187*EVE)*filmic;\n float L=luma(col);\n vec3 tone=mix(vec3(L),col,.846+.076*NIGHT+.043*FEST);\n tone=tone*(1.011+.09*smoothstep(.21,.71,L))-.054;\n tone+=vec3(.051,.066,.075)*pow(sat(1.-L),3.22);\n tone+=vec3(.012,.006,-.006)*pow(sat(L),3.);\n // Cool the mids on the silver print, warm the highlights of the amber one.\n float castWeight=(1.-indoor)*(1.-showcase)*(1.-.66*NIGHT);\n vec3 tint=palette==1?vec3(-.031,.006,.029):palette==2?vec3(.031,.004,-.024):vec3(0.);\n tone+=tint*castWeight*(1.-pow(abs(2.*sat(L)-1.),2.));\n vec2 q=uv*2.-1.;\n tone*=1.-.055*dot(q,q);\n col=mix(col,tone,filmic);\n C=vec4(col+.0092*(hash(gl_FragCoord.xy)-.5)*filmic,1.);\n}\n"
const puffV="#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DShadow;\nuniform vec3 eye,front,up,right,sun,sx,sy,focus;\nuniform float aspect,lens,time,rangeZ,lightSize,exposure;\nuniform vec4 light,season;\nuniform vec2 viewport;\nuniform int pass,palette;\nconst float PI=3.141592654;\n#define DAY light.x\n#define EVE light.y\n#define NIGHT light.z\n#define SNOW light.w\n#define ICE (season.y+season.z)\n#define FEST season.z\n#define THAW season.w\nconst vec3 honey=vec3(1.,.425,.126);\nfloat sat(float x){return clamp(x,0.,1.);}\nfloat hash(vec2 p){\n vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));\n p3+=dot(p3,p3.yzx+33.33);\n return fract((p3.x+p3.y)*p3.z);\n}\nfloat noise2(vec2 uv){\n vec2 p=floor(uv),t=fract(uv);t=t*t*(3.-2.*t);\n return mix(mix(hash(p),hash(p+vec2(1.,0.)),t.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),t.x),t.y);\n}\nfloat field(vec2 p){\n mat2 r=mat2(1.656,1.047,-1.047,1.656);\n return .528*noise2(p)+.264*noise2(r*p+1.7)+.135*noise2(r*r*p-13.7)+.073*noise2(r*r*r*p+7.);\n}\nvec3 horizon(){\n return DAY*vec3(.734,.829,.902)+EVE*vec3(.95,.66,.438)+NIGHT*vec3(.071,.162,.264)+SNOW*vec3(.473,.585,.713);\n}\nvec3 keyTone(){\n return DAY*vec3(1.,.905,.779)+EVE*vec3(1.,.593,.327)+NIGHT*vec3(.179,.299,.462)+SNOW*vec3(.45,.545,.677);\n}\nvec3 encode(vec3 x){\n x=max(vec3(.0),x*exposure);\n vec3 y=x*(x+.112)/(x*(.982*x+.365)+.201);\n return sqrt(clamp(y,vec3(.0),vec3(1.)));\n}\nvec4 clipV(vec3 p){\n vec3 v=p-eye;\n float z=dot(v,front);\n return vec4(dot(v,right)*lens/aspect,dot(v,up)*lens,z*1.0000394-.06800134,z);\n}\nvec3 shadowCoord(vec3 p){\n vec3 v=p-focus;\n return vec3(vec2(dot(v,sx),dot(v,sy))/lightSize,-dot(v,sun)/rangeZ);\n}\nlayout(location=0)in vec4 position;\nlayout(location=1)in vec4 color;\nlayout(location=2)in vec4 data;\nout vec2 uv;\nout vec4 tint;\nout vec4 info;\nout float radius;\nvoid main(){\n vec2 quad=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;\n float a=data.x;\n uv=mat2(cos(a),sin(a),-sin(a),cos(a))*quad;\n if(data.y<.0)uv=quad;\n tint=color;info=data;radius=position.w;\n vec3 p=position.xyz+position.w*(quad.x*right+quad.y*up*abs(data.z));\n gl_Position=clipV(p);\n}\n"
const puffF="#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DShadow;\nuniform vec3 eye,front,up,right,sun,sx,sy,focus;\nuniform float aspect,lens,time,rangeZ,lightSize,exposure;\nuniform vec4 light,season;\nuniform vec2 viewport;\nuniform int pass,palette;\nconst float PI=3.141592654;\n#define DAY light.x\n#define EVE light.y\n#define NIGHT light.z\n#define SNOW light.w\n#define ICE (season.y+season.z)\n#define FEST season.z\n#define THAW season.w\nconst vec3 honey=vec3(1.,.425,.126);\nfloat sat(float x){return clamp(x,0.,1.);}\nfloat hash(vec2 p){\n vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));\n p3+=dot(p3,p3.yzx+33.33);\n return fract((p3.x+p3.y)*p3.z);\n}\nfloat noise2(vec2 uv){\n vec2 p=floor(uv),t=fract(uv);t=t*t*(3.-2.*t);\n return mix(mix(hash(p),hash(p+vec2(1.,0.)),t.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),t.x),t.y);\n}\nfloat field(vec2 p){\n mat2 r=mat2(1.656,1.047,-1.047,1.656);\n return .528*noise2(p)+.264*noise2(r*p+1.7)+.135*noise2(r*r*p-13.7)+.073*noise2(r*r*r*p+7.);\n}\nvec3 horizon(){\n return DAY*vec3(.734,.829,.902)+EVE*vec3(.95,.66,.438)+NIGHT*vec3(.071,.162,.264)+SNOW*vec3(.473,.585,.713);\n}\nvec3 keyTone(){\n return DAY*vec3(1.,.905,.779)+EVE*vec3(1.,.593,.327)+NIGHT*vec3(.179,.299,.462)+SNOW*vec3(.45,.545,.677);\n}\nvec3 encode(vec3 x){\n x=max(vec3(.0),x*exposure);\n vec3 y=x*(x+.112)/(x*(.982*x+.365)+.201);\n return sqrt(clamp(y,vec3(.0),vec3(1.)));\n}\nvec4 clipV(vec3 p){\n vec3 v=p-eye;\n float z=dot(v,front);\n return vec4(dot(v,right)*lens/aspect,dot(v,up)*lens,z*1.0000394-.06800134,z);\n}\nvec3 shadowCoord(vec3 p){\n vec3 v=p-focus;\n return vec3(vec2(dot(v,sx),dot(v,sy))/lightSize,-dot(v,sun)/rangeZ);\n}\nin vec2 uv;\nin vec4 tint,info;\nuniform highp sampler2D detail,zPeek;\nin float radius;\nout vec4 C;\nvoid main(){\n float k=dot(uv,uv);\n if(k>1.)discard;\n float a=1.;\n if(info.y<-.5){\n   a=.127*exp(-k*3.)+.42*exp(-k*20.)+.51*exp(-k*89.);\n }else if(info.y>.5){\n   a=1.-smoothstep(.011,.66,k);\n }else{\n   float mist=texture(detail,uv*.136+info.w).r;\n   float noise=texture(detail,uv*.23+vec2(.25,info.w)).b;\n   a=(1.-smoothstep(.04,.825,k+(.53-mist)*.51))*(.183+.78*mist+.164*noise);\n }\n if(pass==0&&info.y<.45&&info.y>-.45){\n    float fz=texture(zPeek,gl_FragCoord.xy/viewport).x;\n    float back=.03400067/(1.0000197-fz);\n    float dist=1./gl_FragCoord.w;\n    a*=smoothstep(0.,max(.021,1.04*radius),back-dist)*smoothstep(.04,.18,dist);\n }\n C=vec4(tint.rgb,tint.a*a);\n}\n"
// Winter harbour – local poses in metres. XYZ axes, XYZW quaternions.
// Apply skin transform first, then the placement model shared by all joints.
// Buffers are re-used. Upload a sampled pose before sampling the next actor.
const WinterCast=(()=>{
 'use strict'
 const {sin,cos,PI,sqrt,atan2,hypot,min,max,abs}=Math
 const TAU=2*PI, I=[0,0,0,1], O=[0,0,0], X=[1,0,0], Y=[0,1,0], Z=[0,0,1]
 const rotation=new Float32Array(24*4),offset=new Float32Array(24*4)
 const result={rotation,offset,mouth:O,eye:O,lamp:null}
 const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
 const sub=(a,b)=>add(a,b,-1)
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const length=a=>sqrt(dot(a,a))
 const unit=a=>{const l=1/(length(a)||1);return [a[0]*l,a[1]*l,a[2]*l]}
 const clamp=(v,a=0,b=1)=>max(a,min(b,v))
 const ease=v=>(v=clamp(v),v*v*(3-2*v))
 const up=(a,b,t)=>ease((t-a)/(b-a))
 const window=(t,a,b,c,d)=>up(a,b,t)*up(d,c,t)
 const mod=(u,n)=>u-n*Math.floor(u/n)
 const qmul=(a,b)=>[
   a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
   a[3]*b[1]+a[1]*b[3]+a[2]*b[0]-a[0]*b[2],
   a[3]*b[2]+a[2]*b[3]+a[0]*b[1]-a[1]*b[0],
   a[3]*b[3]-dot(a,b)]
 const axis=(n,a)=>{const s=sin(a*.5);return [n[0]*s,n[1]*s,n[2]*s,cos(a*.5)]}
 const euler=(x,y,z)=>qmul(axis(Z,z),qmul(axis(Y,y),axis(X,x)))
 const rotate=(q,v)=>add(v,cross(q,add(cross(q,v),v,q[3])),2)
 function between(a,b){
    const u=unit(a),v=unit(b),k=cross(u,v),w=1+dot(u,v)
    if(w<1e-7)return axis(unit(cross(u,abs(u[2])<.93?Z:X)),PI)
    const r=1/hypot(k[0],k[1],k[2],w)
    return [k[0]*r,k[1]*r,k[2]*r,w*r]
 }
 // Each transform maps the rest-space pivot p onto target b.
 const at=(p,b=p,q=I)=>({q,t:sub(b,rotate(q,p))})
 const point=(r,p)=>add(rotate(r.q,p),r.t)
 const child=(r,p,q=I,d=O)=>at(p,point(r,add(p,d)),qmul(r.q,q))
 const store=(j,r)=>{rotation.set(r.q,4*j);offset.set(r.t,4*j);return r}
 const read=j=>({q:rotation.subarray(j*4,j*4+4),t:offset.subarray(j*4,j*4+3)})
 function chain(p,j,root,target,pole){
    const a=point(root,p[j]),d=point(target,p[j+2])
    const upper=sub(p[j+1],p[j]),lower=sub(p[j+2],p[j+1])
    const h=sub(d,a),distance=max(.00001,length(h)),direction=unit(h)
    const k=(dot(upper,upper)-dot(lower,lower)+distance*distance)/(2*distance)
    const bend=unit(add(pole,direction,-dot(direction,pole)))
    const b=add(add(a,direction,k),bend,sqrt(max(0,dot(upper,upper)-k*k)))
    store(j,at(p[j],a,between(upper,sub(b,a))))
    store(j+1,at(p[j+1],b,between(lower,sub(d,b))))
    store(j+2,target)
 }
 // Move the pelvis just enough to retain an unlocked knee at full reach.
 // Each leg keeps its measured bone lengths, including while speed changes.
 function lowerToReach(root,p,j,target){
    const hip=point(root,p[j]),a=sub(hip,target)
    const reach=length(sub(p[j+1],p[j]))+length(sub(p[j+2],p[j+1]))-.0007
    const limit=sqrt(max(0,reach*reach-a[0]*a[0]-a[1]*a[1]))
    if(a[2]>limit)root.t[2]-=a[2]-limit
 }
 function lookAngles(r,o,fox){
    if(!o.look)return [0,0,0]
    const v=sub(o.look,r.eye),h=hypot(v[0],v[1]),a=atan2(v[0],-v[1])
    const f=up(5.5,1.8,h)*up(2.,.96,abs(a))
    return [clamp(a,-.69,.69)*f,clamp(-atan2(v[2],h),fox ? -.59 : -.285,.27)*f,f]
 }
 function blink(t,seed){
    const c=3.91+.68*sin(seed)
    const u=mod(t+seed*1.13+c*.5,c)-c*.5
    return ease(1-abs(u)/(u<0?.084:.149))
 }
 // The feet share one travel phase with the route. During support, speed of
 // the ankle relative to the body exactly cancels the forward route speed.
 function stride(phi,range,lift){
    const u=mod(phi/TAU,1)
    if(u<.5)return [range*(4*u-1),0,0]
    const s=2*u-1,k=sin(PI*s)
    return [range*(1-2*ease(s)),lift*k*k,k]
 }
 function pedestrian(r,t,o){
    const p=r.p,weight=clamp(o.walk??1),f=o.phase??t*TAU*.93,k=r.scale
    const body=store(1,at(p[1],add(p[1],[.014*sin(f),0,-.041+.013*cos(2*f)],k*weight),
                        euler(.027,.022*sin(f)*weight,-.086*cos(f)*weight)))
    const targets=[]
    for(let side=0;side<2;side++){
       const s=side?1:-1,j=9+3*side
       const [advance,lift]=stride(f+PI*side,.224,.086)
       const ankle=add(p[j+2],[.0025*s,advance,lift],k*weight)
       targets.push(ankle);lowerToReach(body,p,j,ankle)
    }
    store(1,body)
    for(let side=0;side<2;side++){
       const s=side?1:-1,j=9+3*side
       chain(p,j,body,at(p[j+2],targets[side]),[.057*s,-1,.04])
       const b=3+3*side
       const arm=child(body,p[b],euler(-.31*cos(f+PI*side)*weight,.012*s,0))
       const elbow=child(arm,p[b+1],axis(X,-.17*weight*max(0,cos(f+PI*side))))
       store(b,arm);store(b+1,elbow);store(b+2,elbow)
    }
    if(r.walker===1){
       // A loaded suitcase swings in a shorter arc than the free arm.
       const caseShift=[-.005,.043*cos(f)*weight,.04+.006*cos(2*f)*weight]
       const bag=child(body,p[15],euler(.052*cos(f)*weight,.004,0),caseShift)
       store(15,bag);chain(p,3,body,bag,r.pole[0])
    }else if(r.walker===3){
       // The tow handle stays at the same height as the runner crossbar's
       // fixed-length pull ropes. The moving shoulder drives the elbow.
       const hand=at(p[15])
       store(15,hand);chain(p,3,body,hand,r.pole[0])
    }else if(r.walker===4){
       const logs=child(body,p[15],axis(Y,.018*sin(f)*weight),[.0,.0,.008*sin(f)*weight])
       store(15,logs)
       chain(p,3,body,logs,r.pole[0]);chain(p,6,body,logs,r.pole[1])
    }else if(r.walker===6){
       // A cane touches down with the opposite foot and stays planted in
       // world space during the support phase. The tip rolls to the next step.
       const [travel,lift]=stride(f+PI,.224,.075)
       const tip=add(p[16],[0,travel,lift],k*weight)
       const cane=at(p[16],tip,axis(X,.215*travel/.224*weight))
       store(15,cane);chain(p,3,body,cane,r.pole[0])
    }
    return body
 }
 function resident(m,t,o){
    const r=m.rig,{p}=r,i=m.person??r.id,k=r.scale
    const seed=1.85+i*1.718, u=t+seed,season=o.season??0
    const greet=clamp(o.greet??0), [yawLook,pitchLook,attention]=lookAngles(r,o,false)
    const breath=sin((1.29+.19*sin(seed))*t+seed),sway=sin(u*.746)
    const root=r.walking?pedestrian(r,t,o):store(1,at(p[1],add(p[1],[.0035*sway,.0012*breath,.0027*breath],k),
      euler(.0052*breath+.0076*sin(.85*u),.013*sway,.019*sin(u*.682))))
    let headDown=.018*breath+.012*sin(u*2.03),headYaw=.084*sin(.67*u),headTilt=.024*sin(.918*u)
    let glance=.58,h1=root,h2=root
    const move=(j,x,y,z,q=I,follow=true)=>{
       const d=[k*x,k*y,k*z]
       return follow?child(root,p[j],q,d):at(p[j],add(p[j],d),q)
    }
    if(!r.walking)switch(i){
     case 0:{
       // Wave with the unoccupied right hand. The left offers a brass-edged ticket.
       const wave=max(greet,window(mod(t+.45,7.8),.14,.76,3.06,3.81))
       const offer=max(greet,window(mod(t+1.1,7.8),3.27,4.47,5.93,7.54))
       const a=sin(7.83*t),b=sin(7.83*t-.34)
       h1=move(5,-.025-.054*wave*a,.025*(1-wave),-.16*(1-wave)+.019*wave*cos(4.1*t),
               euler(-.308*(1-wave),-.18-.359*wave*b,.067*b))
       h2=move(8,.037*offer,-.119*offer,.043*offer,axis(X,-.11*offer))
       store(15,h2);headTilt-=.044*wave;headDown+=.05*offer;glance=.84
       break
     }
     case 1:{
       // A two-handed presentation. Both palms, plate and buns use one transform.
       const f=max(greet,window(mod(t+.21,7.1),.87,2.26,3.87,5.33))
       const plate=move(15,.035*sway,-.083*f,.024*breath+.081*f,
                    euler(.033*sin(u*.87)-.036*f,.026*sway,.067*sin(.86*u)))
       h1=h2=store(15,plate)
       headDown+=.118*(1.-f)+.041*sin(2.03*u)
       headYaw+=.083*sway;glance=.71
       break
     }
     case 2:{
       // Wind the base and let the small wooden bell ringer greet the visitor.
       const local=mod(t,6.94),wind=window(local,.15,.74,2.5,3.03),show=window(local,2.31,3.42,5.67,6.84)
       const performance=max(show,greet), a=sin(t*(season===2?10.1:7.8))
       const toy=move(15,.034*sin(.8*u),-.047*performance,.079*performance+.007*sin(1.64*u),axis(Z,-.123*performance))
       h2=store(15,toy)
       const f=1.-wind
       h1=child(toy,p[16],euler(.127*f,.028*wind*a,.08*f),[-.061*k*f,.019*k*f,.023*k*f+.004*k*wind*a])
       store(16,h1)
       store(18,child(toy,p[18],axis(Z,(.19+.23*performance)*sin(3.22*t))))
       store(19,child(toy,p[19],axis(Y,.1+performance*(1.17+.74*a))))
       store(20,child(toy,p[20],axis(Y,-.187-performance*(.23+.21*sin(5.1*t)))))
       headDown+=.112*wind-.095*show;headYaw+=.111*wind;glance=.39+.38*performance
       break
     }
     case 3:{
       // The basket hangs from the fist. Wiping follows the basket, including
       // its pendulum swing, instead of sliding through the glass.
       const local=mod(t,9.28),lift=max(greet,window(local,.31,2.13,5.97,7.81))
       const wipe=window(local,2.1,2.68,5.5,6.06),s=sin(4.82*t),f=sin(1.49*t)
       const carry=move(15,-.036*sin(.88*u),-.039*lift,.028*f+.118*lift)
       h1=carry
       const lantern=store(15,child(carry,p[15],euler(.082*f,.092*sin(1.68*t),-.121*sin(.85*t))))
       h2=child(lantern,p[16],euler(.15*wipe*s,0,-.121*wipe*s),
                  [(.052-.073*wipe)*k,-.025*wipe*k,(.048*wipe*s-.027*(1-wipe))*k])
       store(16,h2);headYaw-=.168*wipe;headDown+=.074*wipe-.061*lift
       result.lamp=point(lantern,r.lamp)
       break
     }
     case 4:{
       // The bow only travels along its hair. The frog and bow hand have
       // identical transforms, and the left hand shifts along the fingerboard.
       const theta=t*2.081+.135*sin(t*1.72)
       const sweep=.174*sin(theta)+.022*sin(3.*theta+.33)
       const shift=.052*sin(t*1.044)+.011*sin(2.1*t)+.0024*sin(28.7*t)
       h1=at(p[16],add(p[16],r.bowAxis,k*sweep))
       h2=at(p[8],add(p[8],r.fingerAxis,k*shift),axis(r.fingerAxis,.015*sin(18.8*t)))
       store(16,h1);headDown+=.078+.052*cos(theta*.5);headYaw+=.057*sin(theta)
       headTilt+=.036*sin(.88*t);glance=.31
       break
     }
     case 5:{
       const f=mod(t+.31,9.62),watch=window(f,3.08,4.24,7.26,8.71)
       const page=move(15,.015*sway,.037*watch,-.093*watch+.005*breath,axis(X,.052*watch))
       h2=store(15,page)
       const line=mod(f,1.34),scrape=1.-watch
       h1=child(page,p[16],euler(-.102*watch,.27*watch,.015*sin(15*t)),
                [(-.071*watch-.035*sin(t*1.04)-.009*sin(12.33*t)*scrape)*k,
                 (.024*watch+.015*sin(2.8*t)+.004*sin(16.6*t)*scrape)*k,
                 (.082*watch+.006*window(line,.92,1.06,1.21,1.33))*k])
       store(16,h1);headDown+=.292-.756*watch;headYaw+=.23*watch*sway
       glance=.52*(1.-.86*watch);break
     }
     case 6:{
       const local=mod(t+1.02,8.56)
       const page=window(local,.93,2.65,5.71,7.24)
       const book=move(15,.018*sway,-.032*greet,.021*breath+.034*greet,euler(.046*sway,.032*breath,.058*sin(.631*u)))
       h1=h2=store(15,book)
       if(r.pageAxis)store(16,child(book,p[16],axis(r.pageAxis,-2.669*page)))
       headYaw+=.129*(1.-2.*page)+.051*sin(3.11*u);headDown+=.124
       headTilt+=.024*page;glance=.42
       break
     }
     case 7:{
       const wind=t*2.21,signal=max(greet,window(mod(t+.2,7.6),.42,1.31,4.24,5.72))
       const a=.6+.4*sin(.73*t),wave=(.13+.26*signal+(season===3 ? .09 : 0))*sin(wind)
       const pole=move(15,-.061*wave,-.025*signal,.037*a+.149*signal,euler(.057*cos(wind),wave,.082*signal))
       h1=store(15,pole)
       let cloth=pole
       for(let j=18;j<=20;j++){
           const angle=.201*sin(5.87*t-.72*(j-18))+.068*cos(8.4*t+.4*j)
           cloth=store(j,child(cloth,p[j],axis(r.flagUp,angle)))
       }
       headYaw-=.176*signal;headDown-=.107*signal;glance=.74
       break
     }
    }
    if(!r.walking){
       chain(p,3,root,h1,r.pole[0])
       chain(p,6,root,h2,r.pole[1])
    }
    glance=max(glance,greet*.91)
    headYaw=(1.-.76*glance*attention)*headYaw+glance*yawLook
    headDown=(1.-.73*glance*attention)*headDown+glance*pitchLook+.057*greet*sin(4.19*t)
    const face=store(2,child(root,p[2],euler(headDown,headTilt,headYaw)))
    const closed=blink(t,seed)
    store(17,child(face,O,I,[closed*r.blink[0],closed*r.blink[1],closed*r.blink[2]]))
    result.mouth=point(face,r.mouth);result.eye=point(face,r.eye)
 }
 function fox(m,t,o){
    const {p}=m.rig,r=m.rig
    const [yaw,pitch,interest]=lookAngles(r,o,true)
    const f=o.phase??t*TAU*1.51,walk=clamp(o.walk??0)
    const jump=clamp(o.jump??(o.season===1?hop(t):0))
    const breathe=.0021*sin(2.72*t)
    const spring=.158*jump
    const root=store(1,at(p[1],add(p[1],[.005*walk*sin(f),0,
       spring+breathe+walk*(-.022+.006*cos(2.*f))]),euler(.011*sin(1.711*t)+.007*walk*sin(f),
       .012*sin(1.36*t),.023*walk*sin(f))))
    const feet=[]
    for(let k=0;k<4;k++){
        const j=8+3*k,hind=k>=2
        const phase=f+((k===1||k===2)?PI:0)+(hind ? .29 : 0.)
        const [travel,lift]=stride(phase,.082,.048)
        const paw=add(p[j+2],[0,walk*travel+jump*(hind ? -.041 : .037),
                          spring+lift*walk+.037*jump])
        feet.push(paw);lowerToReach(root,p,j,paw)
    }
    store(1,root)
    const head=store(2,child(root,p[2],euler(
        .065*sin(1.81*t)+.119*max(0,sin(.937*t))**5+.73*pitch-.109*jump,
        .146*sin(.82*t)*(.3+.7*interest)+.092*sin(t*1.45),
        .24*sin(.93*t)+.68*yaw)))
    store(20,child(head,O,I,[0,.011*blink(t,.53),0]))
    for(let j=3;j<=4;j++){
        const ear=sin(2.71*t+j*.87),twitch=max(0,cos(4.66*t+j*1.37))**17
        store(j,child(head,p[j],euler(.074*ear+.159*twitch,.077*ear,.09*sin(3.4*t+j)-.164*twitch)))
    }
    let parent=root
    for(let j=5;j<=7;j++){
        const a=sin(3.5*t-(j-5)*.772),b=sin(2.16*t-(j-5)*.529)
        parent=store(j,child(parent,p[j],euler(.036+.067*b+.047*walk+.081*jump,
                .034*b,(.145+.046*walk)*a)))
    }
    for(let k=0;k<4;k++){
        const j=8+3*k,hind=k>=2
        const foot=at(p[j+2],feet[k],axis(X,.12*jump))
        chain(p,j,root,foot,[(k%2?1:-1)*.066,hind?-1.:1.,.03])
    }
    result.mouth=point(head,r.mouth);result.eye=point(head,r.eye)
 }
 function hop(t){
    const u=mod(t,6.83)
    if(u>1.63&&u<2.03){const s=(u-1.63)/.40;return 4.*s*(1.-s)}
    if(u>2.24&&u<2.56){const s=(u-2.24)/.32;return 3.1*s*(1.-s)}
    return 0
 }
 function sample(m,t,options={}){
    rotation.fill(0);offset.fill(0)
    for(let j=3;j<rotation.length;j+=4)rotation[j]=1
    result.lamp=null
    if(m.person===8||m.rig.id===8)fox(m,t,options)
    else resident(m,t,options)
    return result
 }
 return {sample,hop,point:(j,p)=>point(read(j),p),boneCount:24,foxStride:.328,stepStride:.896}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=WinterCast


// Two non-speaking travellers. Both the source mesh and the returned joints
// are in dining-car coordinates. Use the DINER model, with no extra placement.
const Passengers=(()=>{
 'use strict'
 const {sin,cos,PI,sqrt,hypot,min,max,abs,atan2}=Math
 const I=[0,0,0,1],O=[0,0,0],X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
 const rotation=new Float32Array(96),offset=new Float32Array(96)
 const out={rotation,offset,mouth:O,eye:O,cup:null,nib:null}
 const clamp=(x,a=0,b=1)=>min(b,max(a,x))
 const ease=(a,b,x)=>(x=clamp((x-a)/(b-a)),x*x*(3-2*x))
 const gate=(u,a,b,c,d)=>ease(a,b,u)*ease(d,c,u)
 const add=(a,b,r=1)=>[a[0]+b[0]*r,a[1]+b[1]*r,a[2]+b[2]*r]
 const sub=(a,b)=>add(a,b,-1)
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const unit=a=>{const r=1/(sqrt(dot(a,a))||1);return [a[0]*r,a[1]*r,a[2]*r]}
 const rotate=(q,p)=>add(p,cross(q,add(cross(q,p),p,q[3])),2)
 const qm=(a,b)=>[...add(add(cross(a,b),a,b[3]),b,a[3]),a[3]*b[3]-dot(a,b)]
 const spin=(n,t)=>{const s=sin(t*.5);return [s*n[0],s*n[1],s*n[2],cos(t*.5)]}
 const angles=(x,y,z)=>qm(spin(Z,z),qm(spin(Y,y),spin(X,x)))
 const at=(p,b=p,q=I)=>({q,d:sub(b,rotate(q,p))})
 const point=(a,p)=>add(rotate(a.q,p),a.d)
 const under=(r,p,q=I,d=O)=>at(p,point(r,add(p,d)),qm(r.q,q))
 function aim(a,b){
    const u=unit(a),v=unit(b),c=cross(u,v),s=1+dot(u,v),k=1/(hypot(...c,s)||1)
    return [c[0]*k,c[1]*k,c[2]*k,s*k]
 }
 function sample(m,t,o={}){
    rotation.fill(0);offset.fill(0)
    for(let j=3;j<96;j+=4)rotation[j]=1
    out.cup=null;out.nib=null
    const r=m.rig,p=r.localP,i=r.seat
    const u=clamp(Number.isFinite(o.elapsed)?o.elapsed:0,0,r.duration)
    const enter=clamp(o.greet||0)
    const toCoach=spin(Z,r.yaw),toBody=spin(Z,-r.yaw)
    const inCoach=p=>add(r.anchor,rotate(toCoach,p))
    function put(j,b){
       const q=qm(qm(toCoach,b.q),toBody)
       const delta=sub(inCoach(b.d),rotate(q,r.anchor))
       rotation.set(q,4*j);offset.set(delta,4*j)
       return b
    }
    // Solve in seat space. The returning forearm stays above the velvet armrest.
    function arm(j,root,hand,pole){
       const a=point(root,p[j]),d=point(hand,p[j+2])
       const upper=sub(p[j+1],p[j]),lower=sub(p[j+2],p[j+1])
       const h=sub(d,a),dist=hypot(...h),dir=unit(h)
       const v=(dot(upper,upper)-dot(lower,lower)+dist*dist)/(2*max(.0001,dist))
       const side=unit(add(pole,dir,-dot(pole,dir)))
       const b=add(add(a,dir,v),side,sqrt(max(0,dot(upper,upper)-v*v)))
       put(j,at(p[j],a,aim(upper,sub(b,a))))
       put(j+1,at(p[j+1],b,aim(lower,sub(d,b))))
       put(j+2,hand)
    }
    const slow=sin(1.62*t+i*1.27),sway=sin(.932*t+2.4*i)
    let faceX=.028*slow,faceY=.027*sway,faceZ=.053*sin(t*.83+i)
    let right,left,body,task=0
    if(i===0){
       // Gather, lift, a short breath over the cocoa, then look up at the glass.
       const up=gate(u,.43,2.56,4.44,6.28)
       const blow=gate(u,2.28,2.87,3.66,4.13)
       const window=gate(u,4.01,5.46,7.15,8.39)
       const gaze=gate(u,.01,.41,1.07,1.94)
       const lift=.217*up+.029*blow+.041*window
       task=max(up,window)
       body=put(1,at(p[1],add(p[1],[.002*sway,0,.0021*slow]),angles(.021*up+.012*slow,-.015*sway,-.092*window)))
       const cup=put(15,at(p[15],add(p[15],[.006*sway-.016*window,.078*up+.009*blow-.012*window,lift+.003*slow]),
              angles(-.024*up-.053*blow,.011*sway,-.084*window)))
       left=right=cup
       out.cup=inCoach(point(cup,r.cup))
       faceX+=.081+.067*gaze+.123*blow-.301*window-.058*up
       faceY+=.045*window
       faceZ-=.69*window
    }else{
       // Trace the arch in the sketchbook, lift the pencil above the page,
       // follow a reflection toward the window and return to the first line.
       const draw=gate(u,.17,.59,3.22,3.78)
       const lift=gate(u,3.22,4.72,6.43,7.99)
       const turn=gate(u,3.35,4.49,6.72,8.47)
       const arch=PI*(1.-ease(.34,3.45,u)),q=.447
       const along=(-.014+.062*sin(arch))*.992
       task=max(draw,lift)
       body=put(1,at(p[1],add(p[1],[.0017*sway,0,.0025*slow]),angles(.028*draw+.009*slow,-.015*sway,-.117*turn)))
       const page=put(15,at(p[15],add(p[15],[.004*sway,.012*turn,-.012*turn+.004*slow]),angles(.023*slow,.007*sway,.016*sway)))
       left=page
       const source=unit(sub(r.nib,p[16])),goal=unit([-.32,-.88,.33])
       const pivot=unit(cross(source,goal)),angle=Math.acos(clamp(dot(source,goal),-1,1))
       const pen=qm(spin(pivot,lift*angle),spin(Y,.014*draw*sin(11.*u)))
       const position=[
           -.116*lift+draw*(-.077*cos(arch)-.017),
           -.081*lift-draw*along*cos(q),
           .251*lift+draw*along*sin(q)+.009*(1.-draw)
       ]
       const stick=put(16,under(page,p[16],pen,position))
       right=under(page,p[16],spin(pivot,lift*angle*.44),position)
       out.nib=inCoach(point(stick,r.nib))
       faceX+=.109+.079*draw-.461*turn
       faceY-=.056*turn
       faceZ-=.76*turn+.099*draw*cos(arch)
    }
    // Let the elbows open before the cup rises past the edge of the table.
    const room=i===0?gate(u,.94,1.92,5.26,5.85):0
    arm(3,body,right,add(r.pole[0],[-.21,.267,0],room))
    arm(6,body,left,add(r.pole[1],[.21,.274,0],room))
    if(o.look){
       const v=rotate(toBody,sub(o.look,r.eye)),h=hypot(v[0],v[1]),yaw=atan2(v[0],-v[1])
       const attend=ease(2.8,1.23,h)*ease(2.13,1.18,abs(yaw))*(.19+.57*enter)*(1.-task)
       faceX+=attend*(clamp(-atan2(v[2],h),-.41,.21)-faceX)
       faceZ+=attend*(clamp(yaw,-.79,.79)-faceZ)
    }
    const face=put(2,under(body,p[2],angles(faceX,faceY,faceZ)))
    const period=i?4.76:3.57,v=t+.51+1.24*i-period*Math.round((t+.51+1.24*i)/period)
    const closed=ease(1,0,abs(v)/(v<0 ? .076 : .145))
    put(17,under(face,O,I,add(O,r.blink,closed)))
    out.mouth=inCoach(point(face,r.localMouth));out.eye=inCoach(point(face,r.localEye))
    return out
 }
 return {sample,durations:[8.4,8.8]}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=Passengers

// Local XYZ, +Z up, nose to -Y, quaternions in xyzw order.
// Upload/copy the current two buffers before sampling a different animal.
const Wildlife=(()=>{
    'use strict';
    const {cos,sin,PI,min,max,sqrt,hypot}=Math;
    const I=[0,0,0,1],X=[1,0,0],Y=[0,1,0],Z=[0,0,1],O=[0,0,0],TAU=2*PI;
    const add=(p,q,n=1)=>[p[0]+n*q[0],p[1]+n*q[1],p[2]+n*q[2]];
    const sub=(p,q)=>add(p,q,-1);
    const mix=(p,q,k)=>add(p,sub(q,p),k);
    const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
    const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
    const len=p=>hypot(p[0],p[1],p[2]);
    const unit=p=>add(O,p,1/(len(p)||1));
    const clamp=(a,lo=0,hi=1)=>max(lo,min(a,hi));
    const ramp=(a,b,t)=>{const k=clamp((t-a)/(b-a));return k*k*(3.-2.*k)};
    const axis=(p,v)=>[...add(O,p,sin(v*.5)),cos(v*.5)];
    const mul=(a,b)=>[...add(add(cross(a,b),b,a[3]),a,b[3]),a[3]*b[3]-dot(a,b)];
    const euler=(x,y,z)=>mul(axis(Z,z),mul(axis(Y,y),axis(X,x)));
    const turn=(q,v)=>add(v,cross(q,add(cross(q,v),v,q[3])),2);
    const frame=(a,b,q=I)=>({q,t:sub(b,turn(q,a))});
    const point=(pose,p)=>add(turn(pose.q,p),pose.t);
    const child=(pose,p,q=I)=>frame(p,point(pose,p),mul(pose.q,q));
    const rotation=new Float32Array(96),offset=new Float32Array(96);
    const result={rotation,offset,mouth:O};
    function put(i,pose){
        rotation.set(pose.q,4*i);offset.set(pose.t,4*i);return pose;
    }
    function between(a,b){
        const p=unit(a),q=unit(b),w=1+dot(p,q);
        if(w<1.e-7)return axis(unit(cross(p,Math.abs(p[0])<.9?X:Y)),PI);
        const u=cross(p,q),f=1/hypot(...u,w);
        return [u[0]*f,u[1]*f,u[2]*f,w*f];
    }

    const folded=[
        [.055,-.069,.247],[.078,-.043,.248],[.091,-.007,.244],[.090,.042,.244],
        [.081,.093,.247],[.063,.142,.249],[.045,.197,.253],[.022,.266,.251]
    ];
    function gull(r,t,o){
        const f=clamp(o.flight??0),a=clamp(o.alert??0),phase=o.phase??0;
        const flap=o.flap??(t*TAU*2.67+phase),perch=1-f;
        const watch=sin(t*1.65+phase),turning=sin(t*.92+phase);
        const billDip=max(0,cos(t*1.29+phase+.74))**12*perch*(1-a);
        const upstroke=sin(flap);
        const p=[0,0,.204];
        const root=put(0,frame(p,add(p,Z,.0026*watch*perch-.009*upstroke*f),
                           euler(.023*watch*perch-.068*f-.053*a,.01*turning,0)));
        const head=put(1,child(root,r.head,euler(.43*billDip-.079*a+.04*sin(.82*t+phase),
                            .06*watch*perch,.52*turning*perch+.067*sin(phase+.73*t))));
        const jaw=put(2,child(head,[0,-.215,.287],axis(X,.164*max(0,cos(t*4.12+phase))**19*a)));
        put(3,child(root,r.tail,euler(.035*watch-.24*sin(PI*f),.08*turning*f,0)));
        result.mouth=point(jaw,r.mouth);
        const tuck=ramp(.36,.99,f);
        for(let side=0;side<2;side++){
            const s=side?1:-1;
            const leg=[s*.041,-.004,.137],foot=[s*.043,.023,.014];
            const knee=put(4+side,frame(leg,add(mix(leg,point(root,leg),tuck),Z,.056*sin(PI*tuck)),
                                         axis(X,1.36*tuck)));
            put(6+side,child(knee,foot,axis(X,1.674*tuck)));
            let last,extended;
            for(let i=0;i<8;i++){
                const w=r.wing[i],frac=i/7;
                const ref=[s*w[0],w[1],w[2]];
                // A shoulder lift propagates to the wrist before the outer
                // primaries. Flight 0 folds each feather group down the back.
                const yaw=s*(.020+.034*frac);
                const angle=.124+.68*sin(flap-.68*frac)+.105*sin(PI*frac)-.107*frac;
                const twist=-.122*cos(flap-.58*frac)*(.24+frac);
                const open=euler(twist,-s*angle,yaw);
                extended=i?add(extended,turn(open,sub(ref,last))):ref;
                last=ref;
                const spread=ramp(.135*frac,1.,f);
                const v=folded[i];
                const centre=mix([s*v[0],v[1],v[2]],extended,spread);
                centre[2]+=.118*sin(PI*spread)*(.25+frac);
                const q=euler(twist*spread-(.89-.74*frac)*(1-spread),
                              s*((.77-.53*frac)*(1-spread)-angle*spread),yaw*spread-s*.03*(1-spread));
                put(8+side*8+i,frame(ref,point(root,centre),mul(root.q,q)));
            }
        }
    }

    // Split the four-bone leg twice. The front knee points forwards, the
    // hock behind. The ankle target remains on the snow during a stance.
    function bend(a,b,upper,lower,pole){
        const axis=sub(b,a),d=max(1e-8,len(axis)),u=unit(axis);
        const x=(d*d+upper*upper-lower*lower)/(2*d);
        const v=unit(add(pole,u,-dot(u,pole)));
        return add(add(a,u,x),v,sqrt(max(0,upper*upper-x*x)));
    }
    function deerLeg(p,j,root,lift,travel,hind){
        const a=point(root,p[j]);
        const foot=add(p[j+3],[0,travel,lift]);
        const ab=sub(p[j+1],p[j]),bc=sub(p[j+2],p[j+1]),cd=sub(p[j+3],p[j+2]);
        const d=len(sub(foot,a)),l1=len(ab),l2=len(bc),l3=len(cd);
        const span=clamp(len(sub(p[j+3],p[j+1]))-.46*lift,d-l1+.001,l2+l3-.001);
        const b=bend(a,foot,l1,span,hind?[0,-1,0]:Y);
        const c=bend(b,foot,l2,l3,hind?Y:[0,-1,0]);
        put(j,frame(p[j],a,between(ab,sub(b,a))));
        put(j+1,frame(p[j+1],b,between(bc,sub(c,b))));
        put(j+2,frame(p[j+2],c,between(cd,sub(foot,c))));
        put(j+3,frame(p[j+3],foot,axis(X,1.54*lift)));
    }
    function deer(r,t,o){
        const p=r.p,walk=clamp(o.walk??0),a=clamp(o.alert??0);
        const phase=o.phase??0,cycle=t*.78+phase;
        const f=o.phase??t*TAU*.76;
        const graze=(1-a)*(1-.85*walk)*ramp(-.47,.65,cos(cycle));
        const chew=sin(8.42*t+phase);
        const sway=sin(cycle+.45);
        const root=put(0,frame(p[0],add(p[0],[.009*sin(f)*walk,0,.003*sin(1.83*t+phase)+walk*(-.019+.008*cos(2*f))]),
                           euler(.004*sway,.012*sin(f)*walk,.019*cos(f)*walk)));
        const yaw=.089*sin(.84*t+phase)+.061*graze*sin(2.3*t+phase);
        const nx=1.604*graze-.071*a+.012*sway;
        const mx=1.909*graze-.095*a+.009*sway;
        const hx=.548*graze-.059*a+.025*chew*graze+.061*sway*(1-graze);
        const neck=put(1,child(root,p[1],euler(nx,0,yaw)));
        const throat=put(2,child(neck,p[2],axis(X,mx-nx)));
        const head=put(3,child(throat,p[3],euler(hx-mx,.022*sin(cycle*1.8),
                    (.136+.10*a)*sin(cycle*.82)*(1-graze))));
        const chin=put(4,child(head,p[4],euler((.013+.015*chew)*(.41+.59*graze),.012*chew,0)));
        result.mouth=point(chin,r.mouth);
        for(let i=0;i<2;i++){
            const sign=i?1:-1;
            const flick=max(0,sin(t*(2.62+i*.55)+phase+i*2.3))**18;
            put(5+i,child(head,p[5+i],euler(.084*sway,sign*(-.24*a+.084*chew),sign*(.41*flick+.077*sway))));
        }
        put(7,child(root,p[7],euler(.093*max(0,cos(cycle*3))**7,0,.166*sin(t*2.36+phase))));
        for(let i=0;i<4;i++){
            // The hind feet follow the forefeet with a quarter-cycle lag.
            let u=f/TAU+[0,.5,.24,.74][i];
            u-=Math.floor(u);
            const flight=u>.64?(u-.64)/.36:0;
            const lift=walk*.084*sin(PI*flight)**2;
            const travel=walk*.224*(flight>0?1-2*ramp(0,1,flight):2*u/.64-1);
            deerLeg(p,8+i*4,root,lift,travel,i>=2);
        }
    }
    function sample(m,t,options={}){
        rotation.fill(0);offset.fill(0);
        for(let j=3;j<96;j+=4)rotation[j]=1;
        if(m.family==='gull')gull(m.rig,t,options);
        else if(m.family==='reindeer')deer(m.rig,t,options);
        else throw new Error('Unknown coastal wildlife rig');
        return result;
    }
    return {sample,stepStride:.70};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Wildlife;

// Single WebGL 2 context, batched material attributes, one instanced draw per rigid group and pass.
const {sin,cos,atan2,PI,min,max,abs,tan,hypot,sqrt}=Math
const rad=PI/180,mix=(a,b,t)=>a+t*(b-a),clamp=(x,a=0,b=1)=>max(a,min(b,x))
const smooth=(a,b,t)=>{t=clamp((t-a)/(b-a));return t*t*(3.-2.*t)}
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,v)=>a.map(x=>x*v)
const lerp=(a,b,v)=>a.map((x,i)=>mix(x,b[i],v)),dot=(a,b)=>a.reduce((u,v,i)=>u+v*b[i],0)
const unit=a=>mul(a,1/(hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const flipZ=a=>[a[0],a[1],-a[2]]
function rotation(v,a){return[v[0]*cos(a)-v[1]*sin(a),v[0]*sin(a)+v[1]*cos(a),v[2]]}
function toWorld(m,q){return add(m.p,rotation(q,m.yaw))}
function toCam(eye,target,fov=46){
 const d=sub(target,eye)
 return{target:[...target],dist:hypot(...d),yaw:atan2(d[0],d[1]),pitch:atan2(-d[2],hypot(d[0],d[1])),fov}
}
function basis(cam){
 const {yaw:a,pitch:b,dist:r,target:t,fov}=cam
 const x=[cos(a),-sin(a),0],y=[cos(b)*sin(a),cos(a)*cos(b),-sin(b)]
 return {eye:sub(t,mul(y,r)),right:x,front:y,up:cross(x,y),lens:1/tan(fov*.5*rad)}
}
const still={p:[0,0,0],yaw:0,fire:0}
// Decode directly to bytes. Array.from on an entire 3D world constructs
// a large intermediate array of per-character values on some engines.
async function decompressPack(text){
 let compressed
 if(text instanceof Blob)return new Response(text.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
 if(typeof Uint8Array.fromBase64==='function')compressed=Uint8Array.fromBase64(text)
 else{
    const binary=atob(text)
    compressed=new Uint8Array(binary.length)
    for(let i=0;i<binary.length;i++)compressed[i]=binary.charCodeAt(i)
 }
 const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate'))
 return new Response(stream).arrayBuffer()
}
// A single mesh can span an entire district. A nearby wall may fill the
// view while thousands of rooftop and ridge faces are behind the camera.
// Cull consecutive index ranges without changing the original triangle
// order, normals, shadows, or the number of draw calls.
function districtBlocks(m,bytes,offset,ibo){
 if(m.tri<960||m.anim||m.person!=null||m.local||m.fixed||m.instances)return null
 const span=16*3,p=new Float32Array(bytes,offset,m.n*6)
 const ix=new Uint32Array(bytes,offset+m.n*24,m.tri*3).slice()
 const groups=Math.ceil(ix.length/span)
 const boxes=new Float32Array(groups*6)
 for(let i=0,j=0;i<ix.length;i+=span,j+=6){
    let x=Infinity,y=x,z=x,X=-x,Y=X,Z=X
    const end=min(i+span,ix.length)
    for(let k=i;k<end;k++){
       const v=ix[k]*6,a=p[v],b=p[v+1],c=p[v+2]
       x=min(x,a);y=min(y,b);z=min(z,c)
       X=max(X,a);Y=max(Y,b);Z=max(Z,c)
    }
    boxes[j]=x;boxes[j+1]=y;boxes[j+2]=z
    boxes[j+3]=X;boxes[j+4]=Y;boxes[j+5]=Z
 }
 return {ibo,ix,span,boxes,on:new Uint8Array(groups),dirty:true}
}
function blockCount(blocks,planes,eye=null,low=0,high=1e5){
 const {on,span,boxes,ix}=blocks
 let size=0
 const testLow=!!eye&&low>0,testHigh=!!eye&&high<9000
 const L=low*low,H=high*high
 const ex=eye?.[0],ey=eye?.[1],ez=eye?.[2]
 for(let i=0,j=0;i<on.length;i++,j+=6){
    let show=1
    for(let k=0;k<planes.length;k++){
       const n=planes[k]
       if(n[0]*boxes[j+n[4]]+n[1]*boxes[j+n[5]]+n[2]*boxes[j+n[6]]<n[3]){show=0;break}
    }
    if(show&&testHigh){
       const x=max(0,boxes[j]-ex,ex-boxes[j+3]),y=max(0,boxes[j+1]-ey,ey-boxes[j+4]),z=max(0,boxes[j+2]-ez,ez-boxes[j+5])
       if(x*x+y*y+z*z>H)show=0
    }
    if(show&&testLow){
       const x=max(ex-boxes[j],boxes[j+3]-ex),y=max(ey-boxes[j+1],boxes[j+4]-ey),z=max(ez-boxes[j+2],boxes[j+5]-ez)
       if(x*x+y*y+z*z<L)show=0
    }
    if(show!==on[i]){blocks.dirty=true;on[i]=show}
    if(show)size+=min(span,ix.length-i*span)
 }
 return size/3
}
function bindBlocks(gl,blocks,count){
 const {on,span,ix}=blocks
 if(!blocks.buffer){
   blocks.buffer=gl.createBuffer()
   blocks.list=new Uint32Array(ix.length)
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,blocks.buffer)
 if(!blocks.dirty)return
 let at=0
 for(let j=0;j<on.length;){
    if(!on[j]){j++;continue}
    const begin=j*span
    while(j<on.length&&on[j])j++
    const end=min(j*span,ix.length)
    blocks.list.set(ix.subarray(begin,end),at);at+=end-begin
 }
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,blocks.list,gl.DYNAMIC_DRAW,0,at)
 blocks.dirty=false
}
function loadMesh(gl,manifest,bytes){
 let start=0
 const out=manifest.map(entry=>{
   const {n,tri,lo,hi}=entry
   const vao=gl.createVertexArray();gl.bindVertexArray(vao)
   const vbo=gl.createBuffer(),ibo=gl.createBuffer()
   const blocks=districtBlocks(entry,bytes,start,ibo)
   gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
   gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(bytes,start,n*24),gl.STATIC_DRAW);start+=n*24
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo)
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(bytes,start,tri*3),gl.STATIC_DRAW);start+=tri*12
   for(const [i,size,type,offset] of [[0,3,gl.FLOAT,0],[1,4,gl.BYTE,12],[2,4,gl.UNSIGNED_BYTE,16],[3,4,gl.UNSIGNED_BYTE,20]]){
     gl.enableVertexAttribArray(i)
     gl.vertexAttribPointer(i,size,type,i>0,24,offset)
   }
   gl.bindVertexArray(null)
   return {...entry,vao,blocks,center:lerp(lo,hi,.5),radius:hypot(...sub(hi,lo))*.5}
 })
 if(start!==bytes.byteLength)throw Error('模型长度与清单不符')
 return out
}

// Measured centreline with a shared clock for bogies, smoke, doorways and cameras.
const wrap=(x,d)=>(x%d+d)%d
const quat=(x,y,z,angle)=>[x*sin(angle*.5),y*sin(angle*.5),z*sin(angle*.5),cos(angle*.5)]
function qvec(q,p){
 const a=q.slice(0,3),h=mul(cross(a,p),2)
 return add(p,add(mul(h,q[3]),cross(a,h)))
}
function rigidPoint(r,p){
 let [x,y,z]=p
 const a=r.pitch||0,d=r.roll||0,c=cos(a),s=sin(a),X=c*x-s*z,Z=s*x+c*z
 return add(r.p,rotation([X,cos(d)*y-sin(d)*Z,sin(d)*y+cos(d)*Z],r.yaw))
}
function invPoint(r,p){
 const [x,y,z]=rotation(sub(p,r.p),-r.yaw)
 const a=r.pitch||0,d=r.roll||0,c=cos(a),s=sin(a),Z=-sin(d)*y+cos(d)*z
 return [c*x+s*Z,cos(d)*y+sin(d)*z,-s*x+c*Z]
}
function anchoredCamera(r,eye,target,fov=55){return toCam(rigidPoint(r,eye),rigidPoint(r,target),fov)}
const Transit=(()=>{
 const {points,stations,length}=meta.track
 const V=4.8,ramp=2.4
 const at=s=>{
   const j=wrap(s,length)/length*points.length,i=Math.floor(j)
   return lerp(points[i%points.length],points[(i+1)%points.length],j-i)
 }
 function loc(s,half=0){
    const v=half||.51,a=at(s-v),b=at(s+v),[x,y,z]=sub(b,a)
    return {p:half?lerp(a,b,.5):at(s),yaw:atan2(y,x),pitch:atan2(z,hypot(x,y))}
 }
 const plan=[]
 let period=0
 for(const [i,st]of stations.entries()){
    const begin=period,metres=(stations[i+1]?.s??length)-st.s,wait=[13,7,7,9][i]
    const go=begin+wait,move=metres/V+ramp
    period=go+move
    plan.push({...st,begin,go,move,metres,wait,end:period})
 }
 // Time zero is a moving postcard composed on the viaduct.
 const lead=plan[0].go+ramp*.5+36./V
 function timing(clock){
    const t=wrap(clock+lead,period)
    const i=plan.findIndex(s=>t<s.end)
    const stop=plan[max(0,i)]
    const u=t-stop.go,a=max(0.,u),b=stop.move-a
    const metres=a<ramp?.5*V*a*a/ramp:b<ramp?stop.metres-.5*V*b*b/ramp:(a-.5*ramp)*V
    const door=u<=0?smooth(0,.52,t-stop.begin)*(1.-smooth(-.73,-.15,u)):0
    return {s:stop.s+metres,v:V*min(1,a/ramp,b/ramp),i,stop,clock,u,waiting:u<=0,left:stop.end-t,door,
       next:stations[(i+1)%4],globalS:Math.floor((clock+lead)/period)*length+stop.s+metres}
 }
 function tAt(s,index=0){
    let x=wrap(s,length),a=plan.findLast(st=>st.s<=x)||plan[0]
    let v=x-a.s,d=a.metres-v,r=V*ramp*.5
    let tau=v<r?sqrt(2*v*ramp/V):d<r?a.move-sqrt(2*d*ramp/V):v/V+ramp*.5
    return a.go+tau-lead+period*index
 }
 const stationTime=(id=0)=>plan[id].begin+1.-lead
 const nodes=meta.motion||[]
 function qmul(a,b){
   const av=a.slice(0,3),bv=b.slice(0,3)
   return [...add(add(mul(av,b[3]),mul(bv,a[3])),cross(av,bv)),a[3]*b[3]-dot(av,bv)]
 }
 function frameQ(b){return qmul(quat(0,0,1,b.yaw),quat(0,1,0,-(b.pitch||0)))}
 function gears(tag,s,car,state){
   const rotation=new Float32Array(96),offset=new Float32Array(96)
   rotation[3]=1
   const parts=nodes.filter(v=>v.asset===tag)
   for(const [i,b] of parts.entries()){
     let ang=0,p=b.rest
     if(b.type==='wheel')ang=s/b.radius
     else if(b.type==='bogie'){ang=0}
     else if(b.type==='door'){
       let open=(b.side==='R'?-1:1)===state?.stop.side?state.door:0
       p=[.94*b.direction*open,0,0]
     }else if(b.type==='bell'){
       ang=.31*sin(state.clock*10.7)*max(smooth(-2.,-.2,state.u)*(1.-smooth(.8,2.,state.u)),.19)
     }else{
       const u=s/.85+(b.side==='L'?PI/2:0)
       const x=-.6+.30*sin(u),z=.30*cos(u),h=sqrt(3.35**2-z*z)
       p=b.type==='crosshead'?[x+h,0,.85]:[x,0,.85+z]
       if(b.type==='mainrod')ang=atan2(z,h)-b.restAngleY
     }
     let q=quat(0,1,0,ang)
     const bogie=parts.find(v=>v.type==='bogie'&&(v===b||v.wheels.includes(b.name)))
     if(car&&tag==='ENGINE'&&b.type==='wheel'&&b.radius<.6){
        const a=loc(s+19.8+b.rest[0]),c=frameQ(car)
        const q0=qmul([-c[0],-c[1],-c[2],c[3]],frameQ(a))
        p=invPoint(car,rigidPoint(a,[0,0,b.radius]));q=qmul(q0,q)
     }else if(bogie&&car){
        const wheelFrame=loc(s+(tag==='TENDER'?10.3:0.)+bogie.rest[0],bogie.wheelbase*.5)
        const c=frameQ(car),relative=qmul([-c[0],-c[1],-c[2],c[3]],frameQ(wheelFrame))
        p=add(invPoint(car,wheelFrame.p),qvec(relative,sub(p,bogie.rest)))
        q=qmul(relative,q)
     }
     rotation.set(q,(i+1)*4);offset.set(sub(p,qvec(q,b.rest)),(i+1)*4)
   }
   return{rotation,offset}
 }
 const boatTable=[]
 let loop=0,last=null
 for(let i=0;i<=512;i++){
   const a=2*PI*i/512
   const p=[-2+51*sin(a),-111-16*cos(a),0]
   if(last)loop+=hypot(...sub(p,last))
   last=p;boatTable.push({s:loop,p})
 }
 function keel(t){
    const s=wrap(t*1.6+15.,loop)
    let a=0,b=512
    while(b-a>1){let m=(a+b)>>1;if(boatTable[m].s>s)b=m;else a=m}
    return lerp(boatTable[a].p,boatTable[b].p,(s-boatTable[a].s)/(boatTable[b].s-boatTable[a].s))
 }
 function boat(t,frozen=0){
   const p=keel(t),[x,y]=sub(keel(t+.25),keel(t-.25))
   p[2]=.079*sin(t*1.56)*(1.-.86*frozen)+.021*frozen
   return {p,yaw:atan2(-x,y),roll:.014*sin(t*.971)*(1.-frozen)}
 }
 function train(t){
   let state=timing(t),s=state.s
   const f=loc(s+19.2,1.48492424)
   const r={DINER:loc(s,4.24),TENDER:loc(s+10.3,1.54),ENGINE:{...f,p:rigidPoint(f,[.6,0,0])},state}
   return r
 }
 function paint(r,t,ice){
   const a=train(t)
   for(const k of ['ENGINE','TENDER','DINER'])a[k].joints=gears(k,a.state.globalS,a[k],a.state)
   a.BOAT=boat(r,ice)
   return a
 }
 function follow(t,pos,view,fov,tag='DINER'){return anchoredCamera(train(t)[tag],pos,view,fov)}
 const smokestack=t=>rigidPoint(train(t).ENGINE,[3.59,0,4.67])
 return {plan,period,stations,stationTime,gears,timing,tAt,loc,at,keel,boat,train,paint,follow,smokestack}
})()

const WEATHER=['初雪晴湾','极光冰镜','冰雕灯节','春融蓝瀑']
const HOURS=['晴昼','斜阳','蓝暮','细雪'], HOUR_ID=['day','sunset','blue_hour','rain']
const SWATCHES=['松烟铜绿','雾海银蓝','炉火烟褐','旧港赭红'],SWATCH_ID=['cedar_patina','mist_silver','smoked_amber','harbour_ochre']
const SWATCH_INFO=[
 ['#6e594e','#3b615b','#d5ceb9','旧木、烟灰与铜绿衬着雪色，深红留给穿桥的列车。'],
 ['#465c6c','#89969b','#d7d5c9','石板蓝与雾银压低屋墙的暖色，适合晴昼或细雪。'],
 ['#80573a','#ad8259','#e1d1b4','烟熏橡木配旧黄铜，夕照下的屋檐带一线琥珀光。'],
 ['#853c32','#51534a','#dfd4ba','保留北方渔屋的氧化铁红，窗框用亚麻白。']
]
const sunPaths=[[-.684,-.511,.716],[-.814,-.325,.247],[.597,-.594,.655],[-.374,-.458,.81]].map(unit)
const oneHot=k=>[0,1,2,3].map(i=>+(k===i))
function skyState(s=1,l=[0,2,2,1][s],palette=0){
 return {light:oneHot(l),season:oneHot(s),palette,filmic:true}
}
function dayAxis(o){
 const sun=unit(sunPaths.reduce((v,x,i)=>add(v,mul(x,o.light[i])),[0,0,0]))
 const sx=unit(cross(sun,[0,0,1])),sy=cross(sx,sun)
 return {sun,sx,sy,rangeZ:o.rangeZ||294,lightSize:o.lightSize||156,focus:o.focus||[0,5,29]}
}
function auroraBlend(from,to,u){
 return {...to,light:lerp(from.light,to.light,u),season:lerp(from.season,to.season,u)}
}
function roomLight(eye,r,t,o){
 const choices=[
  [[-58,-82,23.7],8,1,.58,.184,4.8],[[-56.9,-79.06,13.49],6.8,1,.429,.131,2.27],
  [[-28.9,-30.2,8.1],6.66,1,.412,.104,3.8],[[-26,-33,8.54],5,1,.61,.305,1.78],
  [[-42,-13.4,12.4],7.64,1,.381,.108,4.46],[[-37.6,-15.4,12.13],4.7,1,.52,.203,1.69],
  [[20.4,-27.13,9.94],6.6,1,.455,.164,2.88],[[16.42,-29.37,10.51],5.9,1,.57,.264,2.04],
  [[55.72,5.13,35.42],6.86,1,.391,.091,4.84],[[52.74,2.87,35.8],4.67,1,.52,.231,1.48],
  [[36.,-.49,27.45],8,.166,.539,.715,1.37],[[38.8,-4.7,28.17],6.,1,.481,.178,1.94],
  [[52.,66.,19.45],16.,.195,.684,1.,5.7],[[50.,61.1,16.6],8.,1,.511,.247,3.47],
  [[-63.1,21.8,47.59],7.,1.,.577,.249,2.97],[[12,-62,4.7],7,1,.565,.206,2.82],
  [[0,-40,7.36],9,.17,.73,.94,1.+o.season[2]*4],[[0,-33,6.85],7.,1,.512,.156,2.7]
 ]
 if(!o.single){
    if(meta.places.HALL){
      const H=meta.places.HALL
      for(const [a,r0,R,G,B,power]of [
         [[0,18,11],20,1,.677,.342,32],[[0,32.1,6.3],16,1,.604,.313,24],[[0,34.97,9.61],19,.239,.725,1.,34],
         [[0,5.46,4.25],11,1,.67,.36,10],[[0,21.45,15.47],14,1,.707,.35,19],
         [[-17.5,9.6,6.53],8.,1,.55,.305,10],[[17.5,9.6,6.53],8.,1,.55,.305,10],
         [[-6.63,33.63,3.97],9.,1,.71,.358,8.4],[[6.63,33.63,3.97],9.,1,.63,.34,8.4]
      ])choices.push([add(H.origin,a),r0,R,G,B,power])
      for(const {position}of H.lounges?.lights||[])choices.push([add(H.origin,position),7.85,1,.668,.313,10.4])
    }
    for(let x of [-2.94,3.42])choices.push([rigidPoint(r.DINER,[x,.38,3.05]),5.4,1,.432,.114,3.36])
    choices.push([rigidPoint(r.BOAT,[0.,.55,4.9]),6.8,1,.519,.223,2.73])
    choices.push([rigidPoint(r.ENGINE,[5.65,0,2.43]),8.2,1,.649,.292,4.1])
 }
 if(o.studioLights)choices.splice(0,choices.length,...o.studioLights)
 let points=[],tints=[],count=0
 const a=choices.map(([p,s,...rgb])=>({p,s,rgb,d:hypot(...sub(eye,p))})).sort((a,b)=>a.d-b.d)
 for(let i=0;i<6;i++){
    if(a[i]&&a[i].d<70){
       let {p,s,rgb}=a[i]
       const k=.87+.033*sin(4.36*t+p[0])+.017*cos(8.78*t+p[1])
       points.push(...p,s);tints.push(...rgb.slice(0,3),rgb[3]*k*(.87+.12*o.light[2]))
       count++
    }else{points.push(0,0,0,0);tints.push(0,0,0,0)}
 }
 return {points,tints,count}
}

// Distances in metres. Every place uses the same Z-up world and the same clock.
const land=meta.places,seaLevel=.034
const eyes=(p,h=1.6)=>[p[0],p[1],p[2]+h]
const inBox=(p,b,r=0)=>p[0]>=b[0]-r&&p[0]<=b[2]+r&&p[1]>=b[1]-r&&p[1]<=b[3]+r
const length2=(p,q)=>hypot(q[0]-p[0],q[1]-p[1])
const distance=(p,q)=>hypot(q[0]-p[0],q[1]-p[1],p[2]-q[2])
const lookYaw=(a,b)=>atan2(b[0]-a[0],b[1]-a[1])
const nearAngle=(a,b)=>a+atan2(sin(b-a),cos(b-a))
const stationFrame=st=>({p:eyes(st.center,1.113),yaw:atan2(st.forward[1],st.forward[0])})
const Stops=Transit.stations.map(st=>({...st,frame:stationFrame(st)}))
// Ground tests are in building coordinates. The same survey produces the chair
// instances, Blender links, armature anchors and the numbered visitor plan.
const Palace=(()=>{
 const H=land.HALL
 if(!H)return null
 const at=p=>add(p,H.origin),local=p=>sub(p,H.origin),lounge=H.lounges
 const occupied=new Set(H.audience.map(q=>q.id))
 const doors=lounge.rooms||[]
 const cameras=H.cameras.map((c,id)=>({...c,p:eyes(c.eye,-1.6),id,about:doors[id-12]?.story||c.area}))
 const speakers=H.anchors
 function stalls(y){
    if(y<7.025||y>27.805)return .019
    if(y<8.825)return .014+.872/6*(1+Math.floor((y-7.025+.00001)/.36))
    let row=y<19.245?min(7,Math.floor((y-8.825+.00001)/1.07)):min(15,8+Math.floor((y-19.245+.00001)/1.07))
    return .046+.056*(15-row)
 }
 function seatLabel(s){return s.group+' · '+s.block+' '+s.row+' 排 '+s.index+' 座'}
 function isle(s){
    let [x,y,z]=s.p,S=x>0?1:-1
    if(s.group==='池座'){
       const a=abs(x)<3.392?0:abs(x)<8.67?S*6.519:S*13.211
       return at([a,y,abs(a)>10?.018:stalls(y)])
    }
    if(s.group==='南看台')return at([abs(x)<3.39?0:S*6.515,y+.2675,z])
    const bay=Math.floor((s.id-450)%48/12)
    return at([S*(s.row===1?9.076:10.264),12.96+6*bay,z+.012])
 }
 const seats=H.chairs.map(s=>{
   return {...s,free:!occupied.has(s.id),eye:at(s.eye||eyes(s.p,1.219)),exit:isle(s),title:seatLabel(s)}
 })
 const seatPoint=q=>eyes(q.eye,-.493)
 function inHall(eye){const [x,y,z]=local(eye);return abs(x)<21.2&&y>-.04&&y<44&&z>-.112&&z<26.43}
 function track(pairs,y){
   for(let i=1;i<pairs.length;i++)if(y<=pairs[i][0]){
      const a=pairs[i-1],b=pairs[i]
      return mix(a[1],b[1],clamp((y-a[0])/(b[0]-a[0])))
   }
   return pairs.at(-1)[1]
 }
 function roomAt(p){
   const [x,y,z]=p
   if(z<5.4||abs(x)<15.486)return -1
   return doors.findIndex(q=>inBox(p,q.bounds))
 }
 function floor(p,margin){
   let u=local(p),[x,y,z]=u,X=abs(x)
   if(y< -2.29||y>44.431||X>21.37)return undefined
   function put(h,label,room=2,ground='wood'){
      if(abs(z-h)>margin+.001)return null
      return {p:[p[0],p[1],H.origin[2]+h],ground,label,room}
   }
   if(y<.672){
      if(X>4.372&&y<-.209)return undefined
      if(y<-.208||y<.08&&X<3.04)return put(track([[-2.16,-1.08],[-1.98,-.883],[-.18,.014],[0,.016]],y),'水晶宫正门',-1,'stone')
      if(X>3.004)return null
      return put(.019,'水晶宫前厅')
   }
   if(y>43.39||X>20.363||X<5.59&&y>42.685&&z<5.64)return null
   if(abs(X-11.15)<.592&&H.piers.some(b=>hypot(X-11.15,y-b)<.59))return null
   if(X>15.479&&X<19.511&&y>=3.846&&y<=16.469){
      const hole=y>=7.849
      if(hole||z<3.604){
         if(abs(X-17.5)>1.288&&y>3.857&&y<16.42)return null
         return put(track(H.stairs.track,y),x>0?'东翼大阶梯':'西翼大阶梯')
      }
   }
   if(z>=4.548){
      if(y>7.656&&y<40.334&&X<(y<31.217?8.99:11.421))return null
      if(X>=15.405&&y>18.151&&y<39.649){
         const doorID=roomAt(u)
         if(doors.some(d=>d.wallBoxes.some(b=>inBox(u,b,.196)))||lounge.obstacles?.some(d=>inBox(u,d.box,.213)))return null
         if(doorID>=0)return put(H.upper+.018,doors[doorID].name)
      }
      if(y>=7.956&&y<31.564&&X<12.25){
         const j=clamp(Math.floor((y-7.956)/6.),0,3)
         if(abs(y-12.96-6*j)<.242){
           const tread=[[9.06,.35],[9.39,.52467],[9.672,.69933],[9.954,.874],[10.673,.874],[10.983,.6992],[11.293,.5244],[11.603,.3496],[11.913,.1748],[12.068,.006]]
           return put(H.upper+.008+track(tread,X),(x<0?'西':'东')+'楼座 · '+(j+1)+'号包厢')
         }
         if(X<11.061||X<12.199&&abs(y-12.96-6*j)<.526)return null
      }
      if(y>3.178&&y<7.345&&X<10.298){
         if(X>.808&&abs(X-6.515)>.549){
            if(y>3.913)return null
         }else return put(H.upper+track([[3.178,.012],[3.334,.174],[4.257,.695],[4.9075,.695],[5.4425,.5535],[5.9775,.412],[6.5125,.2705],[7.0475,.129],[7.383,.018]],y),'二层南看台')
      }
      return put(H.upper+.02,y<8?'二层南看台':y>40?'琴后环廊':(x>0?'东侧环廊':'西侧环廊'))
   }
   if(X>5.531&&X<10.467&&y>3.78&&y<5.43||abs(X-8.014)<.583&&y>5.03&&y<6.065||hypot(X-5.004,y-5.444)<.411)return null
   if(X<10.942&&y>=7.025&&y<27.805){
      const gap=y>=17.55&&y<=19.064
      if(!gap&&X>.797&&abs(X-6.519)>.538)return null
      let h=stalls(y)
      if(gap&&X>10.727)h=.32
      return put(h,'水晶宫 · '+(gap?'中排十字道':X<1?'池座中道':x>0?'池座东道':'池座西道'))
   }
   if(y>17.529&&y<19.089&&X<=11.451)return put(X>11.087?.16:.32,'池座短梯')
   if(X<10.922&&y>31.151&&y<40.013||abs(X-8.55)<1.585&&y>=29.149&&y<=31.153){
      if(y<31.622){
         if(abs(X-8.55)>1.026)return null
         return put(track([[29.36,.016],[29.53,.17],[31.23,1.02],[31.4,1.02]],y),'上台阶')
      }
      if(X>10.216||y>39.561)return null
      const within=rect=>inBox(u,rect,.154)
      if((H.stage.walkBoxes||[]).length){
         if(H.stage.walkBoxes.some(within))return null
         for(let q of H.stage.performers)if(length2(q.p,u)<(q.name==='thor'?.772:.512))return null
      }else{
         if(y>=36.361&&y<38.27&&X>.961&&X<9.314||x< -4.823&&x> -8.191&&y>32.88&&y<35.546)return null
         for(const [a,b,r]of [[0,33.82,.794],[-1.835,32.735,.654],[-5.18,34.32,.642],[2.05,34.06,.582],[3.93,34.70,.606],[-2.1,35.84,.596],[5.6,35.88,.584]])if(hypot(x-a,y-b)<r)return null
      }
      return put(1.02,y>=37.5?'管风琴背后':'水晶宫舞台')
   }
   if([[11.995,15.457],[11.985,21.521],[12,27.516]].some(([a,b])=>hypot(X-a,y-b)<.606))return null
   return put(y<7?.021:.018,y<7?'水晶宫前厅':y<28?'一层柱廊':'舞台前厅')
 }
 return {at,local,seats,seatPoint,cameras,occupied,inHall,roomAt,floor,speakers,H}
})()
const RoomList=[
 ['极光玻璃屋','东坡 · 二号圆顶','E3',0,'站在床脚仰望，让光带越过铸铁炉。'],
 ['暖炉餐车','极夜号 · 随车','DINER',0,'沿中间的地毯往车尾走，经过留声机就到露台。'],
 ['水晶宫音乐厅','冰拱下 · 546 席','HALL',0,'从中央走道靠近舞台，或沿前厅两侧大阶梯登上环廊。'],
 ['壁炉书屋','原木巷 · 西街','E1',2,'摇椅旁的书摊开着，手套还在炉边烤。'],
 ['露天热泉','杉木亭 · 东坡','E3',2,'木栏外是蓝色的暖泉。停一会儿，看看水雾散开。'],
 ['木偶钟表铺','钟表街 · 东巷','E1',1,'靠近木偶，听钟摆走过一秒。'],
 ['热可可烘焙店','炉火街 · 西巷','E1',0,'芙蕾雅还留了一包热肉桂卷。'],
 ['灯塔暖阁','西礁 · 旋梯尽头','E0',0,'海图桌右手的旧航海箱里，藏着一片极光。']
].map(([name,area,zone,i,about],id)=>{
 const shot=land[zone].cameras[i]
 const e=shot.eye,f=eyes(e,-1.6)
 return {...shot,id,zone,name,area,about,p:f,fov:[67,65,70,67,64,64,66,67][id],target:shot.target}
})
const Landings=['冰川顶脊','石桥墩顶','灯塔灯帽','烘焙店尖顶','玻璃圆顶','热泉松枝台','冰雕主拱','栈桥灯柱墩','钟表铺阳台','东林观景塔','拖船舵楼','极夜号车顶'].map((name,i)=>{
  const id='RF-'+String(i+1).padStart(2,'0')
  const owner=Object.keys(land).find(k=>land[k].anchors?.[id])
  return {id,name,owner,p:land[owner].anchors[id],height:[1.56,.97,.94,.89,.97,1.01,1.14,.98,1.08,1.6,.98,1.04][i],
   target:[[0,-62,4],[-12,14.4,47],[5,-11,16],[-53,-78,12],[1,50,72],[37.5,-1,26],[.5,8,43],[-17,-74,18],[0,-39,8],[1,26,39],null,null][i]}
})
function roofPose(i,r){
 let {p,target,owner,height,id}=Landings[i]
 const guide=i===0?land.E4.cameras[6]:land[owner]?.roofViews?.[id]
 if(guide)return toCam(guide.eye,guide.target,guide.fov||64)
 if(i===7)return toCam(eyes(p,1.222),[10.9,-120.,10.1],69)
 if(i===8)return toCam(eyes(p,1.57),[-9.43,-52,7.28],69)
 if(i===11)return anchoredCamera(r.DINER,[-1.33,-.12,4.1+height],[11,0,3.49],65)
 if(i===10)return toCam(rigidPoint(r.BOAT,eyes(p,height)),[0,12,21],64)
 return toCam(eyes(p,height),target,64)
}
const Passage=(()=>{
 const segments=[],net=[],cell=new Map(),obstacles=[]
 const cells=(x,y)=>Math.floor(x*2.1)*2048+Math.floor(y*2.1)
 const edge=(i,j)=>{if(i!==j){const w=distance(net[i].p,net[j].p);net[i].to.push([j,w]);net[j].to.push([i,w])}}
 const connect=(p,previous,k,index)=>{
   let n=net.length
   const key=cells(...p)
   net.push({p,to:[],k,index})
   if(previous!=null)edge(n,previous)
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
     for(let j of cell.get(key+dx*2048+dy)||[]){
       const q=net[j]
       if((q.k!==k||q.index!==index)&&distance(q.p,p)<.307)edge(n,j)
     }
   }
   if(!cell.has(key))cell.set(key,[])
   cell.get(key).push(n)
   return n
 }
 function walk(k,index,points,width,ground='wood'){
    let n=connect(points[0],null,k,index)
    for(let i=1;i<points.length;i++){
       const a=points[i-1],b=points[i],d=sub(b,a),L=length2(a,b)
       if(L<.0001)continue
       const radius=typeof width==='function'?width(i):width
       segments.push({a,b,k,index,radius,len:L,d,label:land[k]?.walks?.[index]?.name,ground})
       let h=Math.ceil(distance(a,b)/.32)
       for(let j=1;j<=h;j++)n=connect(lerp(a,b,j/h),n,k,index)
    }
 }
 const radius={
  E0:[1.71,.637,.596,i=>i<4?.93:i<6?.418:.374],
  E1:[.604,...land.E1.paths.map(q=>q.width/2-.31),.592,.592],
  E2:[.425,.415],E3:[i=>i<=8?.606:1.12,.79,.556,.834,.403,.521,.526,.546],
  E4:[1.59,1.048,1.59],LINK:[1.36,1.036,.839],WEST:[.966]
 }
 for(const k in radius)for(const [i,w] of land[k].walks.entries()){
    walk(k,i,w.points,radius[k][i],k==='E4'?'ice':k==='E1'&&i>0&&i<8?'snow':k==='E2'?'stone':'wood')
 }
 for(const [index,q]of (land.HALL?.walks||[]).entries())walk('HALL',index,q.points,q.radius||.64)
 // The long pier and the attic stairs meet the same centreline graph as the shops.
 walk('E3',8,[[40.9,-4.1,26],[39.3,-3.82,26],[38.55,-3.4,26]],.62)
 walk('E4',3,[[48,57.6,14],[50.24,55.51,14]],1.07,'ice')
 walk('E4',4,[[51.1,59.6,14],[49.6,60.9,14]],.84,'ice')
 walk('E0',4,[[-57.46,-83.5,12],[-57.25,-82.93,12]],.45)
 walk('E0',5,[[-56.68,-83,12],[-56.08,-82.04,12]],.395)
 for(let i=1;i<4;i++){
   const f=Stops[i].frame,w=Stops[i].side
   walk('PLATFORM',i,[[-4,w*2.47,0],[0,w*2.65,0],[4.52,w*3.48,0]].map(p=>rigidPoint(f,p)),.572,'stone')
 }
 function obstacle(rect,z1,z2,r=.205){obstacles.push({rect,z1,z2,r})}
 for(const b of land.E1.furniture)obstacle(b,5.86,10.85)
 for(const k of ['E3','E4'])for(const {min:a,max:b}of land[k].obstacles)obstacle([...a.slice(0,2),...b.slice(0,2)],a[2]-.26,b[2],.172)
 for(const k of ['table','chest'])obstacle(land.E0.obstacles[k],11.87,13.64)
 function blocked(p){
   const z=p[2]
   for(const o of obstacles)if(z>=o.z1&&z<=o.z2&&inBox(p,o.rect,o.r))return true
   if(z>3.33&&z<11.89&&length2(p,[-58,-82])<.96)return true
   if(z>11.7&&z<12.21&&p[0]<-58.23&&length2(p,[-58,-82])<1.352)return true
   return false
 }
 function nearest(p,accept=()=>true){
   let hit=null,d=Infinity,i=-1
   for(let j=0;j<net.length;j++){
     const q=net[j],dd=distance(p,q.p)
     if(dd<d&&accept(q)){i=j;hit=q;d=dd}
   }
   return {i,hit,d}
 }
 function route(a,b){
    let from=nearest(a),goal=nearest(b)
    if(from.i===-1||goal.i===-1)return null
    const open=new Set([from.i]),dist=new Float64Array(net.length).fill(Infinity)
    const prev=new Int32Array(net.length).fill(-1)
    dist[from.i]=0
    while(open.size){
       let best=Infinity,cur=-1
       for(let i of open){const f=dist[i]+distance(net[i].p,b);if(f<best){best=f;cur=i}}
       if(cur===goal.i){
         const pts=[]
         for(let j=cur;j!==-1;j=prev[j])pts.push(net[j].p)
         return {points:pts.reverse(),length:dist[cur],start:from.d,arrival:goal.d}
       }
       open.delete(cur)
       for(const [n,w]of net[cur].to){
         const price=dist[cur]+w
         if(price<dist[n]-1e-5){prev[n]=cur;dist[n]=price;open.add(n)}
       }
    }
    return null
 }
 function station(p,extend=0){
   for(const [i,s]of Stops.entries()){
     if(distance(p,s.platform)>max(16,s.length))continue
     const q=invPoint(s.frame,p)
     if(abs(q[0])>s.length*.5-.241+extend||q[1]*s.side<1.821-extend||q[1]*s.side>1.65+s.width-.234+extend||abs(q[2])>1.+extend)continue
     return {i,s,q}
   }
   return null
 }
 function platformBlock(st){
    let {i,s,q}=st
    if(i!==0)return false
    for(let x of [-4.97,-1.485,2,5.485,8.97])for(let y of [-3.46,-8.7])if(length2(q,[x,y])<.402)return true
    return [[1.2,-9.09,8.8,-5.68],[-4.37,-5.5,-2.1,-4.76],[-6.94,-6.04,-6.04,-5.14]].some(b=>inBox(q,b,.172))
 }
 function project(p,seg){
   const {a,d,len}=seg
   const u=clamp(((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1])/(len*len))
   return [a[0]+u*d[0],a[1]+u*d[1],a[2]+u*d[2]]
 }
 function ice(p){
   let [x,y,z]=p
   if(y< -161||x< -86||x>88||y> -67)return false
   if(y> -94){
     if(y> -78&&x> -46)return false
     if(inBox(p,[1.4,-90.6,20.4,-78.48])||inBox(p,[9.01,-85,14.94,-60]))return false
     if(x< -50&&y> -91)return false
   }
   return true
 }
 function floor(p,season,margin=.278){
    let [x,y,z]=p
    if(Palace&&y>41.6&&y<88.54&&x>-27.5&&x<15.5&&z>12.1&&z<23.57){
       const hall=Palace.floor(p,margin)
       if(hall!==undefined)return hall
    }
    let best=Infinity,got=null
    function offer(h,g,cost,room=-1,label=''){
       const dz=abs(z-h)
       if(dz>margin||cost+dz*.15>=best)return
       const pos=[x,y,h]
       if(blocked(pos))return
       got={p:pos,ground:g,room,label}
       best=cost+dz*.15
    }
    // Exact interiors take priority over projected beams and stairs.
    for(let i=0;i<3;i++){
       const {center:c,half,door,clearWidth}=land.E1.rooms[i]
       if(abs(x-c[0])<half[0]-.21&&abs(y-c[1])<half[1]-.21||abs(x-door[0])<clearWidth/2-.199&&abs(y-door[1])<.72)offer(c[2],'wood',-.9,[6,5,3][i])
    }
    for(let i=0;i<4;i++){
       let {center:c,radius:r}=land.E3.floors[i]
       if(length2(p,c)<r-.223||length2(p,land.E3.doors[i])<.633)offer(c[2],'wood',-.9,0)
    }
    if(inBox(p,[32.76,-4.86,41.62,-3.29])||inBox(p,[39.96,-4.61,41.82,3.48]))offer(26,'wood',-.77,4)
    if(length2(p,[-58,-82])<3.493&&(x>=-58.12||length2(p,[-58,-82])>2.44))offer(12,'wood',-.79,7)
    if((x-51.98)**2/66.+(y-64.)**2/86.<1.||inBox(p,[49.2,68.3,56.64,72.35]))offer(14,'ice',-.68,-1,'蓝冰排练厅')
    if(inBox(p,[20,52,27.73,60.18]))offer(14,'ice',-.343,-1,'融水浅滩')
    if(inBox(p,[-5.52,-44.52,5.5,-38.11]))offer(4,'snow',-.6,-1,'冰雕广场')
    let st=station(p)
    if(st&&!platformBlock(st))offer(st.s.frame.p[2],'stone',-.56,-1,st.s.name)
    for(let box of land.E0.floors.rect_xyxyZ){
       if(!inBox(p,box,-.17))continue
       let hut=land.E0.obstacles.huts_xyxy.findIndex(v=>inBox(p,v,.179))
       if(hut<0||inBox(p,land.E0.obstacles.huts_xyxy[hut],-.45))offer(box[4],'wood',-.573,-1,hut<0?'南港栈桥':'冰钓小屋')
    }
    if((season===1||season===2)&&ice(p))offer(seaLevel,'ice',.24,-1,'冰镜海湾')
    if(best<-.4)return got
    for(let seg of segments){
       const {a,b,k,index,radius,ground,label}=seg
       if(k==='HALL'&&index!==0)continue
       if(z<min(a[2],b[2])-margin||z>max(a[2],b[2])+margin||x<min(a[0],b[0])-radius||x>max(a[0],b[0])+radius||y<min(a[1],b[1])-radius||y>max(a[1],b[1])+radius)continue
       const c=project(p,seg),u=length2(c,p)
       if(u>radius)continue
       if(k==='E2'&&st&&platformBlock(st))continue
       if(k==='E0'&&index===3&&z>3.46&&z<12.2&&y< -79.48)offer(c[2],ground,u,7,label)
       else offer(c[2],ground,u,-1,label)
    }
    return got
 }
 function car(p,r){
    const q=invPoint(r.DINER,p)
    return q
 }
 function cabin(p,door,side){
   let [x,y]=p
   if(inBox(p,[-6.04,-.295,5.327,.295])||inBox(p,[-6.04,-.802,-5.055,.802]))return [x,y,1.10]
   if(abs(x)<.674&&abs(y)<1.277)return [x,y,1.10]
   if(side*y>0&&side*y<2.01&&door>.61&&abs(x)<.683*door)return [x,y,1.10]
   return null
 }
 // Walking across the threshold changes coordinate systems, with no camera cut.
 function threshold(p,local,r,season){
   const st=r.state,side=st.stop.side,open=st.door>.61,frame=r.DINER
   if(local){
     if(open&&p[1]*side>=1.584&&abs(p[0])<.683*st.door){
        const pos=rigidPoint(frame,p)
        return {p:pos,ground:'stone',label:st.stop.name,room:-1,local:false}
     }
     const q=cabin(p,st.door,side)
     return q?{p:q,local:true,room:1,ground:'car'}:null
   }
   if(open&&distance(p,st.stop.door)<1.52){
     let q=car(p,r)
     if(abs(q[0])<.683*st.door&&abs(q[2]-1.1)<.24&&q[1]*side>1.206&&q[1]*side<2.075){
        if(q[1]*side<1.584)return {p:[q[0],q[1],1.1],room:1,ground:'car',local:true}
        return {p:[p[0],p[1],st.stop.frame?.p[2]??st.stop.platform[2]],room:-1,ground:'stone',label:st.stop.name,local:false}
     }
   }
   return floor(p,season)
 }
 function landNear(p,season){
   const x=floor(p,season,.68)
   if(x)return x
   const g=nearest(p)
   if((season===1||season===2)&&ice(p)&&p[2]<g.d)return {p:[p[0],p[1],seaLevel],room:-1,ground:'ice',label:'冰镜海湾'}
   const q=g.hit.p
   return floor(q,season)||{p:q,room:-1,ground:g.hit.k==='E4'?'ice':'wood',label:land[g.hit.k]?.walks[g.hit.index].name||'站台'}
 }
 return {floor,threshold,landNear,cabin,ice,station,nearest,segments,net,route,project,blocked}
})()

// Time is supplied by the same clock as the vehicles. Nothing here owns a timer.
const footpaths=[
  ['E1',4,2,5,.965,3.5],['E2',1,1,5,.953,8.96],['E1',2,0,5,.759,8.27],
  ['E1',2,2,6,.98,7.143],['E0',0,2,4,.71,11.78],['LINK',0,1,6,.98,4.57],
  ['E1',7,7,10,.633,2.7],['E3',1,4,10,.949,4.5]
].map(([k,idx,a,z,v,offset],i)=>{
 const nodes=land[k].walks[idx].points.slice(a,z+1)
 const c=[0]
 for(let q=1;q<nodes.length;q++)c.push(c.at(-1)+distance(nodes[q],nodes[q-1]))
 const L=c.at(-1)
 const at=x=>{x=clamp(x,0,L);let j=max(0,c.findLastIndex(v=>v<=x));if(j>=c.length-1)return nodes.at(-1);return lerp(nodes[j],nodes[j+1],(x-c[j])/(c[j+1]-c[j]))}
 return {nodes,v,offset,at,L}
})
function pedestrian(i,t,b){
 const {v,offset,L,at}=footpaths[i]
 const ease=1.2,travel=L/v+ease,half=travel+3.73+.44*(i%3)
 const phase=wrap(t+offset,half*2),u=phase%half,sign=phase>half?-1:1
 const f=min(u,travel),rem=travel-f
 const d=f<ease?.5*v*f*f/ease:rem<ease?L-.5*v*rem*rem/ease:(f-.5*ease)*v
 const w=min(1,f/ease,rem/ease)
 const s=sign>0?d:L-d
 let p=at(s)
 const delta=sub(at(s+.68),at(s-.68))
 const yaw=atan2(delta[0],-delta[1])+(sign<0?PI:0)+PI*smooth(travel+.63,half-.43,u)
 // Passing lanes leave the middle of each path free.
 const n=unit([delta[1],-delta[0],0])
 p=add(p,mul(n,[.604,.02,-.6,.61,.671,.47,.44,.386][i]))
 let q={p,yaw}
 const look=invPoint(q,b.eye)
 q.options={look,walk:w,travelled:d,phase:2*PI*d/.896,greet:(1.-smooth(1.,3.1,hypot(...look)))*.62}
 return q
}
const perches=[[11.82,-86.94,1.513],[14.09,-87.37,1.514],[10.22,-84.34,1.514]]
function gullAt(i,t,b,life){
 const a=perches[i],local=t+1.72*i
 const passed=life?.air?.[i],forced=Number.isFinite(passed)&&t-passed>=0&&t-passed<14.
 const u=forced?t-passed:wrap(local+15.,42.+3.06*i)
 const fly=smooth(.23,.91,u)*(1.-smooth(12.3,13.57,u))
 const v=clamp((u-.35)/13),h=sin(v*PI),angle=v*PI*2.
 let p=add(a,[(7.84+i)*sin(angle),-(13.+i*.94)*h*h,7.8*h+.24*sin(2.*angle)*h])
 let yaw=atan2((7.84+i)*cos(angle),(6.5+i*.47)*sin(angle))
 if(u>13.35)yaw=PI*.5
 const alert=1.-smooth(1.74,3.77,distance(b.eye,p))
 const flap=(abs(v-.5)<.21?.2:local*16.76)
 return {p,yaw,roll:fly*.183*sin(angle),options:{alert,flight:fly,flap,phase:i*2.49}}
}
function lifeState(){return {air:[],seated:[],laps:[0,0],present:[],wake:-1,breath:[]}}
function senseLife(life,t,eye,r){
 for(let i=0;i<2;i++){
   const q=invPoint(r.DINER,eye)
   const d=abs(q[0]-(i?-2.846:2.882))
   if(d<1.47&&abs(q[1])<1.36&&abs(q[2]-2.7)<.94&&!life.present[i]){
     life.seated[i]=t;life.present[i]=true
   }else if(d>2.24||abs(q[1])>2.31)life.present[i]=false
 }
 const d=hypot(eye[0]-8.495,eye[1]+87.561)
 if(d>5.8||eye[2]<1.73||eye[2]>6.3)life.dock=null
 else if(d<3.28&&eye[2]>2.1&&eye[2]<4.3&&life.dock==null)life.dock=t
 for(let i=0;i<3;i++){
   if(t-(life.air[i]??-100)>18.&&distance(eye,perches[i])<2.64&&gullAt(i,t,{eye},life).options.flight<.01)life.air[i]=t
 }
}
function company(result,b,t,r,o,season){
 for(let i=0;i<footpaths.length;i++){
   const q=pedestrian(i,t,b)
   if(distance(b.eye,q.p)<62.)result['walker'+i]=[q]
 }
 const look=invPoint(r.DINER,b.eye)
 for(let i=0;i<2;i++){
   const d=distance(look,[i?-2.846:2.882,i?-.944:.944,2.15])
   if(d>22.)continue
   let elapsed=o.visits?.[i]??(o.life?.seated?.[i]!=null?t-o.life.seated[i]:0)
   const greet=(1.-smooth(1.11,3.07,d))*smooth(0,.5,elapsed)
   result['guest'+i]=[{p:r.DINER.p,yaw:r.DINER.yaw,pitch:r.DINER.pitch,options:{look,greet,elapsed}}]
 }
 const engineLook=invPoint(r.ENGINE,b.eye)
 const {state}=r,side=state.waiting?state.stop.side:state.left<3.5?state.next.side:0
 const elapsed=state.waiting?state.stop.wait+state.u:0
 if(hypot(...engineLook)<46.)for(let i=0;i<2;i++){
    let q=r.ENGINE,sign=i?1:-1
    result['cabcrew'+i]=[{p:q.p,yaw:q.yaw,pitch:q.pitch,options:{side,speed:state.v,waiting:state.waiting,elapsed,door:state.door,look:engineLook,greet:1.-smooth(2.56,5.31,distance(engineLook,[-4.45,sign*.8,3.44]))}}]
 }
 const gang={p:[8.495,-87.561,1.5],yaw:2.65}
 const dd=distance(gang.p,b.eye)
 if(dd<71.)result.docklife=[{...gang,options:{look:invPoint(gang,b.eye),elapsed:o.dockTime??(o.life?.dock!=null?t-o.life.dock:0),greet:1.-smooth(2.4,5.7,dd)}}]
 if(land.HALL&&typeof Musicians!=='undefined'&&distance(b.eye,[-6,65.45,21.])<66.){
    const origin=land.HALL.origin
    const play=o.play??1,clap=o.clap??(smooth(20.2,21.67,wrap(t,24))*(1.-smooth(23.28,24.,wrap(t,24))))
    for(const [i,q]of Musicians.places.entries()){
      const p=add(q.p,origin),yaw=q.yaw
      result['musician'+i]=[{p,yaw,options:{look:invPoint({p,yaw},b.eye),play}}]
    }
    for(const q of land.HALL.audience){
      const p=add(q.p,origin),yaw=q.yaw
      if(distance(p,b.eye)>46.)continue
      const k='audience'+q.index
      const greet=1.-smooth(.85,1.98,distance(eyes(p,1.13),b.eye))
      ;(result[k]??=[]).push({p,yaw,options:{look:invPoint({p,yaw},b.eye),greet,phase:q.phase,clap}})
    }
 }
 const herd=land.E4.herd
 result.reindeer=herd.filter(([p])=>distance(p,b.eye)<83).map(([p,yaw],i)=>{
     let q={p,yaw,scale:i===1?.916:1.}
     q.options={phase:2.46*i,alert:1.-smooth(2.65,6.95,distance(b.eye,p)),look:invPoint(q,b.eye)}
     return q
 })
 result.gull=perches.map((_,i)=>gullAt(i,t,b,o.life)).filter(q=>distance(q.p,b.eye)<61.)
 // A high pair ride the updraught on the lighthouse side of the bay.
 for(let j=0;j<2;j++){
   const t0=t+j*.876,a=.184*t0+j*.31
   const p=[-36.+33.*sin(a),-95-18.*cos(a),16.+4.8*sin(a*2.31)+2.61*j]
   if(distance(p,b.eye)<105.)result.gull.push({p,yaw:atan2(33.*cos(a),-18.*sin(a)),roll:.197*sin(a),options:{phase:2.1*j,flight:1,flap:.2+smooth(.36,.81,cos(t*.91+j))*.87*sin(t*15.34)}})
 }
}
function samplePort(m,t,q){
 if(m.person==null)return q.joints
 const o=q.options||{}
 if(m.anim==='audience'||m.anim==='musician')return Musicians.sample(m,t,o)
 if(m.anim==='passenger')return Passengers.sample(m,t,o)
 if(m.anim==='wild')return Wildlife.sample(m,t,o)
 if(m.anim==='cabcrew')return CabCrew.sample(m,t,o)
 if(m.anim==='docklife')return DockLife.sample(m,t,o)
 if(m.walker!=null)o.phase=o.travelled*2*PI/(m.rig.stride||.896)
 return WinterCast.sample(m,t,o)
}

const stationBeacon=meta.places.E0?.anchors?.beacon||[-58,-82,23.7]
const xySimple=q=>q.p||q
function residentAt(i,t,season){
 const q=meta.cast[i]
 if(i!==8)return q
 const index=typeof season==='number'?season:season.indexOf(max(...season))
 const [p,yaw]=[[[-59.6,20.7,45.113],2.51],[[-2.15,-78.83,.013],.614],[[1.56,-39.19,4.025],.24],[[39.85,-3.84,26.02],2.41]][index]
 return {p,yaw}
}
function stageCast(t,b,o,r){
 const result={}
 if(o.crowd===false)return result
 const season=o.season.indexOf(max(...o.season))
 meta.cast.forEach((person,i)=>{
   const q=residentAt(i,t,season),look=invPoint(q,b.eye)
   const d=hypot(...look)
   if(d>85.)return
   const greet=max(1.-smooth(1.44,4.77,d),o.greet===i?1:0)
   result['resident'+i]=[{p:q.p,yaw:q.yaw,options:{season,look,greet}}]
 })
 company(result,b,t,r,o,season)
 return result
}
function turnAt(p,axis,a){
 const yaw=axis[2]*a,pitch=-(axis[1]*a),roll=axis[0]*a
 const q={p:[0,0,0],yaw,pitch,roll}
 q.p=sub(p,rigidPoint(q,p));return q
}
function arrange(b,t,o){
 const rail=o.railT??t,icy=o.season[1]+o.season[2]
 const r=Transit.paint(t,rail,icy)
 const actors=o.single?{}:stageCast(t,b,o,r)
 const angle=1.62+t*.401
 const beam=[cos(angle),sin(angle)]
 const movers={}
 for(const k of ['E0','E1']){
   for(const node of (meta.places[k]?.moving||[])){
     const key=node.node
     let a=angle
     if(key.startsWith('CLOCK_')){
       if(key.endsWith('pendulum'))a=.247*cos(PI*t)
       else a=key.endsWith('hour')?1.88+t*.00873:.715+t*.10472
     }else if(key.startsWith('PUPPET_')){
       a=((node.travelDegrees||15)*rad)*sin(3.12*t+.44*(key.length%5))*(.46+.54*o.season[2])*(key.endsWith('R')?-1:1)
     }
     movers[key]=turnAt(node.pivot,node.axis,a)
   }
 }
 const lamp=roomLight(b.eye,r,t,o)
 const matrices=m=>{
   if(o.single)return o.transforms?.[m.name]||[still]
   const tag=m.name,key=m.anim||''
   if(tag==='BOAT'&&key==='PROP_Screw'){
      let q=turnAt(meta.places.BOAT.anchors.propeller,[0,1,0],t*9.31)
      return [{...q,p:rigidPoint(r.BOAT,q.p),yaw:r.BOAT.yaw,roll:r.BOAT.roll}]
   }
   if(tag==='BOAT'||tag==='DINER'||tag==='TENDER'||tag==='ENGINE')return [r[tag]]
   if(key.startsWith('THAW_')&&o.season[3]<.42)return []
   if(movers[key])return [movers[key]]
   if(m.instances)return m.trees??=(m.instances.map(a=>({p:a.slice(0,3),scale:a[3],yaw:a[4]})))
   if(m.person!=null)return actors[tag]||[]
   return [still]
 }
 return {r,actors,beam,matrices,lamp,rail}
}
function selectedSpecimen(m,o){
 if(m.reflector||m.specimen!==o.active)return false
 if(m.name==='Scale'&&!o.ruler)return false
 if(m.variation!=null&&m.variation!==o.detail)return false
 return true
}
function frustum(b,ar){
 const sides=[b.front]
 for(const [n,d]of [[b.right,ar/b.lens],[b.up,1/b.lens]])for(const sign of [-1,1])sides.push(unit(add(mul(b.front,d),mul(n,sign))))
 return sides.map(n=>[...n,dot(n,b.eye)-.23,...n.map((x,i)=>x>0?i+3:i)])
}
function distanceBox(p,m){
 return hypot(...p.map((x,i)=>max(0,m.lo[i]-x,x-m.hi[i])))
}
function nearView(p,r,planes){
 for(const v of planes)if(v[0]*p[0]+v[1]*p[1]+v[2]*p[2]+r<v[3])return false
 return true
}
// LOD radii belong to the traveller, not to the orientation or screen coverage of a district.
// Use separate visibility lists per pass. A reflected view must never mutate the normal view.
function planFrame(sets,b,ar,stage,o,t){
 const poolPoint=[36.1,-.76,25.91],lake=sub(poolPoint,b.eye)
 const pool=!o.single&&hypot(...lake)<10.61&&b.eye[2]>25.98&&dot(b.front,unit(lake))>.04&&b.front[1]>-.348
 const planeZ=pool?25.91:0
 const planes=frustum(b,ar)
 // The silvered face is on the north wall of E1 upstairs.
 const glass=[11.941,68.856,22.969]
 const vanity=!o.single&&b.eye[1]>62.29&&b.eye[1]<glass[1]-.011&&b.eye[0]>7.78&&b.eye[0]<14.79&&b.eye[2]>21.12&&b.eye[2]<26.98&&nearView(glass,.794,planes)
 const flip=vanity?([x,y,z])=>[x,-y,z]:flipZ
 const BE=flip(b.eye);if(vanity)BE[1]+=2*glass[1];else BE[2]+=2*planeZ
 const B={eye:BE,front:flip(b.front),up:flip(b.up),right:flip(b.right),lens:b.lens}
 const below=frustum(B,ar)
 if(vanity){
    const plane=n=>below.push([...n,dot(n,BE)-.045,...n.map((v,j)=>v>0?j+3:j)])
    for(const axis of [0,2])for(const sign of [-1,1]){
       const n=[0,sign*(glass[axis]-BE[axis])-.783,0]
       n[axis]=sign*(BE[1]-glass[1])
       plane(unit(n))
    }
    below.push([0,-1,0,-glass[1]-.01,0,1,2])
 }
 const ocean=vanity||!!o.studioMirror||pool||!o.single&&!(b.eye[1]>69&&abs(b.eye[0])<68&&b.eye[2]<67)&&!(b.eye[1]>43.9&&b.eye[1]<93&&b.eye[0]>-28&&b.eye[0]<17&&b.eye[2]<42.1)&&b.eye[2]>.007&&b.front[2]<.018+hypot(b.up[2],b.right[2]*ar)/b.lens&&(
    b.eye[1]<-31||b.front[1]<.015&&b.eye[2]>8||abs(b.eye[0])>99||b.eye[2]>87)
 const hc=b.eye,roomEye=hc[0]>-27.55&&hc[0]<15.55&&hc[1]>43.75&&hc[1]<88.4&&hc[2]<40.72&&hc[2]>14.2
 const dh=distanceBox(hc,{lo:[-27,44,15.08],hi:[15,88,41]})
 const chamber=!o.single&&roomEye
 const frontDoor=(1.-smooth(19.,43.,abs(hc[0]+6)))*(1.-smooth(40.,54.,hc[1]))*smooth(.42,.77,b.front[1])
 const handoff=39.+frontDoor*44.
 const farLobby=o.single?0.:smooth(handoff-4.1,handoff+4.1,dh)
 const direct=[],reflections=[],shadows=[],blocks=[],actors=[],transitions=[]
 const focus=add(b.eye,mul(b.front,5.71)).map(x=>Math.round(x*3)/3)
 let base=0
 const cost=(list,m,xf,dist=0,n=m.tri,params={})=>{
   if(!n||xf.length===0)return
   let w=n*xf.length
   list.push({m,xf,dist,tris:n,cost:w,...params})
   base+=w
 }
 const fx=stage.r
 function mirrorOnly(m,xf,dist){
   let mask=null
   if(m.blocks){
      if(m.reflector)mask=m.blocks
      else mask=m.second??={ibo:m.blocks.ibo,ix:m.blocks.ix,span:m.blocks.span,boxes:m.blocks.boxes,on:new Uint8Array(m.blocks.on.length),dirty:true}
   }
   cost(reflections,m,xf,dist,mask?blockCount(mask,below):m.tri,{mask})
 }
 for(const group of sets){
    const main=group.find(v=>v.tier===1)||group[0],near=group[0],far=group.at(-1)
    if(main.reflector){
       if(ocean&&!pool&&!vanity&&(!o.single||main.specimen===o.active))mirrorOnly(main,o.single?stage.matrices(main):[still],8)
       continue
    }
    if(!o.single){
       if(main.hall==='distant'){
          if(farLobby>0.&&nearView(main.center,main.radius,planes))cost(direct,main,[still],dh)
          continue
       }
       if((main.hall==='interior'||main.hall==='stage')&&farLobby>=1.||main.hall==='rooms'&&dh>26.+frontDoor*14.||main.chairs&&dh>21.+frontDoor*17.)continue
       if(chamber&&main.name==='Bay'&&b.front[1]>.03)continue
       if(dh<6.1&&hc[1]>45&&hc[2]<39.89&&['E0','E1','WestPath','Boulevard','BOAT'].includes(main.name))continue
       if(chamber&&b.front[1]>.18&&['ENGINE','DINER','TENDER','BOAT','WestPath','E1','E0'].includes(main.name))continue
    }
    const mat=stage.matrices(main)
    if(!mat.length||o.single&&!selectedSpecimen(main,o))continue
    if(o.single){
       cost(direct,main,mat,distanceBox(b.eye,main))
       continue
    }
    if(main.chairs||main.anim==='audience'){
       const people=main.anim==='audience',bins=[[],[],[]],shadow=[]
       const closest=[1e4,1e4,1e4]
       for(let q of mat){
          const p=eyes(q.p,people?.731:.561)
          if(!nearView(p,people?.932:.751,planes))continue
          const d=distance(p,b.eye)
          let tier=d<(people?3.86:5.37)?0:d<(people?12.71:14.41)?1:2
          bins[tier].push(q);closest[tier]=min(closest[tier],d)
          if(people&&d<6.3)shadow.push(q)
       }
       for(let i=0;i<3;i++)if(bins[i].length){
          let m=[near,main,far][i]
          cost(direct,m,bins[i],closest[i],m.tri,{fallback:far,mid:main,actor:people})
       }
       if(shadow.length)cost(shadows,far,shadow,1.)
       continue
    }
    const isActor=main.person!=null,move=main.local||isActor
    const itemRadius=move?near.radius+.46:main.radius+.27
    const xf=[],rx=[],sx=[]
    let dist=1e6
    if(main.name==='Bay'){
       cost(direct,main,mat);continue
    }
    for(const q of mat){
       const c=q===still?main.center:rigidPoint(q,mul(main.center,q.scale||1))
       const radius=itemRadius*(q.scale||1)
       if(nearView(c,radius,planes)){
          xf.push(q)
          dist=min(dist,move||q!==still?distanceBox(invPoint(q,b.eye),near):distanceBox(b.eye,near))
       }
       if(vanity&&main.hall&&!main.chairs&&main.hall!=='stage'&&main.hall!=='entry'&&nearView(c,radius,below))rx.push(q)
       if(ocean&&!vanity&&!main.hall&&!chamber&&(pool?['E2','E3','E4','ENGINE','TENDER','DINER','Fjell','Woodland','Shelf'].includes(main.name):!main.separateReflection)&&(!isActor||main.name==='resident8'||main.anim==='wild'||main.name==='docklife')&&c[2]+radius>planeZ&&nearView(c,radius,below)&&!main.anim?.startsWith('CLOCK')&&!main.anim?.startsWith('PUPPET')){
          if(!main.instances||c[1]<20)rx.push(q)
       }
       if(move&&!main.alpha&&hypot(...sub(c,focus))<16.+radius)sx.push(q)
    }
    if(rx.length&&!(far.alpha&&far.name==='E1'))mirrorOnly(vanity&&main.hall==='rooms'?near:pool&&main.name==='E3'?main:far,rx,dist)
    if(sx.length)cost(shadows,far,sx,dist)
    if(!xf.length)continue
    // A near facade, distant roof and a low valley can all be in a single draw family.
    // Small indexed clusters are frustum culled before the radial cut is applied.
    if(!move&&group.length===3&&group.every(m=>m.blocks)){
       blocks.push({group,dist,xf})
    }else if(move||group.length>1){
       actors.push({group,xf,dist,main,near,far,isActor})
    }else{
       cost(direct,main,xf,dist,main.blocks?blockCount(main.blocks,planes):main.tri)
    }
 }
 for(const {group,xf,dist,main,near,far,isActor}of actors){
    let quality=1
    const hiddenCar=o.indoors&&abs(invPoint(fx.DINER,b.eye)[0])<6.2&&distanceBox(b.eye,{lo:sub(fx.DINER.p,[7,7,4]),hi:add(fx.DINER.p,[7,7,5])})<.21
    let d=dist
    if(hiddenCar&&['ENGINE','TENDER'].includes(main.name))d=max(d,18.1)
    let close=isActor?5.79:main.local?11.9:19.2
    let distant=isActor?19.1:main.local?55.6:87
    if(main.hall){close=main.hall==='stage'?13.5:9.83;distant=main.hall==='exterior'?69:26.7}
    if(chamber&&main.name==='E4')close=5
    if(main.name==='DINER')close=12.6
    if(main.name==='ENGINE'&&!hiddenCar)close=16.81
    if(main.anim==='musician'||main.name==='resident4'){close=9.52;distant=37.1}
    if(main.anim==='wild'&&main.name==='gull')close=6.
    if(d<close)quality=0
    else if(d>distant)quality=2
    let m=group.find(q=>q.tier===quality)||(quality===0?near:far)
    const handle=direct.length
    cost(direct,m,xf,dist,m.blocks?blockCount(m.blocks,planes):m.tri,{fallback:far,mid:main,actor:isActor})
    if(direct.length!==handle&&!hiddenCar){
       const half=quality===2||d>close*1.5?distant*.113:close*.132
       const [A,B,edge]=abs(d-close)<half?[near,main,close]:[main,far,distant]
       if(A!==B&&abs(d-edge)<half&&m.tri>64&&A.tri!==B.tri)
          transitions.push({draw:direct[handle],m,A,B,d,fade:smooth(edge-half,edge+half,d)})
    }
 }
 const fixed=base,start=direct.length
 let fixedMirror=reflections.reduce((x,q)=>x+q.cost,0),mirrorCost=fixedMirror
 function neighbourhood(factor){
   base=fixed+fixedMirror-mirrorCost;direct.length=start
   for(const {group,dist,xf}of blocks){
      const [near,main,far]=group
      const r=({E0:14.3,E1:13.5,E2:14.8,E3:17.2,E4:20.8,GARDEN:17.4,WestPath:12.3,Boulevard:12.5})[main.name]||15
      const scale=chamber&&!main.hall?.483:1
      const band=chamber&&main.hall?56:main.hall==='exterior'?39:main.hall==='stage'?35:main.hall==='rooms'?19:main.hall?24:43.9*scale
      const detail=main.hall==='exterior'?(chamber?39.23:22.83):main.hall==='stage'?(chamber?55.7:45.3):main.hall==='rooms'?11.86:main.hall?(main.name==='Lustre'?32.7:19.7):r*scale
      const ring=[detail*factor*.798,detail*factor*1.12,band*factor,band*1.31*factor]
      const bands=[[0,ring[1]],[ring[0],ring[3]],[ring[2],1e5]]
      for(let m of group){
         const [low,high]=bands[m.tier]
         if(dist>high+1)continue
         let n=blockCount(m.blocks,planes,b.eye,low-.18,high+.18)
         cost(direct,m,xf,dist,n,{phase:m.tier+1,ring})
      }
   }
 }
 const budget=213100
 neighbourhood(1)
 let quality=1
 // The reflection of a cavern or a room with no view of the sea is expendable.
 if(base>budget&&!vanity&&o.indoors&&b.eye[1]>-37&&b.front[1]>.18){
    for(const q of reflections)base-=q.cost;fixedMirror=0
    reflections.length=0
    // Turning back toward a window will rebuild the mirror next frame.
 }
 if(base>budget){
    for(let k of [.84,.647,.481,.326,.229]){
       if(base<=budget)break
       quality=k;neighbourhood(k)
    }
 }
 if(base>budget){
    // Limit only the least-visible tail of the reflected city. The same
    // visible prefix remains resident as the camera moves. Never trim the real
    // structure, the vehicles, the dressing mirror or the hot spring.
    for(const q of reflections)if(q.m.rankedMirror&&q.mask){
       const n=min(max(0,base-budget),max(0,q.cost-16500))
       q.tris-=n;q.cost-=n;base-=n
    }
 }
 if(base>budget){
    const optional=direct.filter(q=>q.fallback)
    optional.sort((a,b)=>b.dist-a.dist)
    for(const tier of [1,2])for(const q of optional){
       if(base<=budget)break
       const m=tier===1?q.mid:q.fallback
       if(q.tris<=m.tri||q.m.tier>=tier)continue
       let price=m.tri*q.xf.length
       base-=q.cost-price;q.cost=price;q.m=m;q.tris=m.tri
    }
 }
 if(base>budget)for(const q of reflections.slice() .sort((a,b)=>b.cost-a.cost)){
   if(base<=budget)break
   if(q.m.reflector||['ENGINE','DINER','TENDER','BOAT'].includes(q.m.name))continue
   q.skip=true;base-=q.cost
 }
 // Complementary screen masks give moving assemblies a short continuous transition.
 // The same two parts never draw the same pixel. Keep the closest transitions first.
 for(const {draw,m,A,B,fade}of transitions.sort((a,b)=>a.d-b.d)){
    if(draw.m!==m)continue
    const other=m===A?B:A
    const n=other.blocks?blockCount(other.blocks,planes):other.tri
    if(!n||n*draw.xf.length+base>budget)continue
    const ring=[fade,0,0,0]
    Object.assign(draw,{phase:m===A?4:5,ring})
    cost(direct,other,draw.xf,draw.dist,n,{phase:other===A?4:5,ring,secondary:true})
 }
 return {direct,farLobby,reflections:reflections.filter(q=>!q.skip),shadows,focus,B,vanity,ocean:ocean&&reflections.some(q=>!q.skip),base,quality,planeZ}
}

// Weather and warm vapour share one dynamic, depth-tested billboarding buffer.
function makeWeather(gl,program){
 const buffer=gl.createBuffer(),vao=gl.createVertexArray(),raw=new Float32Array(12*10000)
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 for(let i=0;i<3;i++){
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,i*16);gl.vertexAttribDivisor(i,1)
 }
 gl.bindVertexArray(null)
 function rand(i){return wrap(sin(i*196.3731+.719)*21534.119,1)}
 const chimney=[...(meta.places.E1?.chimneys||[]),...(meta.places.E0?.chimneys||[]),...(meta.places.E3?.chimneys||[])]
 const pools=meta.places.E3?.steam||[]
 const coals=Object.entries(meta.lamps||{}).filter(([k])=>/^E[0-4]$/.test(k)).flatMap(([k,v])=>v.filter((p,i)=>i%((k==='E1'||k==='E2')?3:2)===0))
 function make(b,t,o,stage,reflect=false,cap=4700){
   if(o.single)return 0
   const {r,rail}=stage
   let count=0
   const {eye,front}=b,wind=o.light[3],night=o.light[2],late=night+.7*o.light[1]
   function cloud(x,y,z,w,R,G,B,opacity,a=0,type=0,ratio=1,off=0){
     if(count>=cap||opacity<.008)return
     const d=(x-eye[0])*front[0]+(y-eye[1])*front[1]+(z-eye[2])*front[2]
     if(d<.01||d>375||w<d*.00018)return
     let i=count*12
     raw[i++]=x;raw[i++]=y;raw[i++]=z;raw[i++]=w
     raw[i++]=R;raw[i++]=G;raw[i++]=B;raw[i++]=opacity
     raw[i++]=a;raw[i++]=type;raw[i++]=ratio;raw[i++]=off;count++
   }
   for(let i=0;i<83;i++){
      const u=wrap(rail*.093+i/83,1),age=u*10.75,k=rand(i+821),f=rand(312+i)
      const q=Transit.smokestack(rail-age)
      const x=q[0]-age*(.618+.315*f)+sin(k*36.+t*.428)*u*1.96
      const y=q[1]+u*(1.7+2.11*f)+sin(u*5.+k*6.3)*u*2.18
      const z=q[2]+1.92*Math.log1p(age*1.48)+sin(u*12.-t*.413)*u*1.57+u*(3.99*k)
      const v=.99-.213*night-.109*u+.043*(f-.5)
      cloud(x,y,z,.39+(1.14+1.47*k)*sqrt(u)+u*1.37,v*.917+.042,v*.972+.021,v+.031,.69*(1.-u)**1.74,k*6.23+t*.156,0,1.06,k+.009*t)
   }
   // The exhaust leaves the vehicle with the velocity it had on this wheel revolution.
   const speed=r.state.v,fire=clamp((o.whistle||0)+smooth(-1.41,-.98,r.state.u)*(1.-smooth(.22,1.23,r.state.u)))
   if(distance(eye,r.ENGINE.p)<116.)for(let sign of [-1,1]){
     for(let i=0;i<19;i++){
       const age=wrap(t*.845+i/19,1)
       const p=rigidPoint(r.ENGINE,[3.91-speed*age*.86,sign*(1.044+age*.95),.516+age*age*.793])
       let k=sin(r.state.globalS/.85*2.-age*2.98+sign*1.36)
       cloud(...p,.176+.465*sqrt(age),.897,.925,.964,(.147+.111*k+.239*fire)*(1.-age),i,0,1.4,i*.315)
     }
   }
   if(fire>.08)for(let i=0;i<23;i++){
     let h=wrap(t*.645+i/23,1.)
     cloud(...rigidPoint(r.ENGINE,[-1.98-h*1.44,-.29+h*.74,4.24+2.99*h]),.123+.646*h,1.,.92,.78,.561*fire*(1.-h),i,0,1.3,h+i)
   }
   for(let key of ['BOAT','ENGINE']){
     const frame=r[key],boat=key==='BOAT'
     let q=rigidPoint(frame,boat?[0,3.39,7.43]:[4.96,0,3.46])
     cloud(...q,1.234,1.,.804,.418,.59,0,-1)
     for(let i=1;i<31;i++){
       let d=.635*i,ray=rigidPoint(frame,boat?[0,3.39+d,7.43-.212*d]:[4.96+d,0,3.46-.112*d])
       cloud(...ray,.366+.128*d,1.,.741,.329,(.052+.119*night)*(1.-i/31.)**1.3,0,-1)
     }
   }
   if(!reflect){
     for(const [point,id,dir,dist] of stage.breath||[]){
       if(id>=13||o.indoors)continue
       const small=id===8
       for(let i=0;i<8;i++){
         const a=wrap(t+i*.096+id*.91,3.87)
         if(a>1.18)continue
         const u=a/1.18,b=.16+.265*u
         cloud(point[0]+sin(dir)*b-.061*u,point[1]-cos(dir)*b,point[2]+.022+.146*u,
          (small?.056:.077)+.092*u,.952,.964,.986,.198*sin(PI*u)**1.46,i*.41-u,0,1.25,.077*i)
       }
     }
     const cups=[...meta.places.E1.steam,rigidPoint(r.DINER,meta.places.DINER.anchors.potSpout)]
     if(stage.cup)cups.push(stage.cup)
     for(const hot of cups)if(distance(eye,hot)<12)for(let i=0;i<17;i++){
       const u=wrap(t*.56+i/17,1)
       cloud(hot[0]+.061*u*sin(8*u+t*3.),hot[1]+.037*u*cos(9*u+t),hot[2]+u*.418,
          .018+.039*sqrt(u),1.,.884,.724,.207*(1.-u)**.62,-.27+.406*sin(t*1.667+u*10.),0,1.82,i*.331)
     }
     const fires=[[-29.58,-30.16,7.14],[-41.51,-12.44,10.97],[57.116,2.47,34.61],rigidPoint(r.DINER,[5.78,0,1.56])]
     for(let j=0;j<fires.length;j++){
       let flame=fires[j]
       if(distance(eye,flame)>16.)continue
       const d=(j<2)?[1,0,0]:j===2?[0,1,0]:rotation([0,1,0],r.DINER.yaw)
       const w=j===2?.24:j===3?.61:.796
       cloud(...flame,w,1.,.56,.091,.449+.051*cos(t*7.72),0,-1)
       for(let i=0;i<41;i++){
          let k=rand(i*17.13),u=wrap(t*(.83+k*.24)+i/41.,1),h=(rand(i+991)-.5)*w
          const p=eyes(add(flame,mul(d,h+.049*sin(u*5.1+t*5.33))),u*.64*w)
          if(i%5===2)cloud(...p,.009+.015*k,1,.779,.396,.81*(1.-u),k,1,1.61)
          else cloud(...p,w*(.116+.053*k)*(1.-.39*u),1.,.354+.31*k,.038,.348*(1.-u)**.87,k*3.26+t*.871,0,1.83,k+.04*t)
       }
     }
   }
   for(let j=0;j<chimney.length;j++){
      const p=chimney[j],s=p.position||p
      if(!Array.isArray(s))continue
      for(let i=0;i<10;i++){
         let k=rand(51*j+i),u=wrap(t*.123+i*.1+j*.231,1),rising=sqrt(u)
         const x=s[0]-u*u*2.93+u*.69*sin(t*.516+j+i),y=s[1]+u*(1.62*k+.851),z=s[2]+u*6.6
         cloud(x,y,z,.14+.893*rising+.49*u,.852,.884,.946,(.149+late*.288)*(1.-u)**1.51,j+k*4.+t*.097,0,1.32,k+.012*t)
      }
   }
   const ashes=o.season[3]
   if(ashes>.25){ 
     if(distance(eye,[32.,66.,15.])<78.2){
       // Fine droplets leave the impact zone on gravity arcs. Suspended
       // mist expands more slowly as the breeze carries it west.
       for(let j=0;j<121;j++){
          const u=wrap(j*.1747+t*(.296+.037*rand(j)),1),v=rand(j+7),a=rand(j+82)*6.28
          const x=32.32+1.46*cos(a)-(v+1.4)*u,y=66.57+2.44*sin(a)+u*2.14*(v-.54)
          cloud(x,y,13.44+u*(1.56+v*2.53),.54+u*(1.17+.73*v),.784,.928,.993,(1.-u)**1.18*.332*ashes,v*5.+.37*t,0,.912+v*.62,v+t*.019)
       }
       for(let j=0;j<285;j++){
          const k=rand(81+j),a=rand(j*3.2+.8)*6.283,w=1.626+4.276*rand(j+955),span=2*w/9.81
          const age=wrap(t+.232*j,span),radius=.91+k*age*3.341
          cloud(32.461+radius*cos(a)-age*.831,66.674+(radius+1.163)*sin(a),13.305+w*age-4.905*age*age,
              .017+.049*k,.918,.989,1.,ashes*.704*sin(PI*age/span),-.274*cos(a),1,1.48)
       }
     }
   }
   for(const p of pools){
     const q=p.position||p
     for(let i=0;i<45;i++){
       const u=wrap(t*.1562+i/45,1),k=rand(627+i),phi=i*2.398
       cloud(q[0]+cos(phi)*sqrt(k)*1.48-u*.582,q[1]+sin(phi)*sqrt(k)*1.61+u*.1,q[2]+.06+u*u*2.23,.317+u*.597,.941,.904,.866,.174*sin(PI*sqrt(u))**1.74,k+t*.223,0,1.34,u+k)
     }
   }
   for(const p of coals){
     let d=hypot(p[0]-eye[0],p[1]-eye[1],p[2]-eye[2])
     if(d<.08)continue
     let w=clamp(.201+d*.009,.23,2.75)
     cloud(p[0]+(eye[0]-p[0])*.106/d,p[1]+(eye[1]-p[1])*.106/d,p[2]+(eye[2]-p[2])*.106/d,w,1.,.607,.209,.145+.543*late,0,-1)
   }
   const f=stage.beam,origin=stationBeacon
   cloud(...origin,3.98,1.,.777,.281,.396+.54*late,0,-1)
   for(let i=1;i<57;i++){
      const s=2.82+i*1.43
      cloud(origin[0]+f[0]*s,origin[1]+f[1]*s,origin[2]-s*.132,.661+.119*s,1.,.81,.479,(.068+.221*late)*(1.-s/89.)**1.8,0,-1)
   }
   if(o.season[2]>.43){
     for(let j=0;j<5;j++){
        const seed=Math.floor((t+j*1.177)/5.911)+13*j
        const u=wrap(t+j*1.177,5.911),val=rand(seed+164)
        let X=[-34,-14,16,33,1][j],Y=-32+val*8.,H=19.+val*14.
        if(u<.86){
           for(let i=0;i<24;i++){
             const age=u-.0093*i
             if(age<=.01)continue
             cloud(X,Y,6+(H-6)*age/.86,.16,1,.78,.41,1-i*.041,0,1,2)
           }
        }else if(u<3.54){
            let a=u-.86
            for(let i=0;i<112;i++){
               let phi=i*2.39996,c=2*i/112-1,m=sqrt(1.-c*c),ray=rand(seed*213+i)
               let l=(5.93+6.97*ray)*(1.-Math.exp(-1.91*a))
               let w=.181+.173*ray,alpha=(1.-smooth(.919,2.684,a))*(.89+.11*sin(18.*a+i))
               const p=[X+m*cos(phi)*l,Y+m*sin(phi)*l,H+c*l-1.59*a*a]
               const rgb=val<.36?[.476,.972,1.]:val<.735?[1.,.735,.294]:[1.,.521,.633]
               cloud(...p,w*4.1,...rgb,alpha*.682,0,-1)
               // A short trail directed towards the point from which this spark rose.
               const speed=(5.93+6.97*ray)*1.91*Math.exp(-1.91*a)
               const x=m*cos(phi)*speed,y=m*sin(phi)*speed,z=c*speed-3.18*a
               const d=((p[0]-eye[0])*front[0]+(p[1]-eye[1])*front[1]+(p[2]-eye[2])*front[2])
               const size=max(w,.00338*d)
               if(i%2===0&&d>0&&a>.099&&a<2.)cloud(p[0]-x*.079,p[1]-y*.079,p[2]-z*.079,size*.7,...rgb,alpha*.61,0,1)
               cloud(...p,size,...rgb,alpha,0,1)
            }
        }
     }
   }
   if(!reflect&&!o.indoors&&!(eye[0]>-27&&eye[0]<15&&eye[1]>43.9&&eye[1]<88&&eye[2]<39.2)){
     const density=.11+.83*wind+.13*night+o.season[0]*.14
     for(let i=0;i<1860*density;i++){
        const a=rand(i),h=rand(i+317.5),f=rand(i*.21+8),r=rand(i*.11+139)
        const x=eye[0]+wrap(32*a-t*(.52+.38*wind)+.219*sin(i+t*.802)-eye[0],32)-16
        const y=eye[1]+wrap(32*h+.239*t+.139*cos(i+t*.97)-eye[1],32)-16
        const z=eye[2]+wrap(26*f-t*(.678+.742*r)-eye[2],26)-13
        const d=hypot(x-eye[0],y-eye[1],z-eye[2])
        if(z<0.13||d<.463||d>15.)continue
        cloud(x,y,z,.009+.018*r,.921,.968,1.,(.32+.51*r)*(1.-smooth(10.,15.,d))*smooth(.43,1.8,d),0,1,1.18,r)
     }
   }
   if(!count)return 0
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
   gl.bufferData(gl.ARRAY_BUFFER,raw,gl.DYNAMIC_DRAW,0,12*count)
   gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   gl.depthMask(false);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count)
   gl.depthMask(true);gl.disable(gl.BLEND);return count*2
 }
 return make
}

// Illustrate the archive ledger and the star atlas.  Two 512 x 704 leaves per book.
function letterpress(){
  const c=document.createElement('canvas')
  c.width=1024;c.height=1408
  const p=c.getContext('2d',{alpha:false})
  const ink='#23354a',carmine='#923636',copper='#aa7840',slate='#55687a'
  p.fillStyle='#fff9ea';p.fillRect(0,0,c.width,c.height)
  function line(points,color=ink,w=2){
    p.beginPath()
    for(let [x,y]of points)p.lineTo(x,y)
    p.lineWidth=w;p.strokeStyle=color;p.stroke()
  }
  function circle(x,y,r,color=ink,w=2,fill=false){
     p.beginPath();p.arc(x,y,r,0,Math.PI*2)
     if(fill){p.fillStyle=color;p.fill()}
     else{p.strokeStyle=color;p.lineWidth=w;p.stroke()}
  }
  function print(s,x,y,sz,color=ink,style='600'){
     p.fillStyle=color;p.font=style+' '+sz+'px KaiTi, STKaiti, "Noto Serif CJK SC",SimSun,serif'
     p.textAlign='center';p.textBaseline='middle';p.fillText(s,x,y,396)
  }
  function star(x,y,r,col=ink){
    p.beginPath()
    for(let i=0;i<=8;i++){
      let t=i*Math.PI/4,h=i%2?r*.262:r
      p.lineTo(x+h*Math.cos(t),y+h*Math.sin(t))
    }
    p.closePath();p.fillStyle=col;p.fill()
  }
  function frame(i){
     const heading=['北岸藏谱间','旧曲增补','极星观测厅','北天图录'][i]
     p.save();p.translate(i%2*512,Math.floor(i/2)*704)
     p.strokeStyle=copper;p.lineWidth=3;p.strokeRect(28,30,456,644)
     p.strokeStyle=carmine;p.lineWidth=1.4;p.strokeRect(36,38,440,628)
     for(let x of [46,466])for(let y of [48,656])star(x,y,16,carmine)
     line([[56,103],[456,103]],copper)
     print(heading,256,75,26,carmine)
     print(['I   ·   17','I   ·   18','IV   ·   42','IV   ·   43'][i],256,633,24,copper)
  }
  function notes(i,text){
     frame(i)
     print(text.shift(),256,166,52)
     text.forEach((s,n)=>{
       print(s,256,258+n*62,32)
       line([[70,284+n*62],[442,284+n*62]],'#b49e80',1.6)
     })
     const sy=554
     for(let j=0;j<3;j++){
       const pts=[]
       for(let k=0;k<72;k++)pts.push([78+5*k,sy+j*12+Math.sin(k*.22+j)*4])
       line(pts,slate,2.3)
     }
     line([[88,545],[142,500],[160,517],[211,472],[281,539]],ink,3)
     line([[126,521],[147,515],[156,521],[164,515],[186,510],[214,500],[226,509],[244,506]],ink,2)
     line([[313,528],[341,547],[397,547],[428,528],[313,528]],carmine,6)
     line([[368,524],[368,450],[322,516],[363,516]],ink,5)
     line([[379,465],[412,512],[379,512],[379,465]],copper,4)
     star(267,475,15,carmine)
     p.restore()
  }
  notes(0,['晚　归','姐姐说，最后一声','要等港口的钟停了，','才能落下。'])
  notes(1,['另　记','我记得还有一声，','从船舱传到岸上，','像第二次道晚安。'])
  for(let j of [2,3]){
     frame(j);print(j===2?'冬 夜 航 向':'北 天 极',256,167,41)
     p.translate(256,389)
     for(let r of [49,89,132,166,175])circle(0,0,r,r===175?ink:copper,r===175?3:2)
     for(let i=0;i<72;i++){
        line([[0,i%9?-160:0],[0,-173]],i%9?copper:slate,i%9?2:2.8)
        p.rotate(Math.PI/36)
     }
     if(j===2){
        p.rotate(.39);star(0,0,135,ink);p.rotate(.785);star(0,0,93,carmine)
        circle(0,0,18,copper,4,true)
     }else{
        const pts=[[-90,81],[-65,132],[-18,116],[2,84],[-18,57],[-56,65],[-90,81]]
        line(pts,ink,3.1);line([[2,84],[22,63],[68,31],[77,-21]],ink,3)
        for(let [x,y]of pts.concat([[22,63],[68,31],[77,-21]]))circle(x,y,7.5,ink,1,true)
        for(let k=1;k<38;k++)star(Math.sin(k*307.91)*137,Math.cos(k*702.07)*67-47,k%4===0?9:5,slate)
        star(0,0,25,carmine)
     }
     p.restore()
  }
  return c
}

async function mountPort(canvas,manifest,blob,progress=()=>{}){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance',depth:true})
 if(!gl)throw Error('请使用启用了 WebGL 2 的浏览器')
 const F=gl.FRAMEBUFFER,T=gl.TEXTURE_2D
 const parallel=gl.getExtension('KHR_parallel_shader_compile')
 const cache=new Map()
 function shader(src,type){
    if(cache.has(src))return cache.get(src)
    const s=gl.createShader(type)
    gl.shaderSource(s,src);gl.compileShader(s);cache.set(src,s)
    return s
 }
 function link(v,f){
   const id=gl.createProgram()
   gl.attachShader(id,shader(v,gl.VERTEX_SHADER));gl.attachShader(id,shader(f,gl.FRAGMENT_SHADER))
   gl.linkProgram(id)
   return {id,loc:{}}
 }
 const sky=link(screenV,skies),model=link(geomV,mainF),depth=link(geomV,shadowF),post=link(screenV,postF), sprites=link(puffV,puffF),bloom=link(screenV,glowF)
 const programs=[sky,model,depth,post,sprites,bloom]
 // Let the driver compile lighting and shadow programs while the browser
 // unpacks the geometry. Reading a compile status early forces a GPU wait.
 async function shadersReady(){
   if(parallel){
      while(programs.some(p=>!gl.getProgramParameter(p.id,parallel.COMPLETION_STATUS_KHR))){
         if(gl.isContextLost())throw Error('图形设备暂时不可用，请刷新页面。')
         await new Promise(done=>setTimeout(done,16))
      }
   }
   for(const {id,loc}of programs){
      if(!gl.getProgramParameter(id,gl.LINK_STATUS)){
         const errors=gl.getAttachedShaders(id).map(s=>gl.getShaderInfoLog(s)).filter(Boolean)
         throw Error([...errors,gl.getProgramInfoLog(id)].filter(Boolean).join(' / ')||'图形程序载入失败')
      }
      const n=gl.getProgramParameter(id,gl.ACTIVE_UNIFORMS)
      for(let j=0;j<n;j++){
         const key=gl.getActiveUniform(id,j).name
         loc[key.replace('[0]','')]=gl.getUniformLocation(id,key)
      }
   }
   for(const s of cache.values())gl.deleteShader(s)
   cache.clear()
 }
 function tex(depth=false,compare=false){
   let id=gl.createTexture();gl.bindTexture(T,id)
   const method=depth&&!compare?gl.NEAREST:gl.LINEAR
   gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,method);gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,method)
   gl.texParameteri(T,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(T,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
   if(compare){
     gl.texParameteri(T,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
     gl.texParameteri(T,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL)
   }
   return id
 }
 function layer(d=false,depthRead=false,compact=false){
   const f=gl.createFramebuffer(),z=tex(true,d&&!depthRead),color=d?null:tex()
   function size(w,h){
     gl.bindFramebuffer(F,f);gl.bindTexture(T,z)
     gl.texImage2D(T,0,compact?gl.DEPTH_COMPONENT16:gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,compact?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,null)
     gl.framebufferTexture2D(F,gl.DEPTH_ATTACHMENT,T,z,0)
     if(d){gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
     else{
       gl.bindTexture(T,color);gl.texImage2D(T,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
       gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT0,T,color,0)
     }
     if(gl.checkFramebufferStatus(F)!==gl.FRAMEBUFFER_COMPLETE)throw Error('离屏画面分配失败')
     gl.bindFramebuffer(F,null);gl.bindTexture(T,null)
   }
   return{f,z,color,size}
 }

 // The resource layer in gpu_base.js owns this function's WebGL context.
 const small=matchMedia('(pointer:coarse)').matches||(navigator.deviceMemory||8)<4
 const dim=min(gl.getParameter(gl.MAX_TEXTURE_SIZE),small?1664:3584)
 progress(.23,'铺开海湾与雪山')
 const maps=meta.maps.map(async src=>{const im=new Image();im.src=meta.online?src:'data:image/png;base64,'+src;await im.decode();return im})
 const [bytes,tiles]=await Promise.all([decompressPack(blob),Promise.all(maps),shadersReady()])
 progress(.53,'给木屋点灯')
 const meshes=loadMesh(gl,manifest,bytes)
 const districts={E1:1,CABIN:1,E0:2,BOAT:2,E3:3,DOME:3,E2:4,SPAN:4,ENGINE:5,DINER:5,TENDER:5,WestPath:6,Boulevard:6}
 for(const m of meshes)m.district=m.reflector?7:districts[m.name]||0
 const spritesPass=makeWeather(gl,sprites)
 const byFamily=new Map()
 for(const m of meshes){
    if(!byFamily.has(m.family))byFamily.set(m.family,[])
    byFamily.get(m.family).push(m)
 }
 const sets=[...byFamily.values()].map(g=>g.sort((a,b)=>a.tier-b.tier))
 const studio=!!meta.specimens
 const shadow=layer(true,false,true),characters=layer(true),mirror=layer(),screen=layer(),nimbus=layer(),soft=layer()
 const bank=studio?[shadow]:[shadow,layer(true,false,true),layer(true,false,true),layer(true,false,true)]
 const matrix=({sx,sy,sun})=>[...sx,...sy,...mul(sun,-1)]
 const axes=sunPaths.map((_,i)=>matrix(dayAxis(skyState(1,i))))
 const cd=small?768:1536
 const zCopy=layer(true,true)
 for(let map of bank)map.size(dim,dim)
 characters.size(cd,cd)
 let W=0,H=0,RW=0,RH=0,BW=0,BH=0,keyPrev='',shadowHistory=[]
 function bind(unit,tex){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(T,tex)}
 tiles.forEach((im,i)=>{
   bind(5+i,gl.createTexture())
   gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)
   gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
   gl.texParameteri(T,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(T,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.generateMipmap(T)
 })
 bind(12,gl.createTexture())
 gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,letterpress())
 gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.texParameteri(T,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(T,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 gl.generateMipmap(T)
 gl.activeTexture(gl.TEXTURE0)
 const uniforms={inkBook:12,shade:0,shadeB:11,moveDepth:1,refl:2,beauty:3,zBuffer:4,detail:5,glaze:6,spruceMap:7,surfaceMap:8,lustre:9,zPeek:10}
 function draw(cam,t,o){
   const width=max(1,canvas.clientWidth),height=max(1,canvas.clientHeight)
   const scaling=o.scale||min(small?1.13:1.37,max(1.,window.devicePixelRatio||1,1.237),sqrt((small?1650000:3560000)/(width*height)))
   const w=o.w||Math.round(width*scaling),h=o.h||Math.round(height*scaling)
   if(w!==W||h!==H){
     gl.activeTexture(gl.TEXTURE0)
     canvas.width=W=w;canvas.height=H=h;RW=Math.ceil(w*(small?.58:.79));RH=Math.ceil(h*(small?.58:.79))
     BW=Math.ceil(w*.25);BH=Math.ceil(h*.25)
     screen.size(w,h);zCopy.size(w,h);mirror.size(RW,RH);nimbus.size(BW,BH);soft.size(BW,BH)
   }
   const b=basis(cam),ar=W/H,day=dayAxis(o),stage=arrange(b,t,o)
   const {sun,sx,sy,focus,lightSize,rangeZ}=day
   const [one,two]=[0,1,2,3].sort((a,b)=>o.light[b]-o.light[a])
   const left=studio?0:one,right=studio?0:two
   const blend=studio?0:o.light[two]/max(.001,o.light[one]+o.light[two])
   const plan=planFrame(sets,b,ar,stage,o,t)
   const {direct,shadows,reflections,B,ocean}=plan
   stage.breath=[]
   const focusKey=[...sun.map(x=>Math.round(x*38)),...focus,lightSize,o.single?o.active:'',o.ruler?1:0,o.section||0,o.detail||0].join('/')
   const stats={quality:plan.quality,plan:plan.base,draws:0,tris:0,visible:0,reflected:0,shadow:0,particles:0,post:0,initial:0,activeLights:stage.lamp.count,lods:[],state:stage.r.state.s,mirror:ocean}
   const charge=(name,count,qty=1)=>{
      if(name==='initial'){stats.initial+=count;return}
      stats.draws+=qty;stats.tris+=count;stats[name]+=count
   }
   function use(prog,c,mode=0,local=false){
      const {id,loc:u}=prog
      gl.useProgram(id)
      for(const [name,val]of Object.entries({eye:c.eye,front:c.front,right:c.right,up:c.up,sun,sx,sy,focus:local?plan.focus:focus,localCenter:plan.focus,beacon:o.single?[0,0,-800]:stationBeacon,boat:stage.r.BOAT.p})){
         if(u[name])gl.uniform3fv(u[name],val)
      }
      for(const [name,val]of Object.entries({time:t,dressing:plan.vanity?1.:0.,planeZ:plan.planeZ||0,reflectedNow: +ocean,aspect:ar,lens:c.lens,lightSize:local?18:lightSize,rangeZ,exposure:o.exposure??1.07,focal:o.focal||0,mobile:+(!!shadows.length),indoor:o.indoors?1:0,showcase:o.single?1:0,filmic:+(o.filmic!==false)})){
         if(u[name])gl.uniform1f(u[name],val)
      }
      for(const [name,val]of Object.entries({...uniforms,pass:mode,palette:o.palette||0})){
         if(u[name])gl.uniform1i(u[name],val)
      }
      if(u.axisA)gl.uniformMatrix3fv(u.axisA,false,studio?matrix(day):axes[one])
      if(u.axisB)gl.uniformMatrix3fv(u.axisB,false,studio?matrix(day):axes[two])
      if(u.lightFade)gl.uniform1f(u.lightFade,blend)
      if(u.viewport)gl.uniform2f(u.viewport,mode===2?RW:W,mode===2?RH:H)
      if(u.light)gl.uniform4fv(u.light,o.light)
      if(u.season)gl.uniform4fv(u.season,o.season)
      if(u.beam)gl.uniform2fv(u.beam,stage.beam)
      if(u.point)gl.uniform4fv(u.point,stage.lamp.points)
      if(u.pointHue)gl.uniform4fv(u.pointHue,stage.lamp.tints)
   }
   function quad(prog,c,key='post',mode=0,run){
      use(prog,c,mode);gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST)
      if(run)run(prog.loc)
      gl.drawArrays(gl.TRIANGLES,0,3);charge(key,1)
   }
   function drawList(items,c,mode,key,f,w,h,local=false){
      const lightPass=mode===1,prog=lightPass?depth:model
      gl.bindFramebuffer(F,f);gl.viewport(0,0,w,h)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      if(!lightPass)quad(sky,c,key,mode)
      gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
      let alpha=false
      use(prog,c,mode,local)
      const u=prog.loc
      items.sort((a,b)=>Number(!!a.m.alpha)-Number(!!b.m.alpha)||(a.m.name==='Bay'?1:b.m.name==='Bay'?-1:0)||(a.m.alpha?b.dist-a.dist:a.dist-b.dist))
      for(const {m,xf,tris,dist,mask,phase,ring,secondary}of items){
         if(!xf.length)continue
         if(!alpha&&m.alpha){
           alpha=true;gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
         }
         const n=tris??m.tri
         if(n<1)continue
         gl.bindVertexArray(m.vao)
         const cut=n!==m.tri&&(mask||m.blocks)
         if(cut)bindBlocks(gl,cut,n)
         if(key==='visible')stats.lods.push([m.name,m.anim||'',m.tier,n*xf.length])
         if(u.upperLimit)gl.uniform1f(u.upperLimit,o.levels?.[m.name]||0.)
         if(u.part)gl.uniform1f(u.part,m.name==='ENGINE'&&o.whistle?o.whistle:0.)
         if(u.distantLobby){
            const f=plan.farLobby
            gl.uniform1f(u.distantLobby,!f||f>=1.||mode!==0?0.:m.hall==='distant'?-f:m.hall==='interior'||m.hall==='stage'?f:0.)
         }
         if(u.phaseMask)gl.uniform1i(u.phaseMask,phase||0)
         if(ring&&u.band)gl.uniform4fv(u.band,ring)
         if(u.district)gl.uniform1i(u.district,m.district)
         if(u.subject)gl.uniform1i(u.subject,m.person!=null?1:m.local?2:0)
         if(u.isGlass)gl.uniform1i(u.isGlass,+!!m.alpha)
         const perItem=m.person!=null&&!(m.anim==='audience'&&(m.tier>0||lightPass))?1:64
         for(let row=0;row<xf.length;row+=perItem){
            const block=xf.slice(row,row+perItem),first=block[0]
            gl.uniform4fv(u.pose,block.flatMap(q=>[...q.p,q.yaw||0]))
            gl.uniform1fv(u.size,block.map(q=>q.scale||1))
            gl.uniform3f(u.pitchRoll,first.pitch||0,first.roll||0,0)
            let rig=samplePort(m,t,first)
            if(!secondary&&key==='visible'&&rig?.mouth&&dist<14.&&m.anim!=='passenger'){
               const p=rigidPoint(first,mul(rig.mouth,first.scale||1))
               stage.breath.push([p,m.person,first.yaw,dist])
            }
            if(key==='visible'&&rig?.cup)stage.cup=rigidPoint(first,rig.cup)
            gl.uniform1i(u.skin,rig?1:0)
            if(rig){
               if(u.rot)gl.uniform4fv(u.rot,rig.rotation)
               if(u.shift)gl.uniform4fv(u.shift,rig.offset)
            }
            gl.drawElementsInstanced(gl.TRIANGLES,n*3,gl.UNSIGNED_INT,0,block.length)
            charge(key,n*block.length)
         }
         if(cut)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,cut.ibo)
      }
      if(alpha){gl.depthMask(true);gl.disable(gl.BLEND)}
   }
   if(o.bake||studio&&focusKey!==keyPrev){
      const frozen=[]
      for(const g of sets){
         const mid=g.find(x=>x.tier===1)||g[0]
         const m=!o.single&&(mid.hall==='interior'||mid.hall==='rooms'||mid.hall==='seats'||mid.name==='E4'||mid.name==='E2')?g.at(-1):mid
         if(m.reflector||m.hall==='distant'||m.alpha||m.name==='Bay'||m.name==='Fjell'||(!o.single&&(m.person!=null||m.local||m.anim)))continue
         if(o.single&&!selectedSpecimen(m,o))continue
         frozen.push({m,xf:stage.matrices(m),dist:0})
      }
      bind(0,null);bind(11,null);drawList(frozen,b,1,'initial',bank[left].f,dim,dim)
      keyPrev=focusKey;shadowHistory.push(stats.initial)
      if(o.bake)return stats
   }
   if(shadows.length){bind(1,null);drawList(shadows,b,1,'shadow',characters.f,cd,cd,true)}
   bind(0,bank[left].z);bind(11,bank[right].z);bind(1,characters.z);bind(2,null)
   if(ocean){
     drawList(reflections,B,2,'reflected',mirror.f,RW,RH)
     use(sprites,B,2) 
     let sprays=plan.vanity?0:spritesPass(B,t,o,stage,true,1100)
     if(sprays)charge('reflected',sprays)
   }
   bind(2,mirror.color);bind(3,null);bind(4,null)
   drawList(direct,b,0,'visible',screen.f,W,H)
   // A separate depth texture lets steam fade into the shore, cups and hot spring.
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,screen.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,zCopy.f)
   gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.DEPTH_BUFFER_BIT,gl.NEAREST)
   gl.bindFramebuffer(F,screen.f);bind(10,zCopy.z)
   use(sprites,b,0)
   const count=spritesPass(b,t,o,stage,false,min(4100,max(0,Math.floor((219962-stats.tris)/2))))
   if(count)charge('particles',count)
   bind(3,screen.color);bind(9,null)
   gl.bindFramebuffer(F,nimbus.f);gl.viewport(0,0,BW,BH)
   quad(bloom,b,'post',0,u=>{gl.uniform2f(u.stepSize,1.43/BW,0);gl.uniform1f(u.prefilter,1.)})
   bind(3,nimbus.color);gl.bindFramebuffer(F,soft.f)
   quad(bloom,b,'post',0,u=>{gl.uniform2f(u.stepSize,0,1.41/BH);gl.uniform1f(u.prefilter,0.)})
   bind(9,soft.color);bind(3,screen.color);bind(4,screen.z)
   gl.bindFramebuffer(F,null);gl.viewport(0,0,W,H);quad(post,b)
   if(o.debug)stats.error=gl.getError()
   return stats
 }
 // Bake each solar angle exactly once at load. Light changes crossfade the two
 // relevant maps. The animated shadows use a separate, small traveller-centred map.
 if(!studio)for(let i=0;i<4;i++){
   progress(.72+i*.04,'为雪坡调光')
   draw(toCam([0,-172,36],[0,2,25]),0,{...skyState(1,i),bake:true,w:8,h:8,crowd:false})
 }
 progress(.89,studio?'校准转台':'接通四个车站')
 return {draw,gl,sets,shadowHistory}
}

// The crystal palace. Time and phase in seconds, rest-space rigid parts.
// All samples use the same 24 XYZW quaternion and XYZ0 translation slots.
const Musicians=(()=>{
 'use strict'
 const {PI,cos,sin,sqrt,min,max,hypot,atan2,abs,floor}=Math
 const O=[0,0,0],I=[0,0,0,1],X=[1,0,0],Y=[0,1,0],Z=[0,0,1],TAU=PI*2
 const places=[
   {p:[-1.835,32.735,1.20],yaw:PI},
   {p:[-5.18,34.32,1.02],yaw:PI/2},
   {p:[2.05,34.06,1.02],yaw:-.31},
   {p:[3.93,34.70,1.02],yaw:-.39},
   {p:[-2.10,35.84,1.02],yaw:.25},
   {p:[5.60,35.88,1.02],yaw:-.54}]
 const rotation=new Float32Array(96),offset=new Float32Array(96)
 const out={rotation,offset,eye:O,mouth:O,baton:null,contact:null,clap:0,extension:0}
 const add=(a,b,d=1)=>[a[0]+d*b[0],a[1]+d*b[1],a[2]+d*b[2]]
 const sub=(a,b)=>add(a,b,-1)
 const mix=(a,b,d)=>add(a,sub(b,a),d)
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const mag=a=>sqrt(dot(a,a))
 const unit=a=>add(O,a,1/(mag(a)||1))
 const clamp=(x,a=0,b=1)=>min(b,max(a,x))
 const ease=x=>(x=clamp(x),x*x*(3-2*x))
 const smooth=(a,b,x)=>ease((x-a)/(b-a))
 const mod=(t,n)=>t-n*floor(t/n)
 const axis=(n,a)=>[...add(O,n,sin(a*.5)),cos(a*.5)]
 const mul=(a,b)=>[...add(add(cross(a,b),a,b[3]),b,a[3]),a[3]*b[3]-dot(a,b)]
 const euler=(x,y,z)=>mul(axis(Z,z),mul(axis(Y,y),axis(X,x)))
 const rotate=(q,v)=>add(v,cross(q,add(cross(q,v),v,q[3])),2)
 function between(a,b){
    const u=unit(a),v=unit(b),n=cross(u,v),w=1+dot(u,v)
    if(w<1e-7)return axis(unit(cross(u,abs(u[2])<.92?Z:Y)),PI)
    const inv=1/hypot(...n,w)
    return [n[0]*inv,n[1]*inv,n[2]*inv,w*inv]
 }
 const at=(p,d=p,q=I)=>({q,t:sub(d,rotate(q,p))})
 const point=(r,v)=>add(rotate(r.q,v),r.t)
 const child=(r,p,q=I,d=O)=>at(p,point(r,add(p,d)),mul(r.q,q))
 function give(j,r){
    rotation.set(r.q,j*4);offset.set(r.t,j*4)
    return r
 }
 function arm(r,i,body,hand,pole){
    const p=r.p,j=3+3*i
    const a=point(body,p[j]),d=point(hand,p[j+2])
    const u=sub(p[j+1],p[j]),v=sub(p[j+2],p[j+1])
    const h=sub(d,a),l=mag(h),e=unit(h)
    out.extension=max(out.extension,l-mag(u)-mag(v))
    const along=(dot(u,u)-dot(v,v)+l*l)/(2*max(1.e-6,l))
    const bend=unit(add(pole,e,-dot(pole,e)))
    const b=add(add(a,e,along),bend,sqrt(max(0,dot(u,u)-along*along)))
    give(j,at(p[j],a,between(u,sub(b,a))))
    give(j+1,at(p[j+1],b,between(v,sub(d,b))))
    give(j+2,hand)
 }
 function digits(r,i,hand,direction,lift){
    const base=11+5*i,p=r.p
    for(let k=0;k<5;k++){
        const origin=p[base+k],v=sub(r.tips[i][k],origin)
        const angle=between(v,add(v,direction,lift(k)))
        give(base+k,child(hand,origin,angle))
    }
 }
 function look(o,r){
    if(!o.look||!o.greet)return [0,0]
    const v=sub(o.look,r.eye),l=hypot(v[0],v[1]),s=r.audience?1:-1
    const a=atan2(-v[0]*s,v[1]*s),w=clamp(o.greet)*smooth(2.68,1.11,abs(a))
    return [clamp(a,-.77,.77)*w,clamp(atan2(v[2],l),-.23,.26)*w]
 }
 function audience(r,t,o){
    const k=r.slot,p=r.p
    const start=mod(t,24),u=TAU*(t+(o.phase??0))/24
    const delay=.518*(.5+.5*cos((o.phase??0)*2.89+k))
    const applause=clamp(o.clap??(smooth(19.71+delay,20.45+delay,start)*smooth(23.91,23.17+delay*.56,start)))
    const sweep=.5+.5*cos((58+k*2)*u+k*.98+.317*sin(5*u))
    const open=ease(sweep)
    const lift=applause*(.032+.017*open)
    const swivel=sin(4*u+.524*k),inhale=sin(6*u+1.42*k)
    const body=give(1,at(p[1],add(p[1],[.003*swivel,.006*inhale,.0015*inhale]),
        euler(-.014*inhale-.069*applause,.013*sin(3*u),.021*swivel)))
    const [watch,up]=look(o,r)
    give(2,child(body,p[2],euler(.066+.029*sin(7*u+.18*k)+up+.016*applause*cos(31*u),
                     .047*sin(3*u+1.09*k),.094*swivel+.174*sin(2*u)**7+watch)))
    for(let i=0;i<2;i++){
        const j=5+i*3,s=i?-1:1
        const rest=point(body,p[j])
        const hand=mix(rest,[s*(.03387+.067*open),.248+s*.001+.011*open,
                       p[2][2]-.225+lift+s*.0008+.013*cos(4*u+k)],applause)
        const q=euler(-.16+.53*applause,s*.86*(1-applause),s*(.14*(1-applause)+.143*applause*(1-open)))
        const weight=(.762+.026*cos(k*1.9))*(1-applause)+applause*(.576+.567*(1-open))
        arm(r,i,body,at(p[j],hand,q),[s*weight,-.84+((k%2&&i)?.17:0.)*(1.-applause),-1.])
    }
    out.clap=applause*(1-open)
 }
 function stage(r,t,o){
    const k=r.slot,p=r.p,play=clamp(o.play??1)
    const u=TAU*(t+(o.phase??0))/24,beat=36*u,slow=sin(3*u+.817*k)
    const inhale=sin(6*u+k*.817),sway=sin(4*u+.469*k)
    const [watch,up]=look(o,r)
    const body=give(1,at(p[1],add(p[1],[.009*sway,.005*inhale,.003*inhale-.004*play*cos(beat)]),
          euler(.014*inhale+.014*play*slow,.024*sway*play,.035*slow+.013*play*sway)))
    const bowing=k==2||k==3
    const gaze=bowing?.121:k>=4?.349:.784
    const head=give(2,child(body,p[2],euler(-up*gaze-.024*inhale+.024*play*cos(beat)*gaze,
              .029*slow*gaze,gaze*(watch+.128*sin(3*u+.637*k)))))
    const cycle=24/(k%2?6:7),blink=mod(t+(o.phase??0)+.97+k*.649,cycle)-cycle*.5
    const lid=ease(1-abs(blink)/(blink<0?.093:.143))
    if(r.blink)give(21,child(head,p[21],I,add(O,r.blink,lid)))
    if(k==0){
        const cue=sin(beat+.671*sin(6*u)),arc=sin(18*u+.244*sin(9*u))
        const accent=cos(6*u),lead=cos(beat-.43)
        const path=[-.094*arc-.037*accent,-.038+.037*lead,.106*cue-.032*lead+.062*accent+.036]
        const hand=child(body,p[5],euler(-play*(.346*cue+.103*accent),-.227*arc*play,.326*arc*play),
                         mix([.019,.053,-.145],path,play))
        arm(r,0,body,hand,r.pole[0])
        give(9,hand);out.baton=point(hand,r.batonTip)
        const release=sin(9*u-.54),expand=cos(4*u)
        const other=child(body,p[8],euler(-.244*release*play,.154*lead*play,.33*expand*play),
              mix([-.028,.059,-.174],[.126*expand,-.062-.059*release,.146*release+.042*lead],play))
        arm(r,1,body,other,r.pole[1])
        digits(r,1,other,Z,j=>play*.016*sin(7*u+.72*j))
    }else if(k==1){
        for(let i=0;i<2;i++){
           const j=5+i*3,s=i?-1:1
           const drift=sin((i?4:5)*u+s*.631),move=smooth(-.15,.15,drift)
           const raise=Math.pow(sin(move*PI),2)
           const shift=s*(move-.5)*.094*play
           const hand=at(p[j],add(p[j],[shift,0,.018*(1-play)+.022*raise*play]))
           arm(r,i,body,hand,r.pole[i])
           const base=11+i*5
           for(let f=0;f<5;f++){
              // Lift individual fingertips from the key-front contact plane.
              const lift=smooth(-.69,.58,cos(u*(45+i*3+f*2)+f*1.827+.56*s))
              give(base+f,child(hand,p[base+f],axis(X,-.216*play*lift)))
           }
        }
    }else if(bowing){
        const drift=sin((k==2?19:16)*u+.68*sin((k==2?6:5)*u)+.473*k)
        const stroke=play*(.136*drift+.019*sin(7*u))
        const vibrato=play*(.018*sin(7*u+k)+.0028*sin(105*u))
        const box=give(9,body)
        const bow=give(10,child(box,p[10],I,add(O,r.bowAxis,stroke)))
        arm(r,0,body,bow,r.pole[0])
        const press=child(box,p[8],I,add(O,r.fingerAxis,vibrato))
        arm(r,1,body,press,r.pole[1])
        digits(r,1,press,r.bowNormal,f=>f===0?0:play*.016*smooth(-.5,.72,sin((43+2*f)*u+k+f*1.73)))
        out.contact=point(box,r.bowPoint)
    }else{
        const pipe=give(9,head)
        for(let i=0;i<2;i++){
           arm(r,i,body,pipe,r.pole[i])
           digits(r,i,pipe,r.pipeUp,f=>!f?0:.012*play*smooth(-.41,.67,cos((36+f*2+i*3)*u+f*1.573)))
        }
        out.contact=point(pipe,r.lip)
    }
 }
 function sample(m,t,o={}){
    const r=m.rig
    rotation.fill(0);offset.fill(0)
    for(let j=3;j<96;j+=4)rotation[j]=1
    out.baton=out.contact=null;out.extension=0;out.clap=0
    if(r.audience)audience(r,t,o)
    else stage(r,t,o)
    const head={q:rotation.subarray(8,12),t:offset.subarray(8,11)}
    out.eye=point(head,r.eye);out.mouth=point(head,r.mouth)
    return out
 }
 return {sample,places,period:24}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=Musicians

// A one-shot exchange at the port. The same 24 rigid transforms drive the
// four gloves, the two workers, the fruit box and the scale in Blender and WebGL.
const DockLife=(()=>{
 'use strict'
 const {sin,cos,hypot,sqrt,min,max,PI,atan2,exp,abs}=Math
 const O=[0,0,0],X=[1,0,0],Y=[0,1,0],Z=[0,0,1],I=[0,0,0,1]
 const rotation=new Float32Array(96),offset=new Float32Array(96)
 const out={rotation,offset,mouth:O,eye:O,eyes:[O,O],grip:[0,0,0,0],load:0,crate:O}
 const sat=(x,a=0,b=1)=>min(b,max(a,x))
 const smooth=(a,b,x)=>(x=sat((x-a)/(b-a)),x*x*(3-2*x))
 const gate=(x,a,b,c,d)=>smooth(a,b,x)*smooth(d,c,x)
 const add=(a,b,r=1)=>[a[0]+b[0]*r,a[1]+b[1]*r,a[2]+b[2]*r]
 const sub=(a,b)=>add(a,b,-1)
 const mix=(a,b,t)=>add(a,sub(b,a),t)
 const length=v=>hypot(...v)
 const unit=a=>add(O,a,1/(length(a)||1))
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const rotate=(q,v)=>add(v,cross(q,add(cross(q,v),v,q[3])),2)
 const mul=(a,b)=>[...add(add(cross(a,b),a,b[3]),b,a[3]),a[3]*b[3]-dot(a,b)]
 const spin=(v,t)=>[...add(O,v,sin(.5*t)),cos(.5*t)]
 const euler=(x,y,z)=>mul(spin(Z,z),mul(spin(Y,y),spin(X,x)))
 const around=(p,b=p,q=I)=>({q,d:sub(b,rotate(q,p))})
 const point=(m,p)=>add(rotate(m.q,p),m.d)
 function between(a,b){
    const u=unit(a),v=unit(b),c=cross(u,v),s=1+dot(u,v),f=1/(hypot(...c,s)||1)
    return [c[0]*f,c[1]*f,c[2]*f,s*f]
 }
 function blend(a,b,x){
    const k=dot(a,b)+a[3]*b[3]<0?-1:1
    const q=[a[0]+x*(k*b[0]-a[0]),a[1]+x*(k*b[1]-a[1]),a[2]+x*(k*b[2]-a[2]),a[3]+x*(k*b[3]-a[3])]
    const f=1/(hypot(...q)||1)
    return q.map(c=>c*f)
 }
 function put(i,m){
    rotation.set(m.q,4*i);offset.set(m.d,4*i)
    return m
 }
 function hinge(j,p,k,w,a,h,pole){
    const upper=sub(k,p),lower=sub(w,k),diff=sub(h,a)
    const l=max(length(diff),1e-6),f=unit(diff)
    const along=(dot(upper,upper)-dot(lower,lower)+l*l)/(2*l)
    const side=unit(add(pole,f,-dot(pole,f)))
    const r=sqrt(max(0,dot(upper,upper)-along*along))
    const b=add(add(a,f,along),side,r)
    put(j,around(p,a,between(upper,sub(b,a))))
    put(j+1,around(k,b,between(lower,sub(h,b))))
 }
 function freight(r,u){
    const up=smooth(3.66,5.54,u),reach=smooth(4.58,6.17,u)
    const take=smooth(6.71,8.49,u),turn=smooth(8.79,10.63,u),lower=smooth(9.96,11.87,u)
    const arm=gate(u,3.66,4.49,5.16,6.16),bias=gate(u,8.66,9.35,10.06,11.46)
    // A heavy, underdamped movement as four hands first share the load.
    const joint=max(0,u-6.65),settle=sin(joint*5.32)*exp(-joint*2.52)
    const touch=max(0,u-11.87)
    const load=1.-exp(-touch*6.8)*(cos(touch*16.8)+.40476*sin(touch*16.8))
    const pointer=1.-exp(-touch*3.71)*(cos(touch*11.1)+.33423*sin(touch*11.1))
    const x=r.loading[0]+.069*up+.237*reach+.041*take+(r.scale[0]-.032)*turn
    const y=r.loading[1]+.092*up-.012*reach+.013*take-.093*turn-.007*settle
    const z=r.loading[2]+(1.041-r.loading[2])*up-.024*reach-.061*settle-.017*take-
            .041*bias+(r.scale[2]-1.)*lower-.013*load
    const orientation=euler(.019*arm-.024*bias,.053*arm-.042*settle-.038*bias,
                            -.046*arm+.053*bias+.017*settle)
    const box=put(1,around(O,[x,y,z],orientation))
    put(22,around(O,[0,0,-.013*load]))
    put(23,around(r.dial,r.dial,spin(Y,-2.118+3.245*pointer)))
    out.crate=box.d;out.load=load
    return box
 }
 function worker(r,i,t,u,box,look,greet){
    const h=r.crew[i],s=h.s,k=h.k,j=i?12:2,p=r.p,yaw=h.yaw
    const breath=sin(t*1.466+i*1.793),slow=sin(t*.773+i*2.8)
    const dip=i?gate(u,9.22,11.8,12.73,14.16):gate(u,1.29,3.32,3.79,5.73)
    const offer=i?gate(u,4.27,6.38,9.48,11.31):gate(u,3.59,5.83,8.85,10.62)
    const greetTurn=smooth(i?13.84:14.08,i?15.42:15.8,u)
    const share=gate(u,6.54,6.94,7.26,7.77)
    const crouch=gate(u,3.28,3.76,4.37,5.42)
    const wipe=i?0:gate(u,12.4,13.79,14.96,15.98)
    const wave=i?gate(u,14.61,15.65,17.11,18.26):0
    const pivot=i?.46*gate(u,9.28,9.98,10.42,11.39):gate(u,3.84,4.59,4.96,5.79)
    const stance=yaw-s*(.362*dip+.478*greetTurn)+s*.051*offer+.014*slow
    const lean=.051+.615*dip+.39*offer+.032*share+.053*wipe+.008*breath-.206*pivot
    const pitch=spin(Z,stance)
    const loadshift=offer*.044-dip*.081+.019*share-.045*pivot
    const root=add(add(p[j],rotate(pitch,[.004*slow,-loadshift,0]),k),
          [0,0,-.017-.192*dip-.061*offer-.017*share-.026*crouch*(1-i)+.003*breath],k)
    if(i){
        root[0]+=.083*gate(u,9.14,10.12,10.66,11.33)
        root[1]-=.033*gate(u,9.17,10.41,12.24,13.28)
    }
    const body=put(j,around(p[j],root,mul(euler(lean,s*(-.043*dip+.035*offer)+.006*slow,stance),spin(Z,-yaw))))
    hinge(j+8,p[j+8],p[j+9],h.ankle,root,h.ankle,[sin(yaw),-cos(yaw),0])
    const neck=point(body,p[j+1])
    let faceYaw=s*(1.218-.518*dip-.091*offer+.208*gate(u,.41,1.02,1.29,1.9))
    let faceDown=.258+.437*dip+.173*offer+.026*breath
    const nod=i?gate(u,.53,.88,1.04,1.38):gate(u,.02,.34,.38,.73)
    faceDown+=.139*nod
    const meet=gate(u,6.81+.32*i,7.24+.32*i,7.68+.26*i,8.43+.31*i)
    faceYaw+=s*.308*meet
    faceDown-=.413*meet
    if(i===0){
        const glance=gate(u,10.31,11.51,12.26,13.41)
        faceDown+=.251*glance-.311*wipe
        faceYaw-=.59*wipe
    }else{
        faceDown+=.229*gate(u,12.1,12.63,13.61,14.39)
    }
    const viewer=look||[0,-2.8,1.68],v=sub(viewer,neck),d=hypot(v[0],v[1])
    const angle=atan2(v[0],-v[1]),attenuation=smooth(6.4,2.7,d)*smooth(2.24,1.49,abs(angle))
    const follow=attenuation*sat(.59+.41*greet)
    const facing=s*.125+sat(angle,-.68,.68)*follow
    const turn=smooth(i?13.68:14.92,i?15.04:16.11,u)
    faceYaw+=turn*(sat(facing,s*.626-.96,s*.626+.96)-faceYaw)
    faceDown+=turn*((-.027+.017*breath+sat(-atan2(v[2]-.091,d),-.33,.37)*follow)-faceDown)
    faceDown+=.158*gate(u,15.88+.27*i,16.37+.21*i,16.53+.21*i,17.01+.21*i)
    const lookRotation=euler(faceDown,.025*slow-.087*wipe,faceYaw+.019*slow)
    const head=put(j+1,around(p[j+1],neck,mul(lookRotation,spin(Z,-yaw))))
    out.eyes[i]=point(head,h.eye)
    if(!i){out.eye=out.eyes[0];out.mouth=point(head,h.mouth)}
    for(let side=0;side<2;side++){
        const b=j+2+side*3,anatomy=2*side-1,front=anatomy*s
        const at=point(body,p[b])
        const contact=i?gate(u,5.91+.16*side,6.42+.16*side,12.38+.09*side,13.03+.09*side):
                        gate(u,2.36+.17*side,3.04+.17*side,8.38+.166*side,9.12+.166*side)
        const extend=i?gate(u,4.53+.16*side,6.01+.16*side,13.02+.09*side,14.02+.09*side):
                       gate(u,1.32+.17*side,2.55+.17*side,9.03+.166*side,10.41+.166*side)
        out.grip[2*i+side]=contact
        let wrist=add(at,rotate(pitch,[anatomy*(.079+.007*slow),-.165-.016*breath,-.505]),k)
        let q=mul(spin(Z,stance-s*PI*.5),spin(Y,s*1.253))
        const normal=point(box,p[b+2])
        const wait=add(normal,front<0?[-s*.079,front*.077,.091]:[s*.04,.053,.096])
        if(i)wait[0]=max(wait[0],front<0?.237:.151)
        else wait[0]=min(wait[0],front<0?-.231:-.151)
        const approach=mix(wait,normal,contact)
        approach[1]+=front*(!i&&!side?.158:.097)*contact*(1-contact)
        approach[2]=normal[2]+(wait[2]-normal[2])*(1-contact)**2
        wrist=mix(wrist,approach,extend)
        if(front<0)wrist=add(wrist,[-s*.119,-.044,.116],sin(PI*extend))
        q=blend(q,mul(box.q,spin(Y,s*.148*(1-contact)**2)),extend)
        if(!i&&!side&&wipe>0){
            const sweep=smooth(13.73,14.98,u)
            const location=add(neck,rotate(lookRotation,[-.176+.135*sweep,-.197-.015*sin(PI*sweep),
                        .134+.029*sin(PI*sweep)]))
            wrist=add(mix(wrist,location,wipe),rotate(lookRotation,[-.02,-.282,.013]),sin(PI*wipe))
            q=blend(q,mul(lookRotation,spin(Y,-.167+.233*sweep)),wipe)
        }
        if(i&&side&&wave>0){
            const hello=sin(7.26*(u-15.38))
            const location=add(at,[.131+.035*hello,-.195,.091+.021*cos(7.26*(u-15.38))])
            wrist=mix(wrist,location,wave)
            q=blend(q,euler(0,1.47-.38*hello,PI-.042),wave)
        }
        const neutral=rotate(pitch,[anatomy*(.78+.51*wave),.53-.46*extend-.72*wipe,-1.+.36*wipe])
        const pole=front<0?mix(neutral,[-s*.41,-1.,.027],extend):neutral
        const v=sub(wrist,at),L=length(sub(p[b+1],p[b]))+length(sub(h.wrist[side],p[b+1]))
        if(length(v)>L-.002)wrist=add(at,unit(v),L-.002)
        put(b+2,around(p[b+2],wrist,q))
        hinge(b,p[b],p[b+1],h.wrist[side],at,wrist,pole)
    }
 }
 function sample(m,t,o={}){
    rotation.fill(0);offset.fill(0);rotation[3]=1
    const r=m.rig,u=sat(Number.isFinite(o.elapsed)?o.elapsed:0,0,r.duration)
    const box=freight(r,u)
    for(let i=0;i<2;i++)worker(r,i,t,u,box,o.look,sat(o.greet||0))
    return out
 }
 return {sample,duration:18.6,anchor:[8.495,-87.561,1.5],yaw:2.65}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=DockLife

// The two actors and the returns below are local to r.ENGINE. Each actor has
// its own small reusable float buffers so both can be sampled before drawing.
const CabCrew=(()=>{
 'use strict'
 const {sin,cos,sqrt,hypot,atan2,min,max,abs}=Math
 const I=[0,0,0,1],O=[0,0,0],X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
 const cache=[0,1].map(()=>({rotation:new Float32Array(96),offset:new Float32Array(96)}))
 const clamp=(a,l=0,h=1)=>min(h,max(l,a))
 const ease=(a,b,t)=>(t=clamp((t-a)/(b-a)),t*t*(3-2*t))
 const add=(a,b,t=1)=>[a[0]+t*b[0],a[1]+t*b[1],a[2]+t*b[2]]
 const sub=(a,b)=>add(a,b,-1)
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const unit=v=>add(O,v,1/(sqrt(dot(v,v))||1))
 const spin=(n,t)=>{const s=sin(.5*t);return [s*n[0],s*n[1],s*n[2],cos(.5*t)]}
 const rotate=(q,p)=>add(p,cross(q,add(cross(q,p),p,q[3])),2)
 const qm=(a,b)=>[...add(add(cross(a,b),a,b[3]),b,a[3]),a[3]*b[3]-dot(a,b)]
 const angles=(x,y,z)=>qm(spin(Z,z),qm(spin(Y,y),spin(X,x)))
 const at=(a,b=a,q=I)=>({q,d:sub(b,rotate(q,a))})
 const point=(r,p)=>add(rotate(r.q,p),r.d)
 function aim(a,b){
    const u=unit(a),v=unit(b),n=cross(u,v),s=1+dot(u,v),k=1/(hypot(...n,s)||1)
    return [n[0]*k,n[1]*k,n[2]*k,s*k]
 }
 function sample(m,t,o={}){
    const r=m.rig,i=r.seat,s=r.side,p=r.p
    const out=cache[i],{rotation,offset}=out
    rotation.fill(0);offset.fill(0)
    for(let j=3;j<96;j+=4)rotation[j]=1
    const put=(j,b)=>{rotation.set(b.q,4*j);offset.set(b.d,4*j);return b}
    const u=Number.isFinite(o.elapsed)?max(0,o.elapsed):0
    const speed=Number.isFinite(o.speed)?abs(o.speed):o.waiting?0:4.8
    const stopped=!!o.waiting,open=clamp(o.door??1)
    const side=(o.side??-1)===s
    const brake=stopped?1:ease(3.42,.41,speed)
    // In the first 0.57 s the coach's door is still opening. Finish the
    // lean on arrival, and lower the hand before the engine starts again.
    const automatic=side?(stopped?open+(1-open)*.64*ease(.89,.53,u):.64*brake):0
    // A distance-based request from an interior camera must not make both
    // crew turn away from the track. A manual cue may omit the look point.
    const visitor=o.look&&o.look.length===3
    const hello=clamp(o.greet||0)*(visitor?(side?ease(1.382,1.96,s*o.look[1])*brake:0):1)
    const turn=max(automatic,hello)
    const greet=ease(.17,.94,turn)
    const breath=sin(t*1.84+i*1.82),wobble=sin(t*1.34+.7*i)
    const sway=sin(t*4.76+.46)*min(1,speed/4.8)
    // The socket rotates about the actual RAIL valve on each side. Valve
    // spindle, crank handle and closed hand have the same absolute delta.
    const wind=sin(t*1.26+.71*i)-.35*sin(t*2.02+i)
    const twist=s*(.135*wind*(1-turn)+.287*brake-.135)
    const crank=put(15,at(r.valve,r.valve,spin(X,twist)))
    const torso=put(1,at(p[1],add(p[1],[.0015*sway,s*.0011*wobble,.0025*breath]),
                  angles(-s*(.116*turn+.008*wobble),.008*breath+.039*turn+.003*sway,s*(.381*turn-.038*wind))))
    const shoulder=point(torso,p[2])
    let yaw=s*(1.419*turn-.027*wobble-.069*wind*(1.-turn))
    let pitch=.024+.027*breath+.02*sway+.211*turn
    // Glance between the sight glass and the track. At the platform the
    // head can follow a nearby visitor without twisting around backwards.
    const check=ease(.58,.98,sin(.844*t+2.91*i))*(1.-turn)
    yaw-=s*(i?.49:.31)*check; pitch+=(i?.49:.28)*check
    if(o.look&&o.look.length===3){
       const v=sub(o.look,shoulder),h=hypot(v[0],v[1]),a=atan2(v[1],v[0])
       const near=ease(4.75,.94,h)*(.39+.5*hello)*turn*ease(.06,.62,s*a)
       yaw+=near*(s*clamp(s*a,.55,1.66)-yaw)
       pitch+=near*(clamp(atan2(-v[2],h),-.21,.45)-pitch)
    }
    const head=put(2,at(p[2],shoulder,angles(s*(.025*wobble-.031*turn),pitch,yaw)))
    const cycle=3.54+.84*i,k=t+.98+1.84*i,a=k-cycle*Math.round(k/cycle)
    const blink=ease(1,0,abs(a)/(a<0?.083:.147))
    put(17,at(O,point(head,add(O,r.blink,blink)),head.q))
    // A small salute, with a less pronounced response from the fireman.
    const beat=sin(5.34*t+.79*i),small=1-.21*i
    const lift=.292*small+.031*beat
    const hand=add(p[r.outer+2],[.004*wind-.015*greet+.033*beat*greet,
             s*(.005*wobble+.013*greet),.007*breath+lift*greet])
    const wave=at(p[r.outer+2],hand,angles(-s*.29*(1.-greet),.329+greet*(-1.842+.226*beat),s*.07*wobble))
    function arm(j,wrist,pole){
       const a=point(torso,p[j]),d=point(wrist,p[j+2])
       const e=sub(p[j+1],p[j]),f=sub(p[j+2],p[j+1])
       const ab=sub(d,a),len=sqrt(dot(ab,ab)),dir=unit(ab)
       const z=(dot(e,e)-dot(f,f)+len*len)/(2*max(.0001,len))
       const h=sqrt(max(0,dot(e,e)-z*z))
       const b=add(add(a,dir,z),unit(add(pole,dir,-dot(dir,pole))),h)
       put(j,at(p[j],a,aim(e,sub(b,a))))
       put(j+1,at(p[j+1],b,aim(f,sub(d,b))))
       put(j+2,wrist)
    }
    arm(r.inner,crank,r.pole[r.inner===3?0:1])
    arm(r.outer,wave,add(r.pole[r.outer===3?0:1],[.26,-.29*s,0.],greet))
    out.eye=point(head,r.eye);out.mouth=point(head,r.mouth)
    out.grip=point(crank,r.crank);out.wave=hand
    out.greet=greet;out.turn=turn
    return out
 }
 return {sample}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=CabCrew

// Classic browser script. The renderer owns proximity, light, sound and UI.
// Season indexes: 0 first snow, 1 aurora mirror, 2 festival, 3 thaw.
const WarmTicket = (() => {
    'use strict';
    const key = 'glacierport.world.v1';
    const scoreKeys = ['ice','hearth','aurora'];
    const lights = ['day','sunset','blue_hour','rain'];
    const palettes = ['cedar_patina','mist_silver','smoked_amber','harbour_ochre'];
    const oldPaint=['fjord_red','aurora_ice','gingerbread','spring_thaw'];
    const migratePaint=value=>{
        const i=oldPaint.indexOf(value);
        return i<0?choice(value,palettes,palettes[0]):palettes[[0,1,2,0][i]];
    };
    const roofNames = ['冰川顶脊','石桥墩顶','灯塔灯帽','烘焙店尖顶','玻璃圆顶','热泉松枝台',
        '冰雕主拱','栈桥灯柱墩','钟表铺阳台','东林观景塔','拖船舵楼','极夜号车顶'];
    const valid = (n,size) => Number.isInteger(n) && n>=0 && n<size;
    const record = v => v && typeof v==='object' && !Array.isArray(v) ? v : {};
    const list = (v,size) => Array.isArray(v) ? [...new Set(v.filter(n=>valid(n,size)))] : [];
    const choice = (v,choices,fallback) => valid(v,choices.length) || choices.includes(v) ? v : fallback;

    // User notes are plain text. Display them via textContent, never as markup.
    function cleanNote(value) {
        if (typeof value !== 'string') return '';
        return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'')
            .replace(/\s+/gu,' ').trim();
    }
    function restore(input) {
        const raw = record(input);
        const s = record(raw.story), c = record(raw.collection);
        const hasTicket = s.hasTicket === true;
        const scores = {};
        for (const id of scoreKeys) scores[id] = hasTicket && record(s.scores)[id] === true;
        const ticketsFound = list(s.ticketsFound,10);
        const souvenirs = list(c.souvenirs,6);
        const gifts = {};
        const savedGifts = record(s.gifts);
        for (let r=0;r<9;r++) {
            const id = savedGifts[r];
            if (Object.prototype.hasOwnProperty.call(savedGifts,r) && souvenirs.includes(id)) gifts[r] = id;
        }
        return {
            version:key,seasonState:valid(raw.seasonState,4) ? raw.seasonState : 1,
            palette:migratePaint(raw.palette),
            light:choice(raw.light,lights,'blue_hour'),
            filmic:raw.filmic!==false,
            story:{
                hasTicket,scores,
                whistleDone:s.whistleDone===true && scoreKeys.every(k=>scores[k]),
                ticketsFound,carry:hasTicket && !scores.hearth && s.carry===true,
                met:list(s.met,9),gifts,
                note:ticketsFound.includes(9) ? Array.from(cleanNote(s.note)).slice(0,80).join('') : ''
            },
            collection:{rooftops:list(c.rooftops,roofNames.length),postcards:list(c.postcards,8),souvenirs}
        };
    }

    function create(world,storage) {
        // Access to the global property itself may throw for file: URLs or
        // blocked storage. Resolve it inside the guard, not a default parameter.
        let raw;
        try {
            if (storage===undefined) storage = globalThis.localStorage;
            raw = storage?.getItem(key);
        } catch {
            // Avoid overwriting an unreadable slot with a fresh session.
            storage = null;
        }
        let parsed;
        if (typeof raw==='string') {
            try { parsed = JSON.parse(raw); } catch { /* keep the playable defaults */ }
        }
        const state = restore(parsed);
        const s = state.story, c = state.collection;
        const {residents,tickets,souvenirs,postcards,scores} = world;
        const collected = {
            ticket:[s.ticketsFound,tickets,'旧车票'], roof:[c.rooftops,roofNames,'落脚点'],
            souvenir:[c.souvenirs,souvenirs,'手信'], postcard:[c.postcards,postcards,'明信片']
        };
        const hasAurora = () => state.seasonState===1 || state.seasonState===2;
        const count = () => scoreKeys.filter(k=>s.scores[k]).length;
        const driver = '去峡湾主站找司机艾瑞克，领一张盖有星徽的暖冬票。';
        const night = '切到「极光冰镜」或「雪国冰雕灯节」，再看灯塔暖阁的航海箱底。';
        const bellHint = '三页乐谱齐了。去极夜号车头，敲响那口铜钟。';

        function save() {
            try {
                if (typeof storage?.setItem !== 'function') return false;
                storage.setItem(key, JSON.stringify(restore(state)));
                return true;
            } catch { return false; }
        }
        function hint() {
            if (!s.hasTicket) return driver;
            if (s.whistleDone) {
                if (!s.ticketsFound.includes(9)) return '去餐车尾台架上找「极夜终站」，给这趟旅行留一句话。';
                if (!s.note) return '「极夜终站」背面还空着。写下你想记住的一刻吧。';
                if (s.ticketsFound.length<10) return '还有 '+(10-s.ticketsFound.length)+' 张旧车票散在港里。想走到哪儿，就走到哪儿。';
                return '十张旧车票都在了。回餐车坐会儿，看看下一场雪吧。';
            }
            if (count()===3) return bellHint;
            if (s.carry) return '肉桂卷还热着。把它捎给红木屋东巷钟表工坊的奥拉夫。';
            if (!s.scores.aurora && hasAurora() && s.met.includes(3)) return '极光出来了。去南湾灯塔暖阁，翻开航海箱底的旧图。';
            if (!s.scores.ice && s.met.includes(4)) return '登上水晶宫舞台，去管风琴背后找一只结了薄冰的谱箱。';
            if (!s.scores.hearth) return '去烘焙店问问芙蕾雅，今天谁还没吃上热肉桂卷。';
            if (!s.scores.ice) return '去冰拱下的水晶宫找托尔，听听管风琴背后的回声。';
            return hasAurora() ? '去南湾灯塔暖阁，找希格莉德守着的航海箱。' : night;
        }

        // Omit value in can('note'| 'gift', index) to ask if the editor or picker may open.
        function reason(type,i,v,preview) {
            const invalid='这里没有这项互动。';
            if (typeof type!=='string' || !Number.isInteger(i)) return invalid;
            if (Object.prototype.hasOwnProperty.call(collected,type)) {
                const [found,items,label] = collected[type];
                if (!valid(i,items.length)) return invalid;
                if (found.includes(i)) {
                    const name = type==='roof' ? items[i] : items[i].name;
                    return label+'「'+name+'」已经记下了。';
                }
                return '';
            }
            switch (type) {
                case 'meet': return valid(i,residents.length) ? '' : invalid;
                case 'gift':
                    if (!valid(i,residents.length)) return invalid;
                    if (!c.souvenirs.length) return '还没带手信。去烘焙店看看刚出炉的姜饼吧。';
                    if (preview && v===undefined) return '';
                    return c.souvenirs.includes(v) ? '' : '先把这份手信收进旅行袋吧。';
                case 'note':
                    if (i!==0 && i!==9) return '只有「极夜终站」背面留给你写字。';
                    if (!s.ticketsFound.includes(9)) return '先去餐车尾台架上取下第十张票「极夜终站」。';
                    if (preview && v===undefined) return '';
                    if (!cleanNote(v)) return '写一句想留在票背的话吧。';
                    return Array.from(cleanNote(v)).length>80 ? '票面只能写 80 个字，请稍微写短一点。' : '';
                case 'score':
                    if (!valid(i,scoreKeys.length)) return invalid;
                    if (!s.hasTicket) return driver;
                    if (s.scores[scoreKeys[i]]) return '「'+scores[i].name+'」已夹在暖冬票里。';
                    if (i===1 && !s.carry) return '先去烘焙店找芙蕾雅，替她给钟表匠捎一个热肉桂卷。';
                    if (i===2 && !hasAurora()) return night;
                    return '';
                case 'bell':
                    if (i!==0) return invalid;
                    if (!s.hasTicket) return driver;
                    if (s.whistleDone) return '铜钟已经响过了。汽笛的回声还留在海湾里。';
                    return count()===3 ? '' : '铜钟还在等另外 '+(3-count())+' 页乐谱。'+hint();
                default: return invalid;
            }
        }
        function can(type,index=0,value) {
            return !reason(type,index,value,true);
        }
        function remember(i) {
            if (!s.met.includes(i)) s.met.push(i);
        }
        function collectScore(i) {
            s.scores[scoreKeys[i]] = true;
            if (i===1) {
                s.carry=false;
                remember(2);
            }
            const entry=scores[i];
            const progress=count();
            return '「'+entry.name+'」 '+progress+'/3　'+entry.detail+(progress===3?' '+bellHint:'');
        }
        function meet(i) {
            const r=residents[i], first = !s.met.includes(i);
            remember(i);
            const line = first ? r.greeting : r.weather[state.seasonState] || r.greeting;
            if (i===0 && !s.hasTicket) {
                s.hasTicket=true;
                return '艾瑞克把一张暖冬票递过来。票角压着金星和一列小火车。 “替我找回三页老乐谱吧。水晶宫、炉火街、南湾灯塔，去哪儿都成。”';
            }
            if (i===1 && s.hasTicket && !s.scores.hearth) {
                if (s.carry) return '芙蕾雅轻轻按了按纸袋口。“卷还热着，东巷的奥拉夫就等你啦。”';
                s.carry=true;
                return '芙蕾雅包好一个热肉桂卷。“给东巷钟表工坊的奥拉夫捎去吧。他一修起钟就忘了吃饭。”';
            }
            if (i===2 && s.carry) return '奥拉夫接过肉桂卷，拨了拨钟摆。'+collectScore(1);
            if (i===2 && s.hasTicket && !s.scores.hearth) return '“闻见肉桂香了吗？芙蕾雅答应从烘焙店给我捎个卷来。”';
            if (i===3 && !s.scores.aurora) return line+(hasAurora()?' 趁着极光还亮，翻翻暖阁航海箱底的旧图吧。':' 等极光亮起，来翻翻暖阁航海箱底的旧图。');
            if (i===4 && !s.scores.ice) return line+' 听，管风琴背后有什么东西在沙沙响。';
            return line;
        }
        function act(type,index=0,value) {
            const blocked=reason(type,index,value,false);
            if (blocked) return blocked;
            let message;
            switch(type) {
                case 'meet': message=meet(index); break;
                case 'score': message=collectScore(index); break;
                case 'bell':
                    s.whistleDone=true;
                    message='铜钟响了，极夜号拉起一长一短两声汽笛。'+world.ending;
                    break;
                case 'gift': {
                    const r=residents[index];
                    s.gifts[index]=value;
                    message=r.name+'收到「'+souvenirs[value].name+'」。'+(r.likes.includes(value)?r.gift:r.ordinary);
                    break;
                }
                case 'note':
                    message=s.note ? '「极夜终站」票背的留言改好了。' : '你把这句话写在了「极夜终站」背面。';
                    s.note=cleanNote(value);
                    break;
                default: {
                    const [found,items,label]=collected[type];
                    const item=items[index];
                    found.push(index);
                    const name=type==='roof' ? item : item.name;
                    const detail=type==='ticket' ? item.text : type==='roof' ? '' : item.detail;
                    message=label+'「'+name+'」 '+found.length+'/'+items.length+(detail?'　'+detail:'');
                }
            }
            save();
            return message;
        }
        return {state,act,save,hint,can};
    }
    return {create};
})();

// Port-Glacier. One lazy, gesture-unlocked Web Audio graph for the entire page.
// Effects are short pressure/noise models. The score channel only decodes the
// host's supplied local data URI. No network, Audio element, timer or worklet.
// Call unlock() synchronously from a user gesture. Its Promise resolves to a
// boolean. set({effects,wind,music}) updates only the supplied boolean flags.
// frame() consumes seconds, metres, cumulative step distance and world XYZ.
// front is a unit direction, speed is train speed. Missing emitters are quiet.
// score(dataURI,{loop,level,start}) accepts a start offset in seconds. A single
// decoded score stays warm for tour seeks until replaced or dispose()d.
const PortSound = (() => {
  'use strict'
  const {sin,cos,PI,exp,max,min,abs,hypot,floor,round,sqrt} = Math
  const tau = 2 * PI, rate = 24000
  const finite = x => typeof x === 'number' && Number.isFinite(x)
  const num = (x, fallback=0) => finite(x) ? x : fallback
  const clamp = (x,a=0,b=1) => min(b,max(a,x))
  const xyz = p => !!p && finite(p[0]) && finite(p[1]) && finite(p[2])
  const ease = t => (t=clamp(t),t*t*(3-2*t))
  function random(seed) {
    return () => {
      seed ^= seed << 13
      seed ^= seed >>> 17
      seed ^= seed << 5
      return (seed >>> 0) / 4294967296
    }
  }
  const lengths = {whistle:2.12,bell:2.18,page:.46,firework:1.89,door:.67,chime:1.15,fox:.74,
    steam:.32,vent:1.13,joint:.32,creak:.55,spark:.19,water:.43,floe:.61,
    wood:.29,snow:.31,stone:.245,car:.34,ice:.29}
  const cues = {
    // far audibility, reference level, minimum retrigger interval
    whistle:[206,.198,.75],bell:[68,.16,.28],page:[9,.081,.075],firework:[212,.168,.164],
    door:[39,.139,.405],chime:[33,.101,.14],fox:[29,.11,.48]
  }
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k)
  // Pre-baked on first use into a bounded per-context bank. The low-passed
  // noise, short inharmonic resonances and granular rustles share no samples
  // with the optional MP3. Final cosine ramps prevent clicks at cut boundaries.
  function sample(ctx,name,variant) {
    const duration=lengths[name], size=Math.ceil(duration*rate)
    const buffer=ctx.createBuffer(1,size,rate), a=buffer.getChannelData(0)
    let seed=(133721+variant*196613)|0
    for (let i=0;i<name.length;i++) seed=Math.imul(seed,109)+name.charCodeAt(i)|0
    const rand=random(seed), signed=()=>2*rand()-1, tone=.96+.08*rand()
    function band(at,len,hz,width,amp,rise=.08,power=1.45) {
      const b=round(at*rate), n=min(size-b,round(len*rate))
      const w=tau*hz/rate, decay=exp(-PI*width/rate)
      const c=2*decay*cos(w), d=decay*decay, g=1.414*sin(w)*sqrt(1-d)
      let p=0,q=0,env=1,dEnv=0
      for(let i=0;i<n;i++){
        if(!(i&31)) dEnv=((max(0,1-(i+32)/n))**power-env)/32
        const z=p*c-q*d+signed()*g
        a[b+i]+=z*amp*min(1,i/(n*rise))*env
        env+=dEnv;q=p;p=z
      }
    }
    function hit(at,hz,tail,amp,modes) {
      const b=round(at*rate)
      for (const [factor,level,life] of modes||[[1,1,1],[1.57,.39,.71],[2.37,.2,.5],[3.67,.13,.27]]){
        const w=tau*hz*factor/rate,r=exp(-1/(rate*tail*life)),d=r*r,c=2*r*cos(w)
        let p=0,q=-sin(w)*level*amp/r
        const n=min(size-b,round(rate*tail*life*6.5))
        for(let i=0;i<n;i++){
          a[b+i]+=p*min(1,i/61)
          const v=p*c-q*d;q=p;p=v
        }
      }
    }
    function grains(at,len,count,hz,amp){
      for (let i=0;i<count;i++) {
        const u=rand()
        band(at+len*u,.006+rand()*.027,hz*(.49+rand()),hz*.46,amp*sin(PI*u)*(.3+.7*rand()),.096,2.25)
      }
    }
    function wet(at,hz,len,amp) {
      const b=round(at*rate),n=min(size-b,round(len*rate))
      for(let i=0;i<n;i++){
        const t=i/rate,u=i/n
        a[b+i]+=amp*sin(tau*hz*t*(1+.139*u))*min(1,i/42)*exp(-5.3*u)
      }
    }
    switch(name){
      case 'whistle': {
        // Two valves sound together. Pressure bends slightly on attack and falls
        // away in the release. A single dark, short reflection follows the call.
        let hiss=0,l=0,p=0,q=0,v=0
        const echo=round(rate*.326)
        for(let i=0;i<size;i++){
          const t=i/rate
          const env=ease((t-.073)/.22)*ease((1.53-t)/.58)
          const high=ease((t-.115)/.207)*ease((1.435-t)/.49)
          v+=.00077*(signed()-v)
          const drift=1-.057*exp(-t*9)-.037*ease((t-.998)/.48)+.0017*sin(t*19)+.022*v
          p+=tau*193.7*drift/rate;q+=tau*254.9*(drift+.0015*sin(27*t))/rate
          l+=.31*(signed()-l);hiss+=.036*(l-hiss)
          a[i]=(sin(p)+.135*sin(2*p+.19)+.09*sin(3*p))*env*.43+
               (sin(q)+.123*sin(2*q+.5)+.049*sin(3*q))*high*.272+
               (l-hiss)*.146*ease(t/.09)*ease((1.67-t)/.59)+(i>echo?a[i-echo]*.118:0)
        }
        break
      }
      case 'bell':
        hit(0,392*tone,.42,.48,[[1,1,1],[1.014,.23,.91],[1.768,.47,.74],[2.343,.35,.52],[3.879,.125,.26],[5.07,.069,.15]])
        band(.002,.066,462,347,.23)
        hit(.097,398*tone,.18,.073)
        break
      case 'chime':
        hit(0,763*tone,.254,.45,[[1,1,1],[1.397,.39,.71],[2.226,.18,.53],[3.048,.072,.43]])
        band(.003,.068,1114,397,.1)
        break
      case 'page':
        band(.009,.267,665,698,.51,.35,1.22)
        band(.064,.232,1416,990,.394,.39,1.83)
        grains(.066,.198,17,1398,.257)
        band(.215,.17,415,226,.441,.12,1.36)
        break
      case 'firework':
        band(.003,.81,81,53,.93,.029,2.21)
        band(.016,1.18,144,141,.469,.07,1.94)
        band(.131,.93,237,149,.296,.17,1.69)
        grains(.187,1.23,64,936,.218)
        band(.48,1.325,96,79,.236,.06,1.85)
        break
      case 'door':
        hit(.012,224*tone,.035,.246)
        band(.02,.515,350,264,.364,.43,.79)
        band(.076,.447,846,510,.19,.23,1)
        hit(.465,126*tone,.059,.53)
        hit(.49,376*tone,.032,.17)
        break
      case 'fox': {
        // Breathy, short nasal double yip with a falling pitch contour.
        let phase=0,nose=0
        for(let i=0;i<size;i++){
          const t=i/rate,j=t<.331?0:1,u=j?(t-.355)/.218:(t-.038)/.244
          nose+=.224*(signed()-nose)
          const g=ease(u/.185)*ease((1-u)/.62)*(j?.61:1)
          phase+=tau*tone*(515+164*sin(PI*clamp(u))-.28*177*u-69*j+32*nose)/rate
          a[i]=g*(sin(phase)*.344+sin(2*phase+.35)*.153+sin(3*phase)*.044+nose*.176)
        }
        band(.084,.3,363,315,.151);break
      }
      case 'steam':
        band(.002,.261,183*tone,129,.517,.117,1.97)
        band(.015,.246,504,386,.363,.159,1.76)
        band(.012,.212,1164,798,.151,.11,2)
        hit(.024,146*tone,.042,.214)
        break
      case 'vent':
        band(.007,1.08,767,621,.352,.26,1.03)
        band(.051,.95,406,261,.37,.37,1.28)
        band(.007,.747,1497,1154,.112,.142,1.59)
        break
      case 'joint':
        for(const t of [.001,.089]){
          hit(t,154*tone,.053,t>.01?.37:.45)
          band(t,.077,568,315,.296,.11,2)
          hit(t+.003,877*tone,.024,.088)
        }
        break
      case 'spark':
        band(.004,.148,650,786,.42)
        band(.012,.046,1352,702,.33)
        grains(.017,.115,5,1881,.14)
        break
      case 'water':
        band(0,.384,394,259,.364,.21,1.55)
        for(let i=0;i<8;i++) wet(.034+.242*rand(),421+746*rand(),.04+.069*rand(),.052+.092*rand())
        break
      case 'creak':
        band(.012,.439,214*tone,43,.328,.36,.85)
        band(.081,.438,427*tone,76,.174,.38,1.57)
        grains(.072,.311,11,621,.137)
        break
      case 'floe':
        hit(.004,182*tone,.101,.244)
        band(.016,.473,323,74,.276,.29,1.14)
        hit(.155,559*tone,.083,.091)
        break
      default: {
        // Heel, load and toe releases vary independently with surface.
        const h=({wood:125,snow:91,ice:133,car:107,stone:144})[name]||120
        band(.001,.14,h*tone,72,.514,.092,1.75)
        band(.074,.149,h*1.438,104,.308,.146,1.64)
        if(name==='snow'){
          grains(.006,.221,37,1186,.207)
          band(.043,.237,642,407,.317,.25,1.09)
        }else if(name==='ice'){
          band(.006,.196,705,312,.204,.21,.94)
          hit(.028,921*tone,.036,.071)
          grains(.037,.165,11,1648,.109)
        }else if(name==='stone'){
          hit(.004,208*tone,.04,.193)
          grains(.013,.178,15,993,.157)
        }else{
          hit(.003,h*tone,.048,.251)
          hit(.082,227*tone,.039,.145)
          if(name==='car') hit(.043,397*tone,.048,.079)
          else band(.049,.19,348,119,.226)
        }
      }
    }
    let peak=.00001,dc=0
    for(let i=0;i<size;i++){
      dc+=.0053*(a[i]-dc)
      a[i]=(a[i]-dc)*min(1,i/36,(size-i-1)/318)
      peak=max(peak,abs(a[i]))
    }
    const scale=.823/peak
    for(let i=0;i<size;i++) a[i]*=scale
    return buffer
  }

  let instance=null
  function create() {
    if(instance) return instance
    const flags={effects:false,wind:false,music:false}
    let ctx=null,alive=true,ready=false,graph=null,resuming=null,noise=null
    let env={},phase=0,axleBeat=0,stepPhase=0,previousStep=null,nextFoot=1,lastDoor=null,lastWait=null
    let release=2.4,crackle=.134,drip=.37,rope=1.6,iceDelay=2.4,previousTime=null
    const bank=new Map(),live=new Set(),beds=new Map(),lastCue=Object.create(null)
    const rand=random(1031587)
    const aim=new WeakMap()
    let scoreRequest=null,scoreSource=null,kept=null,lastFocus=0
    const pending=new Map()
    const current=()=>num(ctx && ctx.currentTime)
    function plug(...nodes) {
      for(let i=0;i<nodes.length-1;i++) nodes[i].connect(nodes[i+1])
      return nodes[0]
    }
    function gain(v=0) {
      const g=ctx.createGain()
      g.gain.value=v
      return g
    }
    function pan(v=0) {
      if(typeof ctx.createStereoPanner!=='function')return gain(1)
      const g=ctx.createStereoPanner()
      g.pan.value=clamp(v,-.93,.93)
      return g
    }
    function filter(kind,hz,q=.64) {
      const g=ctx.createBiquadFilter()
      g.type=kind;g.frequency.value=hz;g.Q.value=q
      return g
    }
    function target(param,value,seconds=.08,epsilon=.000025) {
      if(!param||!finite(value))return
      const before=aim.get(param)
      if(before!==undefined&&abs(before-value)<epsilon)return
      aim.set(param,value)
      if(typeof param.setTargetAtTime==='function')param.setTargetAtTime(value,current(),seconds)
      else param.value=value
    }
    function graphForPage() {
      const master=gain(.866),fx=gain(),wind=gain(),music=gain()
      const out=filter('lowpass',7600),air=filter('lowpass',1250)
      const focus=gain(1),stereo=pan()
      plug(out,fx,master)
      plug(air,wind,master)
      plug(stereo,focus,music,master)
      if(typeof ctx.createDynamicsCompressor==='function'){
        const comp=ctx.createDynamicsCompressor()
        comp.threshold.value=-12;comp.knee.value=8;comp.ratio.value=5
        comp.attack.value=.005;comp.release.value=.16
        plug(master,comp,ctx.destination)
      }else master.connect(ctx.destination)
      return {master,fx,wind,music,out,air,focus,stereo}
    }
    function voice(source,parts,kind) {
      const v={source,parts,kind,stopping:false}
      live.add(v)
      source.onended=()=>{
        live.delete(v)
        if(v.done)v.done()
        for(const node of parts)try{node.disconnect()}catch(_){}
        source.onended=null
      }
      return v
    }
    function end(v,tail=0) {
      if(!v||v.stopping)return
      v.stopping=true
      try{v.source.stop(current()+tail)}catch(_){}
    }
    function space(p,far,local=false) {
      if(!xyz(p))return local?[1,0,0]:[0,0,Infinity]
      if(!xyz(env.eye))return [0,0,Infinity]
      const dx=p[0]-env.eye[0],dy=p[1]-env.eye[1],dz=p[2]-env.eye[2]
      const d=hypot(dx,dy,dz)
      if(d>=far)return [0,0,d]
      const front=xyz(env.front)?env.front:[0,1,0]
      const lateral=(front[1]*dx-front[0]*dy)/max(1.1,d)
      const volume=(1-ease((d/far-.61)/.39))/(1+(d/(far*.241))**1.76)
      return [volume,clamp(lateral*.817,-.83,.83),d]
    }
    function fetchSample(name) {
      const variant=name==='whistle'||name==='firework'||name==='fox'?0:floor(rand()*4)
      const key=name+variant
      if(!bank.has(key))bank.set(key,sample(ctx,name,variant))
      return bank.get(key)
    }
    function strike(name,level,side=0,exterior=false,pitch=1,delay=0) {
      if(!ready||!flags.effects||level<.00055||live.size>41)return false
      const buffer=fetchSample(name)
      const src=ctx.createBufferSource(),vol=gain(level),lr=pan(side)
      src.buffer=buffer;src.playbackRate.value=clamp(pitch,.68,1.49)
      plug(src,vol,lr,exterior?graph.out:graph.fx)
      voice(src,[src,vol,lr],'effects')
      src.start(current()+delay)
      return true
    }
    function cue(kind,where) {
      if(!alive||!flags.effects||!own(cues,kind))return false
      if(!ready){
        if(!resuming)return false
        const position=xyz(where)?[...where]:null
        resuming.then(ok=>{if(ok&&alive&&flags.effects)cue(kind,position)})
        return true
      }
      const [reach,level,minGap]=cues[kind],now=current()
      if(lastCue[kind]!=null && now-lastCue[kind]<minGap)return false
      const [v,side,d]=space(where,reach,true)
      const outside=kind==='whistle'||kind==='firework'||kind==='bell'||kind==='fox'
      const carry=kind==='whistle'||kind==='firework'?min(.26,d/344):0
      const ok=strike(kind,v*level,side,outside,kind==='whistle'?1:.981+.039*rand(),carry)
      if(ok) {
        lastCue[kind]=now
        if(kind==='whistle'||kind==='firework'||kind==='bell'){
          lastFocus=now+(kind==='whistle'?1.27:.54)
          target(graph.focus.gain,.664,.074)
        }
      }
      return ok
    }
    function whiteNoise() {
      if(noise)return noise
      const count=round(5.941*rate),rng=random(791779)
      noise=ctx.createBuffer(1,count,rate)
      const data=noise.getChannelData(0)
      for(let j=0;j<count;j++)data[j]=rng()*2-1
      return noise
    }
    function bed(key,group,hz,q,level,side=0,play=1) {
      // Distant ambiences allocate no live node. Existing ones ramp to silence
      // and stay available for brief changes of camera direction or location.
      let b=beds.get(key)
      if(level<.00022){
        if(b) {
          target(b.vol.gain,0,.109)
          if(b.quiet==null)b.quiet=current()
          else if(current()-b.quiet>1.3){end(b.v);beds.delete(key)}
        }
        return
      }
      if(!b){
        const src=ctx.createBufferSource(),band=filter('bandpass',hz,q),vol=gain(),lr=pan(side)
        src.buffer=whiteNoise();src.loop=true;src.playbackRate.value=play
        plug(src,band,vol,lr,group==='wind'?graph.air:group==='inside'?graph.fx:graph.out)
        const v=voice(src,[src,band,vol,lr],group==='wind'?'wind':'effects')
        b={v,band,vol,lr,src,quiet:null}
        src.start(current(),rand()*src.buffer.duration)
        beds.set(key,b)
      }
      b.quiet=null
      target(b.vol.gain,level,.134)
      target(b.lr.pan,side,.094,.009)
      target(b.band.frequency,hz,.128,1.41)
      target(b.src.playbackRate,play,.101,.009)
    }
    function clearChannel(channel) {
      for(const [key,b]of beds)if(b.v.kind===channel){
        target(b.vol.gain,0,.032)
        end(b.v,.173)
        beds.delete(key)
      }
      for(const v of live)if(v.kind===channel&&!v.stopping)end(v,.174)
    }
    function switches() {
      if(!ready)return
      target(graph.fx.gain,flags.effects?1:0,flags.effects?.085:.03)
      target(graph.wind.gain,flags.wind?1:0,flags.wind?.18:.039)
      target(graph.music.gain,flags.music?1:0,.137)
      if(!flags.effects){
        clearChannel('effects')
        previousStep=null;stepPhase=0;lastDoor=null;lastWait=null
      }
      if(!flags.wind)clearChannel('wind')
      if(flags.music&&scoreRequest)void playRequest(scoreRequest)
      if(!flags.music&&scoreSource)fadeTrack(true)
    }
    function set(change={}) {
      if(alive&&change) {
        let changed=false
        for(const key of ['effects','wind','music']){
          if(typeof change[key]!=='boolean'||change[key]===flags[key])continue
          changed=true;flags[key]=change[key]
        }
        if(changed)switches()
      }
      return {...flags}
    }
    function unlock() {
      if(!alive)return Promise.resolve(false)
      if(resuming)return resuming
      try{
        if(!ctx){
          const scope=typeof globalThis!=='undefined'?globalThis:window
          const Audio=scope.AudioContext||scope.webkitAudioContext
          if(!Audio)return Promise.resolve(false)
          try{ctx=new Audio({latencyHint:'interactive'})}catch(_){ctx=new Audio()}
          graph=graphForPage()
        }
        if(ready&&ctx.state==='running')return Promise.resolve(true)
        // Resume and start one silent sample inside the gesture itself. Delaying
        // these calls until after MP3 decoding loses user activation on mobile.
        const resumed=typeof ctx.resume==='function'?ctx.resume():undefined
        const tap=ctx.createBufferSource()
        tap.buffer=ctx.createBuffer(1,1,22050)
        tap.connect(graph.master)
        tap.onended=()=>{tap.disconnect();tap.onended=null}
        tap.start(0)
        resuming=Promise.resolve(resumed).then(()=>{
          if(!alive||!ctx||ctx.state==='closed')return false
          ready=ctx.state!=='suspended'&&ctx.state!=='interrupted'
          if(ready)switches()
          return ready
        },()=>false).finally(()=>{resuming=null})
        return resuming
      }catch(_){return Promise.resolve(false)}
    }

    function walking(s,dt) {
      if(!finite(s.step)){previousStep=null;stepPhase=0;return}
      const d=previousStep===null?0:s.step-previousStep
      previousStep=s.step
      if(d<0||d>max(1.35,dt*6.25)){stepPhase=0;return}
      if(!d||!dt)return
      const pace=clamp((d/dt-1.62)/1.74)
      stepPhase+=d/(.659+.172*pace)
      if(stepPhase<1)return
      stepPhase%=1
      const k=['wood','ice','stone','car','snow'].includes(s.ground)?s.ground:'snow'
      const amp={wood:.084,ice:.079,stone:.075,car:.078,snow:.117}[k]
      nextFoot*=-1
      strike(k,amp*(.88+.23*rand()+.14*pace),nextFoot*.082,false,.954+.094*rand()+pace*.065)
    }
    function frame(s={}) {
      if(!alive||!s)return
      env=s
      if(!ready||!ctx||ctx.state==='closed')return
      const dt=clamp(num(s.dt),0,.2),t=num(s.t,current()),season=clamp(round(num(s.season)),0,3)
      const day=clamp(round(num(s.light)),0,3),cab=s.ground==='car',inside=!!s.indoors
      const open=clamp(num(s.door)),speed=clamp(abs(num(s.speed)),0,15)
      const shelter=inside?(cab?.164+.438*open:.109):1
      const reset=previousTime!==null&&(t<previousTime-.15||t-previousTime>1.4)
      previousTime=t
      if(reset){
        phase=0;stepPhase=0;previousStep=null;lastWait=null;lastDoor=null
      }
      if(flags.music){
        const [local,side]=space(s.nearMusic,14)
        target(graph.stereo.pan,side*.38*local,.112,.004)
        target(graph.focus.gain,(current()<lastFocus?.664:1)*(.913+.137*local),.191,.004)
      }
      const cutoff=inside?680+(cab?2820*open:0):8020
      target(graph.out.frequency,cutoff,.132,7)
      if(flags.wind){
        const pressure=(.813+.102*sin(t*.282)+.084*sin(t*.514+1.12))*
          [1,.714,.817,1.083][season]*[1,.952,.79,.877][day]
        const gust=shelter*pressure*(1+.32*clamp((num(s.eye&&s.eye[2])-5)/63))
        target(graph.air.frequency,inside?618+open*178:1289,.19,9)
        bed('drift','wind',211+43*sin(.263*t),.619,.053*gust,-.318+.117*sin(t*.194),.719)
        bed('ridge','wind',386+46*cos(t*.193),.662,.019*gust,.49-.119*cos(t*.25),.843)
      }
      if(!flags.effects)return
      walking(s,dt)
      const [engine,railPan]=space(s.train,99),[boat,portPan]=space(s.boat,61)
      const [fire,fp]=space(s.fire,18),[falls,wp]=space(s.falls,58)
      const active=xyz(s.train)
      const motion=active&&!s.waiting?speed:0
      const load=clamp(motion/4.8)
      const trainBed=engine*(inside?.67:1)
      bed('rolling','outside',116+120*load,.797,.113*load*trainBed,railPan,.674+.389*load)
      bed('steam','outside',498+.16*speed+37*sin(t*1.033),.656,trainBed*(.011+.013*load),railPan,.91)
      bed('coach','inside',93+28*load,.895,cab?(.039+.048*load):0,.06,.63+load*.316)
      if(motion>0) {
        // Four exhaust beats for each revolution of the 0.85 m driving wheel.
        phase+=motion*dt/(tau*.85/4)
        if(phase>=1){
          phase%=1;axleBeat=(axleBeat+1)%4
          const push=[1,.825,.951,.861][axleBeat]
          strike('steam',trainBed*(.074+.072*load)*push,railPan,true,.773+.244*load+.044*rand())
          if(!(axleBeat%2)){
            const vol=cab?.079:.067*engine
            strike('joint',vol*(axleBeat===0?1:.82),cab?-.113:railPan,!cab,.906+load*.139)
          }
        }
      }
      if(active){
        if(lastWait===false&&s.waiting){
          strike('vent',engine*.11,railPan,true,.913)
          release=5.1
        }
        lastWait=!!s.waiting
        if(s.waiting&&(release-=dt)<=0){
          strike('vent',engine*.045,railPan,true,.816+.271*rand())
          release=4.9+rand()*6.1
        }
        if(lastDoor!==null&&abs(open-lastDoor)<.81){
          const moving=open-lastDoor
          if(((moving>.0001&&lastDoor<=.001)||(moving<-.0001&&lastDoor>=.999))&&
              (lastCue.door==null||current()-lastCue.door>.408)){
            if(strike('door',cab?.101:engine*.107,cab?0:railPan,!cab,moving<0?1.08:.963))
              lastCue.door=current()
          }
        }
        lastDoor=open
      }else{lastDoor=null;lastWait=null;phase=0}
      // The harbour fades with height and distance inland. The hull and
      // wake are separate sources, so a passing tug moves within this bed.
      const shore=xyz(s.eye)?ease((-s.eye[1]-39)/31)*(1-ease((abs(s.eye[0])-77)/54))*
          (1-ease((abs(s.eye[2])-2)/24)):0
      const water=season===1?.109:1
      bed('quay','outside',334+56*sin(t*1.42),.603,shore*water*(.049+.014*sin(.92*t)),.214,.843)
      bed('launch','outside',79+7*sin(t*.69),1.371,boat*.093,portPan,.693)
      bed('wash','outside',531+96*sin(t*1.815),.604,boat*water*.038,portPan,.946)
      if((drip-=dt)<=0){
        if(water>.23)strike('water',.055*max(shore,boat),boat>shore?portPan:.41*rand()-.19,true,.77+.461*rand())
        drip=.647+1.96*rand()
      }
      if((rope-=dt)<=0){
        strike('creak',.049*max(.842*shore,boat),boat>shore?portPan:-.35,true,.72+.37*rand())
        rope=3.1+5.1*rand()
      }
      if(season===1&&(iceDelay-=dt)<=0){
        strike('floe',max(shore,s.ground==='ice'?.85:0)*.064,.78*rand()-.39,true)
        iceDelay=4.73+7.36*rand()
      }
      const warmth=fire*(.937+.063*cos(4.122*t))
      bed('hearth','inside',184+17*sin(3.31*t),.591,.067*warmth,fp,1.035)
      if((crackle-=dt)<=0){
        strike('spark',fire*(.026+rand()*.045),fp,false,.783+.593*rand())
        crackle=.195+rand()**1.61*.827
      }
      const cascade=falls*[.54,.337,.436,1][season]
      bed('cascade','outside',275+19*cos(.42*t),.615,.098*cascade,wp,.798)
      bed('spray','outside',853+23*cos(.919*t),.591,.025*cascade,wp,.946)
    }
    // Decode caller-provided MP3 bytes directly. A file: parent document has
    // no network dependency and callback-only WebKit implementations also work.
    function localBytes(url) {
      const comma=url.indexOf(','),text=url.slice(comma+1)
      if(typeof Uint8Array.fromBase64==='function'){
        const bytes=Uint8Array.fromBase64(text)
        return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
      }
      const binary=atob(text),bytes=new Uint8Array(binary.length)
      for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i)
      return bytes.buffer
    }
    function decode(url) {
      if(kept&&kept.url===url)return Promise.resolve(kept.buffer)
      if(pending.has(url))return pending.get(url)
      const promise=new Promise((resolve,reject)=>{
        const p=ctx.decodeAudioData(localBytes(url),resolve,reject)
        if(p&&typeof p.then==='function')p.then(resolve,reject)
      }).finally(()=>{if(pending.get(url)===promise)pending.delete(url)})
      if(pending.size>=2)pending.delete(pending.keys().next().value)
      pending.set(url,promise)
      return promise
    }
    function fadeTrack(remember) {
      const old=scoreSource
      if(!old)return
      scoreSource=null
      if(remember&&old.req===scoreRequest){
        const t=old.offset+max(0,current()-old.began)
        old.req.seek=old.req.loop?t%old.duration:min(old.duration,t)
      }
      target(old.fader.gain,0,.056)
      end(old.v,.397)
    }
    function playRequest(req) {
      if(!ready||!flags.music||!alive||scoreRequest!==req)return Promise.resolve(false)
      if(scoreSource&&scoreSource.req===req){
        target(scoreSource.fader.gain,req.level,.145)
        return Promise.resolve(true)
      }
      if(req.loading)return req.loading
      const job=decode(req.url).then(buffer=>{
        if(!alive||scoreRequest!==req||!ready||!buffer||!finite(buffer.duration)||buffer.duration<=0)return false
        kept={url:req.url,buffer}
        if(!flags.music)return false
        const offset=req.loop?req.seek%buffer.duration:min(buffer.duration-.0001,req.seek)
        if(!finite(offset)||offset<0)return false
        const src=ctx.createBufferSource(),fader=gain()
        src.buffer=buffer;src.loop=req.loop
        plug(src,fader,graph.stereo)
        const v=voice(src,[src,fader],'score'),began=current()
        const track={req,v,fader,offset,began,duration:buffer.duration}
        v.done=()=>{
          if(scoreSource!==track)return
          scoreSource=null
          if(scoreRequest===req&&!req.loop)scoreRequest=null
        }
        try{src.start(began,offset)}
        catch(e){src.onended();throw e}
        fadeTrack(false)
        scoreSource=track
        target(fader.gain,req.level,.124)
        return true
      }).catch(()=>{
        if(scoreRequest===req)scoreRequest=scoreSource?scoreSource.req:null
        return false
      }).finally(()=>{if(req.loading===job)req.loading=null})
      req.loading=job
      return job
    }
    function score(url,opts={}) {
      if(!alive||typeof url!=='string'||!/^data:audio\/(?:mpeg|mp3|wav|x-wav|ogg|mp4|aac);base64,[A-Za-z0-9+/]/i.test(url))
        return Promise.resolve(false)
      const loop=opts?.loop!==false,level=clamp(num(opts?.level,.32)),start=max(0,num(opts?.start))
      if(scoreRequest&&scoreRequest.url===url&&scoreRequest.loop===loop&&scoreRequest.start===start){
        scoreRequest.level=level
      }else scoreRequest={url,loop,level,start,seek:start}
      // An accepted pre-unlock request is inert until both unlock and music=true.
      return flags.music&&ready?playRequest(scoreRequest):Promise.resolve(true)
    }
    function stopScore() {
      // The film slider can issue stopScore/score on every drag. Keep the
      // latest decoded buffer and share pending work, but revoke the old play.
      scoreRequest=null
      fadeTrack(false)
    }
    function dispose() {
      if(!alive)return
      ready=false;alive=false;instance=null
      scoreRequest=null;scoreSource=null;kept=null;pending.clear()
      for(const v of live){
        end(v)
        v.source.onended=null
        for(const part of v.parts)try{part.disconnect()}catch(_){}
      }
      live.clear();beds.clear();bank.clear();noise=null
      if(graph)for(const part of Object.values(graph))try{part.disconnect()}catch(_){}
      if(ctx&&ctx.state!=='closed'&&typeof ctx.close==='function'){
        try{const p=ctx.close();if(p&&p.catch)p.catch(()=>{})}catch(_){}
      }
      graph=null;ctx=null;env={}
    }
    instance={unlock,set,frame,cue,score,stopScore,dispose}
    return instance
  }
  return {create}
})()
if(typeof module==='object'&&module.exports)module.exports=PortSound


// Straight segments are joined by a centripetal cubic Hermite interpolation.
// The eye and the gaze have independent paths so the horizon stays upright.
function curve(xs,u,loop=false){
 const n=xs.length,span=loop?n:n-1
 let t=clamp(u)*span,i=Math.floor(t);t-=i
 const at=k=>xs[loop?wrap(k,n):clamp(k,0,n-1)]
 const p0=at(i-1),p=at(i),q=at(i+1),q1=at(i+2)
 const length=(a,b)=>Math.pow(max(.00001,distance(a,b)),.5)
 const d=length(p,q),x=length(p0,p),y=length(q,q1)
 const v1=d/(x+d),v2=d/(d+y)
 const a=t*t*(3-2*t),b=t*(t-1)*(t-1),c=t*t*(t-1)
 return p.map((s,j)=>mix(s,q[j],a)+b*v1*(q[j]-p0[j])+c*v2*(q1[j]-s))
}
const GlacierTour=(()=>{
 const schedule={}
 for(let duration of [60,90]){
    const keys=meta.tour.shots.filter(q=>duration===90||q.in60s)
    const total=keys.reduce((s,q)=>s+q.endSec-q.startSec,0)
    let a=0
    schedule[duration]=keys.map(q=>{
       const start=a,end=(a+=(q.endSec-q.startSec)*duration/total)
       return {...q,start,end,i:Number(q.id.slice(-2))}
    })
    schedule[duration].at(-1).end=duration
 }
 // The score has a 2 s pulse. Cuts at the ends of phrases are shared by
 // the offline film, the viewer, the preview contact sheets and the camera audit.
 const recital=[
   [8.94, '霜窗舞曲','蓝冰拱下，乐手们点亮了水晶宫。'],
   [16.93,'南看台','红毯从最后一排，一直铺到舞台前。'],
   [21.51,'晶琴','第一段旋律从西边传来。'],
   [24.30,'弦乐','另一侧的琴弓应声落下。'],
   [28.93,'穹顶','抬头看，冰川就在玻璃上方。'],
   [32.00,'东侧大阶梯','顺着台灯，去楼上走一圈。'],
   [34.93,'二层环廊','栏杆里是楼座，廊外有六扇门。'],
   [37.62,'雪莓茶叙厅','壶边多留了一只杯子。'],
   [40.94,'北岸藏谱间','羽笔旁的手稿还没编上号。'],
   [43.62,'松脂提琴工坊','下一把琴还在等它的弦。'],
   [46.93,'石榴红试衣间','两身礼服，留给明晚的演出。'],
   [49.98,'霜音玻璃琴室','大小不同的玻璃碗排成一列。'],
   [52.26,'极星观测厅','望远镜朝着冰拱的缺口。'],
   [54.94,'西翼楼座','从侧面，也听得见低声部。'],
   [60.30,'管风琴下','六件乐器，在同一拍汇合。'],
   [64.08,'托尔的大提琴','最后一句，交给大提琴。'],
   [67.78,'台上回望','窗外的极光又亮了起来。'],
   [72.00,'水晶宫音乐厅','冰川琉璃港　·　霜窗舞曲']
 ]
 schedule[72]=recital.map(([end,subCaption,caption],i)=>({
   id:'recital_'+(i+1),i:i+1,start:i?recital[i-1][0]:0,end,seasonState:1,light:'blue_hour',indoor:i>0,subCaption,caption
 }))
 function hallFrame(seconds){
   const t=clamp(seconds,0,72),list=schedule[72],shot=list.find(q=>t<q.end)||list.at(-1),i=shot.i
   const a=t-shot.start,d=shot.end-t,f=a/(shot.end-shot.start),u=f*.62+.38*smooth(0,1,f)
   const slide=(p,q,g,h,wide,close=wide)=>toCam(lerp(p,q,u),lerp(g,h,u),mix(wide,close,u))
   let cam
   if(i===1){
      cam=slide([-7.03,11.47,24.39],[-6,18.3,23.27],[-6.59,49.47,30.02],[-6,49.03,27.53],64.6,69.7)
   }else if(i===2){
      cam=toCam(curve([[-6,47.5,25.69],[-6,51.6,25.25],[-6,56.4,23.76]],u),
                curve([[-6,69,23.54],[-6,72.36,21.84],[-6,77.53,19.89]],u),mix(70,61,u))
   }else if(i===3){
      cam=slide([-12.435,76.928,17.78],[-11.586,77.361,17.51],[-10.69,78.29,17.09],[-10.62,78.37,16.978],52,44)
   }else if(i===4){
      cam=slide([-.171,75.15,17.62],[-1.327,75.35,17.44],[-3.27,78.15,17.18],[-3.36,78.27,17.24],45,42)
   }else if(i===5){
      cam=slide([-6,54.64,18.96],[-6,59.727,20.168],[-6,73.28,24.95],[-6,65.83,34.12],74,79)
   }else if(i===6){
      cam=slide([11.13,46.71,16.84],[11.52,51.67,18.68],[11.5,56.42,20.35],[11.47,60.75,23.17],68,65)
   }else if(i===7){
      cam=slide([8.378,61.69,22.88],[8.39,65.382,22.81],[8.971,68.28,22.96],[9.863,71.35,22.95],72,65)
   }else if(i>=8&&i<=13){
      const c=land.HALL.cameras[i+4],s=i<=10?-1:1
      const p=add(c.eye,[.081*s,0,.065]),q=add(c.eye,[.589*s,.044*Math.sign(c.target[1]-c.eye[1]),-.042])
      cam=slide(p,q,c.target,add(c.target,[s*.162,0,.013]),61,53)
   }else if(i===14){
      cam=slide([-15.71,56.96,23.91],[-14.941,56.96,23.514],[-6.6,71.71,20.58],[-6.22,74.28,20.24],70,64)
   }else if(i===15){
      cam=slide([-10.66,67.839,20.045],[-4.066,71.773,17.768],[-6.184,78.41,18.821],[-5.875,77.97,17.855],56,53)
   }else if(i===16){
      cam=slide([-6.96,75.074,17.514],[-6.584,76.191,17.373],[-6.,77.762,17.092],[-6.,77.772,17.172],48,44)
   }else if(i===17){
      cam=slide([-7.345,74.86,18.935],[-6.37,74.21,18.249],[-6.18,52.17,21.769],[-6.,53.51,22.67],65,69)
   }else{
      cam=slide([-6.,51.31,24.68],[-6.,47.67,25.623],[-6,71.15,21.995],[-6.,69.,23.493],68,69)
   }
   const focal=i===3||i===4||i===16||(i>=8&&i<=13)?cam.dist:0
   const fade=max(1.-smooth(0,1.11,t),1.-smooth(0,1.29,72-t))
   const gate=(i===2||i===6||i===15||i===18?1-smooth(0,.23,a):0)+(i===1||i===5||i===14||i===17?1-smooth(0,.13,d):0)
   const caption=smooth(.043,.387,a)*smooth(.037,.376,d)
   const play=(1-smooth(67.21,68.25,t)),clap=smooth(67.5,68.71,t)*(1.-smooth(70.89,71.99,t))
   return {cam,t,shot,index:i,gate,fade,seconds:t,duration:72,caption,opts:{...skyState(1,2),railT:t+32.,indoors:i>1,play,clap,focal,filmic:true}}
 }
 function frame(seconds=0,duration=90){
    if(duration===72)return hallFrame(seconds)
    const t=clamp(seconds,0,duration),list=schedule[duration]
    const shot=list.find(q=>t<q.end)||list.at(-1)
    const span=shot.end-shot.start,f=(t-shot.start)/span,u=.39*f+.61*smooth(0,1,f)
    let cam,rail=t,clock=t,gate=0,fade=0,interior=false,visits=[0,0],focal=0,whistle=0
    let s=shot.seasonState,l=HOUR_ID.indexOf(shot.light)
    const lens=(a,b,c=54)=>toCam(a,b,c)
    const move=(a,b,c,d,fov=54,to=fov,part=u)=>lens(lerp(a,b,part),lerp(c,d,part),mix(fov,to,part))
    const splice=(x,amount=.3)=>{gate=max(gate,1.-smooth(.015,amount,abs(f-x)*span))}
    if(shot.i===1){
      cam=lens(curve([[-78,-117,7.12],[-66,-115,12.94],[-49,-117,17.6],[-29,-124,27.8]],u),
               curve([[-53,-80,12.6],[-44,-73,15.8],[-18,-40,21.3],[3,16,27.62]],u),mix(54,51,u))
      rail=Transit.tAt(10)+t
    }else if(shot.i===2){
      rail=Transit.tAt(27)+f*8.1
      const r=Transit.train(rail),q=r.ENGINE.p
      cam=lens([mix(-33,21,u),-9.7-5.6*sin(u*PI),mix(36.52,51.4,u)],add(q,[-4.-4*u,0,2.76]),mix(53,41.2,u))
      whistle=smooth(.07,.11,f)*(1.-smooth(.28,.38,f))
    }else if(shot.i===3){
      interior=true
      rail=Transit.tAt(89)+f*10.
      splice(.412,.24);splice(.623,.19);splice(.806,.197)
      if(f<.412){
         let v=f/.412,r=Transit.train(rail).DINER
         cam=anchoredCamera(r,[mix(-2.15,1.15,v),-.043,2.7],lerp([4.58,.01,2.26],[3.1,1.029,2.229],v),mix(60,52,v))
         visits=[1.3+v*3.17,6.23]
      }else if(f<.623){
         const v=(f-.412)/.211
         cam=move([-26.91,-34.12,7.8],[-27.866,-33.48,7.8],[-29.32,-31.68,7.36],[-28.44,-30.92,7.44],59,53,v)
      }else if(f<.806){
         cam=move([16.72,-30.8,9.6],[17.28,-30.18,9.6],[18.64,-26.41,9.846],[19.11,-26.85,9.811],58,54,(f-.623)/.183)
      }else{
         cam=move([-38.51,-16.54,12.1],[-39.341,-16.32,12.1],[-41.51,-13.25,11.71],[-41.5,-12.13,11.831],61,55,(f-.806)/.194)
      }
    }else if(shot.i===4){
      rail=Transit.tAt(117)+u*8.
      interior=f>.295
      let q=clamp(f/.69),a=.416*q+.584*smooth(0,1,q)
      let p=curve([[55,-4.22,35.6],[55,-1.29,35.6],[55,.643,35.6],[55.01,3.04,35.6]],a)
      cam=lens(p,curve([[55,4.23,35.63],[55.1,5.36,35.78],[54.9,6.4,36.72],[53.2,9.66,40.87],[53.97,10.42,44.42]],f),mix(63,74,u))
      clock=t+16
    }else if(shot.i===5){
      splice(.4,.32)
      if(f<.4){
         cam=move([39.35,-3.77,27.64],[36.74,-3.32,27.25],[36.92,.141,26.56],[34.785,.8,26.72],58,63,f/.4)
      }else{
         interior=true
         const v=(f-.4)/.6
         cam=lens(curve([[-6,50.97,24.29],[-5.872,57.39,21.61],[-5.721,66.067,18.831],[-5.424,72.18,17.387]],v),
                  curve([[-6,70.771,24.625],[-6.,74.369,21.528],[-6.,77.733,18.061],[-6.,77.765,17.277]],v),mix(67,42,v))
      }
    }else if(shot.i===6){
      cam=move([-7.13,-159.4,2.04],[2.87,-135.6,.973],[.713,2,12.62],[1.38,-25,7.751],59,62,u)
      rail=Transit.tAt(29)+f*8.823
      clock=f*9.+5.
    }else if(shot.i===7){
      splice(.44,.263)
      clock=t-shot.start+16.24
      rail=Transit.tAt(27)+f*9.
      whistle=(1.-smooth(.27,.36,f))*smooth(0,.05,f)
      if(f<.44){
         let v=f/.44
         cam=move([-2.65,-47.7,6.64],[.03,-44.51,5.65],[-.58,-38.66,7.92],[0,-39.98,8.263],67,71,v)
      }else{
         let v=(f-.44)/.56
         cam=move([15.7,-76.28,12.8],[8.22,-107.2,18.72],[0,-34.4,17.2],[-2.,-8.64,24.53],64,56,v)
      }
    }else if(shot.i===8){
      splice(.617,.34)
      if(f<.617){
        let v=f/.617
        cam=lens(curve([[24.63,38.28,16.25],[25.12,43.22,17.702],[25.75,48.49,20.78],[26.349,52.53,21.07]],v),
                 curve([[32.81,64.7,23.91],[32.344,65.3,23.77],[32.12,65.74,22.144],[32.41,66.229,19.96]],v),mix(61,59,v))
      }else{
        let v=(f-.617)/.383
        clock=1.+3.85*v
        let boat=Transit.keel(clock)
        cam=move([32.42,-144.83,4.78],[31.78,-147.1,6.13],add(boat,[-5.54,.52,4.29]),add(boat,[-7.44,1.47,5.84]),53,56,v)
      }
    }else if(shot.i===9){
      splice(.54,.26)
      if(f<.54){
         interior=true
         cam=move([-57.47,-83.02,13.6],[-56.89,-81.983,13.6],[-57.16,-79.24,13.08],[-56.078,-79.699,13.25],57,53,f/.54)
      }else{
         cam=move([-36,-109,17.9],[-31,-115,16.88],[-58,-82,18.78],[-58,-82,16.21],47,45,(f-.54)/.46)
         clock=6.61+f*6.1
      }
    }else{
      cam=move([-10.2,-133.8,12.78],[-12.59,-172.4,23.64],[2.58,13.49,29.6],[2.4,8.8,24.5],54,56)
      clock=-5.63+f*6.25
      rail=Transit.tAt(24)+6*f
    }
    const a=t-shot.start,d=shot.end-t
    fade=max(shot===list[0]?1-smooth(0,.79,a):0,shot===list.at(-1)?1-smooth(0,.8,d):0)
    gate=max(gate,shot!==list[0]?1.-smooth(0,shot.i===3?.45:.324,a):0,shot!==list.at(-1)?1.-smooth(0,.183,d):0)
    const caption=smooth(.24,.764,a)*(1.-smooth(span-.66,span-.162,a))
    return {cam,t:clock,shot,index:shot.i,gate,fade,seconds:t,duration,caption,opts:{...skyState(s,l),railT:rail,indoors:interior,filmic:true,focal,visits,whistle}}
 }
 const cruises=[
    {name:'极光石桥伴飞',about:'与极夜号并肩，掠过雪桥。',time:25},
    {name:'蓝冰穿拱回旋',about:'从桥下钻过蓝冰门，沿冰脊爬升。',time:43},
    {name:'冰镜贴面滑行',about:'在两条光河之间，贴着冰面滑行。',time:31}
 ]
 function flight(i,t){
   let d=cruises[i].time,u=wrap(t,d)/d,a=2*PI*u,cam,rail=t
   if(i===0){
     rail=Transit.tAt(7)+u*24.
     const r=Transit.train(rail)
     let p=rigidPoint(r.ENGINE,[6+7.6*cos(a+.86),-14.48-6.81*sin(a)**2,5.66+4.74*sin(a+.615)])
     let q=lerp(r.ENGINE.p,r.DINER.p,.281)
     cam=toCam(p,eyes(q,2.52),55)
   }else if(i===1){
     const points=[[0,-109,21],[3,-55,23],[7,-12,25],[8.57,14,25.2],[4,34,42.5],[0,55,54.5],[0,82,56.7],[-6,92,74],[-19,84,96],[-4,52,104],[17,19,96],[28,-40,63],[18,-91,38]]
     const p=curve(points,u,true),n=curve(points,wrap(u+.069,1),true)
     cam=toCam(p,n,66)
   }else{
     let p=[-2+50.5*sin(a),-124.6-26.05*cos(a),2.62+1.24*cos(a*2.)+.57*sin(a)]
     cam=toCam(p,[.29*sin(a)*21,-8.,9.61+8.35*sin(a*.0+2*a)],63)
   }
   return {cam,railT:rail}
 }
 return {frame,flight,schedule,cruises}
})()

const Destinations=[
 ['南港栈桥','码头候船',[11.89,-87.91,1.5],[2.74,-28,14.77]],
 ['炉火街','烘焙店门前',[-24.71,-39,6.2],[-28.43,-34.52,8.69]],
 ['峡湾主站','等车或找司机',[-59.28,22.95,45.113],[-56.47,21.19,46.52]],
 ['冰雕广场','冰鹿与星灯',[.18,-44.18,4.0],[.09,-37.42,7.28]],
 ['北桥雪径','从五孔桥下穿行',[5.62,4.41,11.163],[9.07,16.76,15.63]],
 ['露天热泉','杉木亭',[38.55,-3.4,26],[36,1,26.54]],
 ['圆顶村','二号屋入口',[55,-3,34],[55.,4.,36.33]],
 ['东林观景塔','登顶望冰拱',[93.6,5.6,58],[0,42,55.2]],
 ['冰川拱门','水晶宫正门外',[0,38,14],[-6,44,24.5]],
 ['春融浅滩','融石和蓝瀑',[24,58.69,14],[32.72,65.91,21.1]],
 ['南湾灯塔','旋梯入口',[-58,-76.5,3.5],[-57.51,-80.6,5.52]],
 ['冰镜湾心','沿冰面滑行',[0,-135,.034],[0,-8,14.62]],
 ['灯塔暖阁','环窗海图桌',[-57.25,-82.93,12],[-57,-78.91,13.17]],
 ['转车台','远行站牌',[-49.35,19.39,45.113],[-48.79,18.01,46.96]],
 ['水晶宫音乐厅','管风琴背后的谱箱',Palace.at([-2.477,39.258,1.02]),Palace.speakers.scoreIce],
 ['东坡接山道','雪山热泉山脚',[27,-10,12],[31,-8,14.84]],
 ['镇西登站山路','沿山灯上主站',[-51,-8,12],[-51,-2,15.85]],
 ['蓝冰排练厅','融水以东的旧冰洞',[50.24,55.51,14],[51.65,66.1,18.84]],
 ['水晶宫南看台','沿环廊看向舞台',Palace.cameras[7].p,Palace.cameras[7].target]
].map(([name,about,p,target],id)=>({name,about,p,target,id}))
const Views=[
 ['冰湾远眺',[-13,-170,21],[3,8,24],56],
 ['贴冰看极光',[-8,-149,1.26],[0,-20,13.42],60],
 ['暮色雪桥',[0,-15.87,41.34],[-2,15,46.5],45],
 ['全港鸟瞰',[81,-167,116],[1,4,16],51],
 ['西礁灯影',[-41,-119,10],[-57,-81,16],53],
 ['穹顶村',[45,-42,48],[64,2,34],47],
 ['春融蓝瀑',[19,50,15.73],[33,65,21.43],73],
 ['北岸看雪山',[-23,-77,29],[2,44,46],55],
 ['冰拱下的水晶宫',[-6,16.69,23.68],[-6,49.13,28.44],70],
 ['水晶宫穹顶全景',[-6,47.66,25.63],[-6,69,23.54],69],
 ['六重奏全景',[-2.11,66.12,19.98],[-5.96,78.85,17.54],41.7],
 ['雪桥中轴',[3.29,-87.78,89.48],[1.916,8,23.78],58.89],
 ['南湾水色',[-7,-136,6.4],[-6,-35,14.8],46],
 ['桥拱下的主街',[-3,-11,19],[-5,46,29],51],
 ['南湾全景',[-6.52,-174.2,39.7],[-4,6.1,22.58],43],
 ['石桥转角',[19.62,8.9,18.72],[15.23,13.29,20.59],52],
 ['炉火街屋檐',[-24,-62.3,17.1],[-21,-13,12.9],43]
].map(([name,eye,target,fov],id)=>({name,eye,target,fov,id}))
const Keepsakes=[
 ['E1',[-28.42,-32.27,7.32],6],['E1',[-29.53,-32.12,7.115],6],['DINER',[2.25,-.797,1.915],1],
 ['E3',[39.58,-4.67,27.01],4],['E1',[20.733,-28.62,9.46],5],['E1',[-41.034,-13.32,11.361],3]
]
function lookup(id){
 for(const [zone,val]of Object.entries(land))if(val.anchors?.[id])return [zone,val.anchors[id]]
}
const Finds=Array.from({length:10},(_,i)=>lookup('ticket'+('0'+(i+1)).slice(-2)))
const Scores=[lookup('scoreIce'),lookup('score02'),lookup('scoreIII')]
const scenicStops=[
 ['view',1,1],['roof',1,0],['seat',2,0],['room',0,1],['room',4,1],['hall',7,1],['place',3,2],['place',9,3]
]
const Firepits=[[-29.6,-29.6,7.48],[-41,-11.9,11.53],[57.7,2.51,34.87],[-56.2,-79.56,12.8]]
function closestTo(p,targets){
 let d=Infinity,result=null
 for(let q of targets){let v=distance(p,q);if(v<d){d=v;result=q}}
 return result
}
function createPort(graphics,send){
 const story=WarmTicket.create(meta.world),memory=story.state
 const sound=PortSound.create(),effects={wind:false,effects:false,music:false}
 const V={mode:'view',name:Views[0].name,time:0,rail:0,paused:false,miles:0,room:-1,ground:'wood',speed:0,
    view:0,season:memory.seasonState,light:typeof memory.light==='number'?memory.light:max(0,HOUR_ID.indexOf(memory.light)),
    palette:typeof memory.palette==='number'?memory.palette:max(0,SWATCH_ID.indexOf(memory.palette)),filmic:memory.filmic,
    quality:0,hud:true,life:lifeState(),roof:-1,seat:-1,hand:false,ar:1.78,tourLength:90,
    keys:new Set(),stick:[0,0],veer:[0,0],lift:0,gamerun:false,hint:'',greet:null,current:null,
    lock:null,home:null,cinema:null,book:null,directions:null,opener:0,stepHeight:0,skating:false,aim:'',auto:true,chair:-1,hall:-1}
 let previous=null,scoreKey='',lastChuff=-11,lastFire=-5,musicTime=0
 const groundMode=()=>V.mode==='walk'||V.mode==='car'
 const localMode=()=>V.mode==='car'||V.mode==='seat'||V.mode==='roof'&&V.roof===11||V.mode==='bell'
 const frozen=()=>V.season===1||V.season===2
 const ice=()=>frozen()&&V.ground==='ice'&&V.feet?.[2]<.37
 const railway=()=>Transit.train(V.rail)
 function vehicles(){
   let r=railway()
   r.BOAT=Transit.boat(V.time,+frozen())
   return r
 }
 const report=(message,kind='note',extra)=>send({kind,message,extra})
 let cueNumber=0
 function score(force=false){
   const cue=++cueNumber
   const film=V.mode==='film',hall=!film&&V.room===2,key=film?'film'+V.tourLength:hall?'palace':'free',len=film?V.tourLength:hall?72:90
   const x=Object.values(memory.story.scores).filter(Boolean).length
   const level=film?.512:V.mode==='car'||V.mode==='seat'?.207+.051*x:V.room===2?.503:.197
   if(force||scoreKey!==key){sound.stopScore();scoreKey=key;musicTime=film?V.tourClock:0;if(hall)V.musicStart=V.time}
   if(!effects.music||!meta.music)return
   if(film&&V.tourHold){sound.stopScore();return}
   if(meta.online){
      window.loadHarbourScore(len).then(song=>{
         if(cue===cueNumber&&effects.music&&(!film||!V.tourHold))
            sound.score(song,{loop:!film,level,start:film?V.tourClock:hall?wrap(V.time-(V.musicStart??V.time),72):musicTime})
      }).catch(()=>{if(cue===cueNumber)report('配乐没有载入。可以重新打开声音再试。')})
   }else sound.score(meta.music[len],{loop:!film,level,start:musicTime})
 }
 function audio(k,flag){
   effects[k]=flag
   if(flag)sound.unlock().then(ok=>{if(!ok)report('浏览器暂时无法播放声音，请再点一次声音开关。')})
   sound.set(effects)
   if(k==='music'&&flag)score(true)
 }
 function weather(s,l,p,announce=true){
   V.from=conditions()
   V.shift=V.time
   if(s!=null){V.season=s;memory.seasonState=s}
   if(l==null&&s!=null)l=[0,2,2,1][s]
   if(l!=null){V.light=l;memory.light=HOUR_ID[l]}
   if(p!=null){V.palette=p;memory.palette=SWATCH_ID[p]}
   memory.filmic=V.filmic
   story.save()
   if(V.mode==='walk'&&V.feet[2]<.36&&!frozen())go('place',0,true)
   if(announce)report([WEATHER[V.season],HOURS[V.light],SWATCHES[V.palette]].join('　·　'))
 }
 function conditions(){
    const to={...skyState(V.season,V.light,V.palette),filmic:V.filmic}
    if(V.from&&V.time-V.shift<1.59)return auroraBlend(V.from,to,smooth(0,1.59,V.time-V.shift))
    return to
 }
 function setCamera(c,anchor=false){
   V.cam=c;V.yaw=c.yaw;V.pitch=c.pitch;V.fov=c.fov
   const eye=basis(c).eye
   if(!anchor)V.eye=eye
 }
 function clear(mode){
    let old=V.mode
    Object.assign(V,{mode,hand:false,detail:-1,detailHome:null,directions:null,cinema:null,ground:'wood',speed:0,roof:-1,room:-1,seat:-1,chair:-1,hall:-1,
      lock:null,life:lifeState(),skating:false,greet:null,velocity:[0,0,0],hint:'',stick:[0,0],lift:0,
      veer:[0,0],gamerun:false,opener:V.time,miles:0,stepHeight:0,roll:0,surface:null,auto:true,paused:false})
    V.keys.clear()
    if(old==='film'&&mode!=='film')score(true)
 }
 function place(p,target,fov=64,name=''){
    clear('walk')
    let h=Passage.floor(p,V.season,.43)||Passage.landNear(p,V.season)
    Object.assign(V,{feet:h.p,ground:h.ground,room:h.room,name:name||h.label||'雪国漫步'})
    setCamera(toCam(eyes(h.p),target,fov))
    V.home=[...V.feet]
 }
 function inside(q=[0,0,1.1],target=[5.72,.06,2.15],fov=65){
    clear('car')
    Object.assign(V,{feet:q,room:1,name:RoomList[1].name,ground:'car'})
    setCamera(toCam(eyes(q),target,fov),true)
 }
 function where(q=vehicles()){
   if(V.mode==='car'||V.mode==='seat')return rigidPoint(q.DINER,V.feet)
   if(V.mode==='walk'||V.mode==='concert')return V.feet
   if(V.mode==='roof'){
     const k=Landings[V.roof]
     return q[k.owner]?rigidPoint(q[k.owner],k.p):k.p
   }
   return eyes(basis(camera(q)).eye,-1.6)
 }
 function go(k,i=0,silent=false){
    i=Number(i)
    if(k==='place'){
       const a=Destinations[i]
       if(i===11&&!frozen())weather(1,2,null,false)
       if(i===9&&V.season!==3)weather(3,null,null,false)
       place(a.p,a.target,65,a.name)
    }else if(k==='room'){
       const q=RoomList[i]
       if(i===1)inside()
       else place(q.p,q.target,q.fov,q.name)
       V.room=i
    }else if(k==='hall'){
       const q=Palace.cameras[i]||Palace.cameras[0]
       place(q.p,q.target,q.fov,q.name)
       V.hall=q.id
    }else if(k==='detail'){
       const d=Palace.H.salons?.[i]
       if(!d)return
       let home=V.detailHome
       if(!home&&V.mode==='walk'&&V.room===2&&Palace.roomAt(Palace.local(V.feet))===d.room)
          home={p:[...V.feet],fov:V.fov,yaw:V.yaw,pitch:V.pitch,name:V.name,hall:V.hall}
       const q=Palace.cameras[12+d.room]
       place(eyes(Palace.at(d.eye),-1.6),Palace.at(d.point),d.fov,q.name)
       V.hall=q.id;V.detail=i;V.detailHome=home
    }else if(k==='backdetail'){
       const d=Palace.H.salons?.[V.detail]
       if(!d)return
       let h=V.detailHome
       if(!h)return go('hall',12+d.room,true)
       place(h.p,Palace.at(d.point),h.fov,h.name)
       Object.assign(V,{yaw:h.yaw,pitch:h.pitch,hall:h.hall})
    }else if(k==='sit'){
       let q=Palace.seats[i]
       if(!q?.free){report('这里已经有人了。请选一张空椅。');return}
       clear('concert')
       Object.assign(V,{feet:q.exit,eye:q.eye,room:2,ground:'wood',chair:i,name:q.title})
       let aim=Palace.at([0,33.82,q.group==='池座'?3.56:3.237])
       setCamera(toCam(q.eye,aim,q.group==='池座'?52:59))
    }else if(k==='rise'){
       if(V.mode!=='concert')return
       let q=Palace.seats[V.chair]
       place(q.exit,Palace.at([0,33.82,3.66]),66,q.group+'过道')
    }else if(k==='station'){
       V.rail=Transit.stationTime(i)
       const st=Stops[i]
       place(st.stand,eyes(st.center,2.11),66,st.name)
    }else if(k==='roof'){
       clear('roof');V.roof=i;V.name=Landings[i].name
       if(i===1)V.rail=Transit.tAt(35.87)
       if(i===6)weather(2,null,null,false)
       const c=roofPose(i,vehicles())
       const local=i===11?toCam([-1.33,-.12,5.14],[11,0,3.49],65):c
       setCamera(local,i===11)
       if(story.can('roof',i))report(story.act('roof',i))
    }else if(k==='seat'){
       clear('seat')
       const a=land.DINER.cameras[i]
       Object.assign(V,{ground:'car',name:a.name,room:1,seat:i,feet:eyes(a.eye,-1.6)})
       setCamera(toCam(a.eye,a.target,a.fov),true)
    }else if(k==='bell'){
       clear('bell');V.name='极夜号铜钟'
       setCamera(toCam([2.913,-2.91,4.971],[2.26,0,3.977],53),true)
    }else if(k==='view'){
       clear('view');V.view=i
       const v=Views[i]
       if(i===1&&!frozen())weather(1,2,null,false)
       if((i===12||i===15)&&frozen())weather(0,0,null,false)
       if(i===6)weather(3,null,null,false)
       if(i===0||i===2)V.rail=0
       if(i===0){V.time=0;V.from=null;V.chime=-30;V.ending=-60;V.opener=0}
       V.name=v.name
       setCamera(toCam(v.eye,v.target,v.fov))
    }else if(k==='cruise'){
       clear('cruise')
       if(i===2)weather(1,2,null,false)
       V.cruise=i;V.elapsed=0;V.name=GlacierTour.cruises[i].name
       V.rail=GlacierTour.flight(i,0).railT
       V.fov=60
    }else if(k==='film'){
       clear('film')
       V.tourLength=[60,72,90].includes(i)?i:90;V.tourClock=0;V.tourHold=false;V.name=i===72?'霜窗舞曲':'极光驶过雪桥'
       V.lastShot=-1;V.hud=true;score(true)
    }else if(k==='fly'){
       const c=camera(vehicles())
       clear('fly');V.name='自由飞行'
       setCamera(c)
    }else if(k==='land'){
       const r=vehicles(),b=basis(camera(r))
       let p=eyes(b.eye,-1.6)
       let d=5.6,n=-1
       Landings.forEach(({p:z,owner},j)=>{
         let x=distance(p,r[owner]?rigidPoint(r[owner],z):z)
         if(x<d){d=x;n=j}
       })
       if(n>=0&&V.roof!==n)return go('roof',n)
       let q=invPoint(r.DINER,p)
       if(abs(q[0])<6.6&&abs(q[1])<1.61&&q[2]>-.1&&q[2]<3.7)return go('room',1)
       const h=Passage.landNear(p,V.season)
       place(h.p,add(eyes(h.p),b.front),64,h.label)
    }else return
    score()
    if(!silent&&k!=='roof'&&k!=='film')report(V.name,'arrive')
 }
 function camera(r){
   if(V.mode==='view'){
      const c=V.cam
      const a=V.auto&&V.view===0?sin((V.time-V.opener)*.075)*.018:0
      const f=V.ar<1.3?min(100,c.fov+max(0,1.32-V.ar)*43.):c.fov
      return {...c,yaw:c.yaw+a,fov:f}
   }
   if(V.mode==='cruise')return GlacierTour.flight(V.cruise,V.elapsed).cam
   if(V.mode==='film')return V.cinema?.cam||GlacierTour.frame(V.tourClock,V.tourLength).cam
   let v=V.mode==='fly'||V.mode==='concert'?V.eye:V.mode==='roof'?(V.roof===11?[-1.33,-.12,5.14]:basis(roofPose(V.roof,r)).eye):
        V.mode==='bell'?[2.913,-2.91,4.971]:eyes(V.feet,1.6+V.stepHeight)
   let a=V.yaw,h=V.pitch
   const d=[cos(h)*sin(a),cos(h)*cos(a),-sin(h)]
   if(localMode())return anchoredCamera(V.mode==='bell'?r.ENGINE:r.DINER,v,add(v,d),V.fov)
   const angle=V.detail>=0?min(89,2*Math.atan(tan(V.fov*rad*.5)*clamp(.852/(V.ar||1.62),1,2.18))/rad):V.fov
   return toCam(v,add(v,d),angle)
 }
 function turn(dx,dy){
   if(V.mode==='film')return
   if(V.mode==='cruise')go('fly',0,true)
   V.auto=false;V.hand=true
   if(V.mode==='view'){V.cam.yaw-=dx;V.cam.pitch=clamp(V.cam.pitch+dy,-.11,1.497)}
   else {V.yaw+=dx;V.pitch=clamp(V.pitch+dy,-1.53,1.53)}
 }
 function zoom(amount){
   if(V.mode==='film'||V.mode==='cruise')return
   if(V.mode==='view')V.cam.dist=clamp(V.cam.dist*Math.exp(amount),6,308)
   else V.fov=clamp(V.fov*Math.exp(amount),23,95)
 }
 function moment(){
    if(V.mode==='film'){V.tourHold=!V.tourHold;score(true);return}
    V.paused=!V.paused
 }
 function seek(t){
   V.tourClock=clamp(t,0,V.tourLength)
   score(true)
 }
 function guided(k,i){
   const end=k==='room'?RoomList[i]:k==='hall'?Palace.cameras[i]:Destinations[i]
   if(V.detail>=0){V.detail=-1;V.detailHome=null;V.fov=65}
   if(k==='room'&&i===1)return board(0)
   if(V.mode==='concert')go('rise',0,true)
   if(k==='hall'&&V.room!==2)go('place',8,true)
   if(V.mode!=='walk')go('place',0,true)
   let d=Passage.route(V.feet,end.p)
   if(!d||d.arrival>3.51||d.start>8.9){report('从这里没有直通的步道，可以用地点册直接前往。');return}
   let list=d.points
   if(d.start>.04)list.unshift(V.feet)
   if(d.arrival>.04)list.push(end.p)
   let arc=[0]
   for(let n=1;n<list.length;n++)arc.push(arc.at(-1)+distance(list[n],list[n-1]))
   V.directions={list,arc,progress:0,L:arc.at(-1),end,k,i};V.auto=true;V.hand=false
   V.paused=false
   report('沿步道去'+end.name+'，移动可随时停下。')
 }
 function follow(dt){
   const a=V.directions
   if(!a)return
   const {arc,list,L}=a
   let pos=t=>{
      let j=max(0,arc.findLastIndex(s=>s<=t))
      if(j===list.length-1)return list[j]
      return lerp(list[j],list[j+1],clamp((t-arc[j])/max(.0001,arc[j+1]-arc[j])))
   }
   const speed=V.gamerun||V.keys.has('ShiftLeft')||V.keys.has('ShiftRight')?3.36:1.62
   const walk=dt*speed
   a.progress+=walk
   if(a.progress>=L){go(a.k,a.i);return}
   const p=pos(a.progress),q=pos(a.progress+1.47)
   const h=Passage.floor(p,V.season,.391)
   V.feet=h?.p||p;V.ground=h?.ground||'wood';V.room=h?.room??-1
   V.name=V.room===2&&h?.label?h.label:V.room>=0?RoomList[V.room].name:h?.label||'雪国漫步'
   V.miles+=walk;V.speed=speed
   if(!V.hand){
      const rot=1.-Math.exp(-dt*5.35)
      V.yaw=mix(V.yaw,nearAngle(V.yaw,lookYaw(p,q)),rot)
      V.pitch=mix(V.pitch,.066-.325*atan2(q[2]-p[2],max(.01,length2(p,q))),rot)
   }
 }
 function board(i){
   let r=railway()
   const there=V.mode==='walk'?Passage.station(V.feet,.64):null
   if(i==null)i=there?.i??0
   const st=Stops[i]
   V.directions=null;V.paused=false
   if(!r.state.waiting||r.state.i!==i||r.state.u> -3.64||r.state.door<.63)V.rail=Transit.stationTime(i)
   if(!there||there.i!==i||distance(V.feet,st.stand)>3.3)go('station',i,true)
   r=railway()
   const q=invPoint(r.DINER,V.feet)
   V.lock={kind:'board',u:0,span:2.46,start:q,i,side:st.side}
   V.auto=true
 }
 function leave(){
   if(V.mode!=='car'&&V.mode!=='seat')return
   const r=railway(),state=r.state
   if(!state.waiting||state.door<.56||state.u> -3.38){
      V.rail=Transit.stationTime((state.i+1)%4)
   }
   let next=railway(),st=next.state.stop
   if(V.mode==='seat')inside([clamp(V.feet[0],-5.51,4.7),0,1.1])
   V.lock={kind:'leave',u:0,span:2.61,start:[...V.feet],i:next.state.i,side:st.side}
   V.auto=true;V.paused=false
 }
 function crossDoor(dt,r){
   const a=V.lock,up=a.kind==='board'
   a.u+=dt
   const u=clamp(a.u/a.span),s=a.side
   let q=up?u<.355?lerp(a.start,[0,2.32*s,1.1],smooth(0,.355,u)):lerp([0,2.32*s,1.1],[0,0,1.1],smooth(.355,.94,u)):
      u<.453?lerp(a.start,[0,0,1.1],smooth(0,.453,u)):lerp([0,0,1.1],[0,2.65*s,1.1],smooth(.453,.965,u))
   let target=up?lerp([0,-s,2.397],[5.8,0.,2.154],smooth(.71,1,u)):[0,4.6*s,2.234]
   let local=q[1]*s<1.584
   const st=Stops[a.i]
   V.feet=local?q:rigidPoint(r.DINER,q)
   V.ground=local?'car':'stone';V.room=local?1:-1;V.mode=local?'car':'walk'
   V.name=local?RoomList[1].name:st.name
   V.miles+=dt*1.3;V.speed=1.3
   const c=local?toCam(eyes(q),target,65):anchoredCamera(r.DINER,eyes(q),target,65)
   setCamera(c,local)
   if(u>=1){V.lock=null;V.speed=0;score();report(V.name,'arrive')}
 }
 function nudge(delta,r){
   const local=V.mode==='car',old=V.feet
   const probe=d=>Passage.threshold(add(old,d),local,r,V.season)
   let h=probe(delta)
   if(!h&&ice()){
      let p=add(old,delta)
      if(distance(p,r.BOAT.p)<5)delta=mul(delta,-.3)
   }
   if(!h){
      const x=probe([delta[0],0,0]),y=probe([0,delta[1],0])
      h=x&&y?abs(delta[0])>=abs(delta[1])?x:y:x||y
   }
   if(!h)return 0
   if(!h.local&&h.p[2]<.24&&distance(h.p,r.BOAT.p)<5.49&&distance(h.p,r.BOAT.p)<distance(old,r.BOAT.p))return 0
   if(Boolean(h.local)!==local){
      V.mode=local?'walk':'car'
      V.yaw+=local?-r.DINER.yaw:r.DINER.yaw
      V.velocity=rotation(V.velocity,local?r.DINER.yaw:-r.DINER.yaw)
      report(local?r.state.stop.name:'随极夜号出发','arrive')
      score()
   }
   V.feet=h.p;V.room=h.room;V.ground=h.ground
   V.name=h.room===2&&h.label?h.label:h.room>=0?RoomList[h.room].name:h.label||V.name
   return Boolean(h.local)!==local?hypot(...delta):distance(old,h.p)
 }
 function move(dt,r){
   const k=V.keys,h=code=>k.has(code)?1:0
   let f=h('KeyW')-h('KeyS')-V.stick[1],x=h('KeyD')-h('KeyA')+V.stick[0]
   let rise=h('KeyE')+h('Space')-h('KeyQ')-h('KeyC')+V.lift
   let dx=(h('ArrowRight')-h('ArrowLeft'))*1.59+V.veer[0],dy=(h('ArrowDown')-h('ArrowUp'))*1.23+V.veer[1]
   if(dx||dy)turn(dx*dt,dy*dt)
   const intent=abs(f)+abs(x)>.02
   if(intent&&V.detail>=0){V.detail=-1;V.detailHome=null;V.fov=65}
   if(intent&&V.directions){V.directions=null;report('停下脚步，继续自由漫游。')}
   if(V.directions){follow(dt);return}
   if(V.lock){crossDoor(dt,r);return}
   if(V.mode==='car'&&abs(V.feet[1])>1.206&&r.state.door<.625){
     V.feet[1]=clamp(V.feet[1],-1.196,1.196)
   }
   if(V.mode==='walk'&&!r.state.waiting){
      let st=Passage.station(V.feet,.56)
      if(st&&st.q[1]*st.s.side<1.834)V.feet=rigidPoint(st.s.frame,[st.q[0],1.848*st.s.side,0])
   }
   if((['roof','cruise','view','bell'].includes(V.mode)&&(intent||rise))||(['seat','concert'].includes(V.mode)&&intent)){
      const input={keys:new Set(k),stick:V.stick,lift:V.lift,veer:V.veer,gamerun:V.gamerun,life:V.life}
      if(V.mode==='seat')inside([clamp(V.feet[0],-5.5,4.7),0,1.1])
      else if(V.mode==='concert')go('rise',0,true)
      else go('fly',0,true)
      Object.assign(V,input)
   }
   const flying=V.mode==='fly'
   if(!flying&&!groundMode())return
   const skating=ice()&&V.skating
   const a=V.yaw,b=flying?V.pitch:0
   const run=V.gamerun||h('ShiftLeft')||h('ShiftRight')
   let v=flying?(run?31:10.89):skating?(run?8.6:5.22):run?3.36:1.62
   const dir=[cos(a)*x+sin(a)*cos(b)*f,-sin(a)*x+cos(a)*cos(b)*f,flying?rise-sin(b)*f:0]
   const vel=mul(dir,v/max(1,hypot(...dir)))
   V.velocity=lerp(V.velocity,vel,1.-Math.exp(-(skating?intent?2.1:1.12:flying?6.3:13.31)*dt))
   V.speed=hypot(...V.velocity)
   if(V.speed<.007){V.velocity=[0,0,0];V.stepHeight*=.78;return}
   let delta=mul(V.velocity,dt)
   if(flying){
      const p=add(V.eye,delta)
      V.eye=[clamp(p[0],-188,188),clamp(p[1],-204,167),clamp(p[2],.57,178)]
   }else{
      let count=max(1,Math.ceil(hypot(...delta)/.069)),size=mul(delta,1/count)
      let traveled=0.
      for(let i=0;i<count;i++)traveled+=nudge(size,r)
      V.miles+=traveled;V.speed=traveled/max(.001,dt)
      const step=skating?.002:.016
      V.stepHeight=mix(V.stepHeight,step*sin(9.12*V.miles)*smooth(0,1,V.speed),1.-Math.exp(-12.4*dt))
   }
 }
 function locations(b,r){
    if(V.detail>=0){
       const j=V.detail^1
       return [{act:'backdetail',title:'回到原处',i:0},{act:'detail',title:Palace.H.salons[j].label,i:j}]
    }
    if(V.mode==='concert')return [{act:'rise',title:'起身回到走道',i:0}]
    if(!groundMode()&&!['roof','seat','bell'].includes(V.mode))return []
    const list=[],push=(act,i,title,p,rad,rank=0)=>{
       if(!p)return
       const v=sub(p,b.eye),d=hypot(...v)
       if(d>rad)return
       const dotEye=dot(unit(v),b.front)
       const cost=rank+(1.-dotEye)*.834+d*.32
       list.push({act,i,title,p,d,cost,dotEye})
    }
    const insideCar=V.mode==='car'||V.mode==='seat'
    const canReach=([k,p])=>(k==='DINER')===insideCar?(k==='DINER'?rigidPoint(r.DINER,p):p):null
    if(!insideCar&&V.mode!=='bell')for(let i=0;i<meta.cast.length;i++){
       const q=residentAt(i,V.time,V.season)
       const p=eyes(q.p,i===8?.47:i===4?1.14:1.464)
       push('meet',i,(i===8?'轻唤':'问候')+' '+meta.world.residents[i].name,p,i===1?3.91:i===0?3.49:3.08,0)
    }
    for(let [i,a] of Finds.entries())if(story.can('ticket',i))push('ticket',i,'拾起「'+meta.world.tickets[i].name+'」',canReach(a),i===6?2.5:2.72,.045)
    for(let [i,a]of Keepsakes.entries())if(story.can('souvenir',i))push('souvenir',i,'收好'+meta.world.souvenirs[i].name,canReach(a),2.56,.434)
    for(let i of [0,2])if(!memory.story.scores[i===0?'ice':'aurora'])push('score',i,i===0?'取下冰后的谱页':'翻开旧航海箱',canReach(Scores[i]),2.53,-.267)
    let bell=rigidPoint(r.ENGINE,land.ENGINE.anchors.bell)
    push('bell',0,'敲响车头铜钟',bell,4.78,-.756)
    const st=Passage.station(where(r),.632)
    if(st&&!insideCar)push('board',st.i,r.state.i===st.i&&r.state.waiting?'走上极夜号':'等极夜号进站',eyes(st.s.door,1.08),8.5,.813)
    if(insideCar){
       push('leave',0,r.state.waiting?'从本站下车':'下一站下车',rigidPoint(r.DINER,[0,0,2.25]),1.59,.814)
       push('seat',2,'坐到窗边',rigidPoint(r.DINER,[1.58,-.795,2.323]),1.89,1.041)
       push('gramophone',0,'听留声机',rigidPoint(r.DINER,land.DINER.anchors.gramophone),2.71,.306)
       if(memory.story.ticketsFound.includes(9))push('note',9,'写下这一程',rigidPoint(r.DINER,Finds[9][1]),2.73,.114)
    }
    if(V.mode==='walk'&&V.room===2){
       let room=Palace.roomAt(Palace.local(V.feet))
       if(room>=0&&!V.directions&&Palace.H.salons){
         for(let j=room*2;j<room*2+2;j++){
            const detail=Palace.H.salons[j]
            if(detail)push('detail',j,detail.label,Palace.at(detail.point),9.8,-1)
         }
       }
       const limit=list.length
       for(let q of Palace.seats)if(q.free){
          const p=Palace.seatPoint(q)
          if(abs(b.eye[2]-p[2])<1.71)push('sit',q.id,'入座 · '+q.group,p,2.499,.494)
       }
       if(list.length>limit+1){
          let best=list.splice(limit).sort((a,b)=>a.cost-b.cost)[0];list.push(best)
       }
    }
    push('atlas',0,'看看转车牌',land.E2.anchors.atlas,3.15,.23)
    return list.sort((a,b)=>a.cost-b.cost)
 }
 function action(kind,i=0,value){
    if(kind==='board')return board(i)
    if(kind==='leave')return leave()
    if(kind==='performance'){
      audio('music',!effects.music)
      report(effects.music?'《霜窗舞曲》　·　冰拱下的六重奏':'已合上琴谱。')
      return
    }
    if(kind==='detail'||kind==='backdetail')return go(kind,i,true)
    if(kind==='sit'||kind==='rise')return go(kind,i)
    if(kind==='seat')return go('seat',i)
    if(kind==='atlas')return report('转车台','atlas')
    if(kind==='note'&&value==null)return report('','write')
    if(kind==='gramophone'){
       audio('music',!effects.music);report(effects.music?'唱针落在唱片上。':'唱针轻轻抬起。');return
    }
    let ok=story.can(kind,i,value),line=story.act(kind,i,value)
    if(!ok){report(line,'note');return}
    if(kind==='meet'){
       V.greet=i;V.greetAt=V.time
       if(i===8)sound.cue('fox',residentAt(i,V.time,V.season).p)
       else sound.cue('page',meta.cast[i].p)
       report(line,'dialog',i)
    }else if(kind==='bell'){
       V.ending=V.time;V.chime=V.time
       sound.cue('bell',rigidPoint(railway().ENGINE,land.ENGINE.anchors.bell))
       weather(2,2,null,false)
       V.hud=true
       report(line,'finale')
    }else{
       sound.cue(kind==='score'||kind==='gift'?'chime':'page',basis(camera(vehicles())).eye)
       report(line,kind,i)
    }
    score()
 }
 function visit(k,i){
    if(k==='meet'){
       if(i===8){
         const q=residentAt(i,V.time,V.season),p=q.p
         const a=Passage.landNear(add(p,rotation([0,-1.83,0],q.yaw)),V.season)
         place(a.p,eyes(p,.42),56,'霜团')
       }else if(i===0)go('place',2)
       else if(i===5)go('place',6)
       else if(i===7)place([11.91,-63.82,1.5],eyes(meta.cast[7].p,1.31),61,'南港栈桥')
       else{
          let room=[0,6,5,7,2,0,3][i]
          const q=meta.cast[i].p
          place([[0,0,0],[-28.35,-33.08,6.2],[18.33,-28.6,8],[-56.41,-81.99,12],Palace.at([.118,31.91,1.02]),[],[-42.42,-15.91,10.5]][i],eyes(q,i===4?1.09:1.379),54,meta.world.residents[i].zone)
          V.room=room
       }
    }else if(k==='ticket'){
       if(i===0)place([-62.59,23.37,45.113],Finds[i][1],56,'主站长椅')
       if(i===1)place([3.58,10.72,45.113],Finds[i][1],51,'桥东栏杆')
       if(i===2)inside([1.42,0,1.1],Finds[i][1],57)
       if(i===3)place([56.97,4.96,34],Finds[i][1],54,'圆顶床边')
       if(i===4)go('room',4)
       if(i===5)place([18.51,-27.41,8],Finds[i][1],61,'工坊矮柜')
       if(i===6)place(land.E0.floors.spiral[14],Finds[i][1],61,'旋梯小窗')
       if(i===7)place(Palace.at([-5.13,32.786,1.02]),Finds[i][1],53,'舞台 · 冰晶三角琴')
       if(i===8)place([24.61,59.77,14],Finds[i][1],58,'融水浅滩')
       if(i===9)inside([-5.21,.12,1.1],Finds[i][1],61)
    }else if(k==='score'){
       if(i===0)go('place',14)
       if(i===1)visit('meet',memory.story.carry?2:1)
       if(i===2)place([-56.31,-81.96,12],Scores[i][1],59,'航海箱')
    }else if(k==='souvenir'){
       if(i===2)visit('ticket',2)
       else if(i===4)place([19.04,-29.03,8],Keepsakes[i][1],55,'工坊木偶')
       else if(i===5)place([-40.28,-14.11,10.5],Keepsakes[i][1],65,'炉边一角')
       else if(i===1)place([-29.48,-33.57,6.2],Keepsakes[1][1],55,'烘焙店')
       else go('room',Keepsakes[i][2])
    }else if(k==='postcard'){
       const [key,j,s]=scenicStops[i]
       weather(s,null,null,false);go(key,j,true)
       if(i===1)V.rail=Transit.tAt(47)
       if(i===3){V.pitch=-.627;V.yaw=-.224}
       if(story.can(k,i))action(k,i)
       else report(meta.world.postcards[i].name,'arrive')
    }else go(k,i)
 }
 function next(){
   const q=memory.story
   if(!q.hasTicket)return visit('meet',0)
   if(!q.scores.hearth)return visit('score',1)
   if(!q.scores.ice)return visit('score',0)
   if(!q.scores.aurora){weather(1,2,null,false);return visit('score',2)}
   if(!q.whistleDone)return go('bell')
   if(!q.ticketsFound.includes(9))return visit('ticket',9)
   if(!q.note)return action('note',9)
   const n=Finds.findIndex((_,i)=>!q.ticketsFound.includes(i))
   if(n>=0)return visit('ticket',n)
   return go('view',0)
 }
 function frame(dt,draw=true){
   dt=clamp(dt,0,.164)
   if(V.mode==='film'){
      if(!V.tourHold)V.tourClock+=dt
      if(V.tourClock>=V.tourLength){
         const recital=V.tourLength===72
         if(recital)go('hall',7,true)
         else go('view',0,true)
         report((recital?'霜窗舞曲':'极光驶过雪桥')+'　·　导览结束')
      }
   }else if(!V.paused){
      V.time+=dt;V.rail+=dt
      if(V.mode==='cruise'){
         V.elapsed+=dt
         if(V.elapsed>=GlacierTour.cruises[V.cruise].time){
            V.elapsed=GlacierTour.cruises[V.cruise].time-.0001
            V.rail=GlacierTour.flight(V.cruise,V.elapsed).railT
            go('fly',0,true);report('已转入自由飞行。')
         }else V.rail=GlacierTour.flight(V.cruise,V.elapsed).railT
      }
   }
   if(V.greet!=null&&V.time-V.greetAt>5.62)V.greet=null
   let r=vehicles(),opt=conditions(),t=V.time,film=V.mode==='film'
   if(film){
      let q=GlacierTour.frame(V.tourClock,V.tourLength)
      opt={...q.opts,palette:V.palette};t=q.t;V.cinema=q
      r=Transit.train(opt.railT);r.BOAT=Transit.boat(t,opt.season[1]+opt.season[2])
      if(q.index!==V.lastShot){
         V.lastShot=q.index
         if(V.tourLength!==72&&q.index===7)sound.cue('bell',r.ENGINE.p)
         if(V.tourLength!==72&&q.index===3)sound.cue('page',r.DINER.p)
      }
   }else{
      if(V.mode==='walk'&&ice()&&distance(V.feet,r.BOAT.p)<4.9){
         const v=unit(sub(V.feet,r.BOAT.p));V.feet=add(r.BOAT.p,mul(v,5.1));V.feet[2]=seaLevel
      }
      move(dt,r)
      opt.indoors=V.room>=0&&V.room!==4
      opt.railT=V.rail
      opt.life=V.life;opt.greet=V.greet
      opt.pages=memory.story.scores
      const elapsed=V.time-(V.chime??-30)
      if(elapsed>.4&&elapsed<10.01){
         opt.whistle=1.-smooth(1.91,5.46,elapsed)
         if(elapsed>1.11&&elapsed<1.11+dt)sound.cue('whistle',r.ENGINE.p)
         if(elapsed>3.48&&elapsed<3.48+dt){
           go('view',2,true);V.light=2;V.season=2
           V.chime=V.time-elapsed
         }
      }
   }
   let cam=camera(r)
   const b=basis(cam),{eye,front}=b
   if(Palace.inHall(eye)){
      opt.indoors=true
      if(!film){
        let a=wrap(t-(V.musicStart??0),72)
        opt.clap=smooth(67.54,68.71,a)*(1.-smooth(70.86,71.99,a))
        opt.play=1-smooth(67.29,68.38,a)
      }
   }
   if(!film&&(V.room===2)!==(scoreKey==='palace'))score()
   if(!film)senseLife(V.life,t,eye,r)
   const sky=opt.season.indexOf(max(...opt.season)),sun=opt.light.indexOf(max(...opt.light))
   if((effects.music||effects.effects||effects.wind)&&dt>0){
      const hearth=closestTo(eye,[...Firepits,rigidPoint(r.DINER,land.DINER.anchors.fire)])
      sound.frame({dt,t,eye,front,train:r.ENGINE.p,boat:r.BOAT.p,speed:V.paused?0:r.state.v,door:r.state.door,waiting:r.state.waiting||V.paused,ground:V.ground,indoors:opt.indoors,
         season:sky,light:sun,fire:hearth,falls:sky===3?land.E4.anchors.cascade:null,step:V.miles,nearMusic:closestTo(eye,[Palace.speakers.organ,land.E4.anchors.organ,rigidPoint(r.DINER,land.DINER.anchors.gramophone)])})
      const train=r.state.s
      if((train>28&&train<30||opt.whistle>.55)&&abs(t-lastChuff)>4){lastChuff=t;sound.cue('whistle',r.ENGINE.p)}
      if(sky===2&&abs(t-lastFire)>1.23&&wrap(t-.86,1.178)<.16){lastFire=t;sound.cue('firework',[7,-30,23])}
   }
   if(V.quality===1)opt.scale=.82
   if(V.quality===2)opt.scale=min(1.79,sqrt(5420000/(innerWidth*innerHeight)))
   const near=film?[]:locations(b,r)
   const stats=draw?graphics.draw(cam,t,opt):{}
   V.current={cam,t,opts:opt,b,near,r,stats}
   return V.current
 }
 go('view',0,true)
 return {V,go,visit,where,turn,zoom,frame,weather,action,locations,audio,score,story,memory,effects,conditions,vehicles,board,leave,sound,seek,moment,next,guided}
}

// Angles in share links are in degrees. North faces +Y, positive tilt looks up.
function palaceWalkHash(link,pose,sky='-s1-l2-p0'){
  const bearing=((pose.yaw+180)%360+360)%360-180
  return '#'+link+sky+[bearing,pose.tilt,pose.field].map(x=>'~'+(+x.toFixed(3))).join('')
}
function readPalaceAngles(str,i){
  const m=/^(-?\d{1,3}(?:\.\d{1,4})?)~(-?\d{1,2}(?:\.\d{1,4})?)~(\d{1,3}(?:\.\d{1,4})?)$/.exec(str)
  if(!m||Math.abs(+m[1])>180||Math.abs(+m[2])>89.91||+m[3]<23||+m[3]>103)return null
  return {i,yaw:+m[1],tilt:+m[2],field:+m[3]}
}
function openPalacePanorama(host){
'use strict'
const D=document,root=host?.root||D,$=id=>root.getElementById(id)
const canvas=$('sphere'),doc=host?.stage||D.body,dialog=$('catalog')
const controller=new AbortController(),opts={signal:controller.signal}
const onGlobal=(type,fn)=>window.addEventListener(type,fn,opts)
const originalTitle=D.title
let disposed=false,originalSize,request=null,lastTarget=0,lastBack=false,initial=host?.initial
const pose=()=>({i:at,yaw,tilt,field,reverse})
const extract=id=>{const a=JSON.parse($(id).textContent);$(id).remove();return a}
const shots=host?.data.shots||extract('stations'),files=host?.data.files||extract('textures'),pi=Math.PI,r=pi/180
const remote=host?host.online:files[0].endsWith('.webp')
const url=v=>'data:image/webp;base64,'+v
const clip=(v,a,b)=>Math.max(a,Math.min(b,v)),pad=n=>String(n+1).padStart(2,'0')
let gl,program,texture,textureMax,uni={},serial=0,at=-1,yaw=0,tilt=0,field=70,width=1,height=1,spin=false,empty=true
let dirty=true,pressed=new Set(),raf=0,last=0,pointers=new Map(),links=[],warn,loading=false
const south=Math.max(0,shots.findIndex(a=>a.code==='H17'))
const decode=()=>{const i=parseInt(location.hash.slice(1),10)-1;return Number.isInteger(i)&&shots[i]?i:south}
function notify(s){
  $('message').hidden=false;$('message').textContent=s
  clearTimeout(warn);warn=setTimeout(()=>$('message').hidden=true,2000)
}
function initialise(){
  gl=host?.gl||canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false,powerPreference:'low-power'})
  if(!gl)throw Error('WebGL2')
  if(host){
    originalSize??=[gl.canvas.width,gl.canvas.height]
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.bindVertexArray(null)
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND)
    gl.activeTexture(gl.TEXTURE0+13)
  }
  const make=(type,body)=>{
    const shader=gl.createShader(type)
    gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+body);gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    return shader
  }
  const vert=make(gl.VERTEX_SHADER,'out vec2 xy;void main(){xy=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(xy,0.,1.);}')
  const frag=make(gl.FRAGMENT_SHADER,[
    'in vec2 xy;uniform sampler2D scene;uniform mat3 axes;out vec4 color;',
    'void main(){',
    ' vec3 d=normalize(axes*vec3(xy,1.));',
    ' vec2 st=vec2(.5+atan(d.x,d.y)*.15915494309,.5-asin(clamp(d.z,-1.,1.))*.31830988618);',
    ' vec2 u=dFdx(st),v=dFdy(st);u.x-=round(u.x);v.x-=round(v.x);',
    ' color=vec4(textureGrad(scene,st,u,v).rgb,1.);',
    '}'
  ].join('\n'))
  program=gl.createProgram()
  gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.deleteShader(vert);gl.deleteShader(frag)
  uni.axes=gl.getUniformLocation(program,'axes')
  gl.uniform1i(gl.getUniformLocation(program,'scene'),host?13:0)
  textureMax=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),((navigator.deviceMemory||8)<=3?4096:8192))
  texture=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,texture)
  for(const [key,val]of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,key,val)
  resize()
}
function setImage(image){
  if(image.width>textureMax){
     const tmp=D.createElement('canvas')
     tmp.width=textureMax;tmp.height=textureMax/2
     const ctx=tmp.getContext('2d')
     ctx.imageSmoothingQuality='high'
     ctx.drawImage(image,0,0,tmp.width,tmp.height)
     image=tmp
  }
  gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
  gl.generateMipmap(gl.TEXTURE_2D)
  const error=gl.getError()
  if(error)throw Error('WebGL '+error)
  empty=false
}
function redraw(){if(disposed)return;dirty=true;if(!raf)raf=requestAnimationFrame(render)}
function resize(){
  width=Math.max(1,canvas.clientWidth);height=Math.max(1,canvas.clientHeight)
  redraw()
}
function viewport(){
  const ratio=Math.min(devicePixelRatio||1,2.2,Math.sqrt(8690000/(width*height)))
  const w=Math.round(width*ratio),h=Math.round(height*ratio)
  if(gl.canvas.width!==w)gl.canvas.width=w
  if(gl.canvas.height!==h)gl.canvas.height=h
  gl.viewport(0,0,w,h)
}
function updateLinks(a,b,c){
  const live=[]
  for(let {el,v}of links){
    const dot=q=>v[0]*q[0]+v[1]*q[1]+v[2]*q[2],z=dot(c)
    let x=width*.5*(1+dot(a)/z),y=height*.5*(1-dot(b)/z)
    let valid=z>.1&&x>90&&x<width-90&&y>83&&y<height-(width<741&&height>550?215:152)
    if(valid)valid=!live.some(q=>Math.abs(q[0]-x)<154&&Math.abs(q[1]-y)<44)
    el.hidden=!valid
    if(valid){
      live.push([x,y]);el.style.left=x+'px';el.style.top=y+'px'
    }
  }
}
function render(now){
  raf=0
  const dt=Math.min(.07,Math.max(0,(now-last)/1e3));last=now
  if(disposed||dialog.open||D.hidden)return
  if(spin||pressed.size){
    const key=s=>pressed.has(s)?1:0
    yaw+=dt*((spin?3.65:0)+(key('ArrowRight')-key('ArrowLeft'))*48)
    tilt=clip(tilt+dt*(key('ArrowUp')-key('ArrowDown'))*41,-89.9,89.9)
    field=clip(field+dt*(key('Minus')-key('Equal'))*36,26,103)
    dirty=true
  }
  if(!empty&&dirty){
    viewport()
    updateWalk()
    const si=Math.sin(yaw*r),co=Math.cos(yaw*r),p=Math.sin(tilt*r),q=Math.cos(tilt*r)
    const f=Math.tan(field*r*.5),g=f*width/height
    const a=[co,-si,0],b=[-p*si,-p*co,q],c=[q*si,q*co,p]
    gl.uniformMatrix3fv(uni.axes,false,[...a.map(x=>x*g),...b.map(x=>x*f),...c])
    gl.drawArrays(gl.TRIANGLES,0,3)
    updateLinks(a.map(x=>x/g),b.map(x=>x/f),c)
    dirty=false
  }
  if(spin||pressed.size)raf=requestAnimationFrame(render)
}
function setSpin(on){
  spin=on;$('spin').setAttribute('aria-pressed',String(on))
  last=performance.now()
  redraw()
}
let reverse=false
function saveView(i,back){
  const hash='#'+(i+1)+(back?'-bridge':'')
  if(host){host.route(i,back);return}
  if(location.hash!==hash)try{history.replaceState(null,'',hash)}catch{}
}
function home(back=false){
  const a=shots[at];if(!a)return
  reverse=at===1&&back
  $('reverse').hidden=at!==1
  $('reverse').textContent=reverse?'转向乐台':'回看雪桥'
  $('reverse').setAttribute('aria-pressed',String(reverse))
  $('note').textContent=reverse?'穿过前厅的门廊，望向雪桥中央的大拱和山下的街灯。':a.short
  const wide=clip((width/height-1)/.65,0,1)
  yaw=reverse?171+wide*8.5:a.yaw
  tilt=reverse?(height>width?11:18):a.tilt
  field=clip((reverse?77-7*wide:a.fov)+Math.max(0,1.24-width/height)*18,42,96)
  redraw()
}
function clear(flag=null){
   doc.classList.toggle('clear',flag==null?!doc.classList.contains('clear'):flag)
}
function updateWalk(){
  if(at<0)return
  const shot=shots[at],link=palaceWalkHash(shot.link,pose(),host?.sky)
  const target=host?link:'00_冰川琉璃港.html'+link
  if($('enter').getAttribute('href')!==target)$('enter').setAttribute('href',target)
  if(host||remote){
    const n=(at+1)+(reverse?'-bridge':'')
    const base=host?(host.online?'tour/':'00_水晶宫全景.html'):'00_冰川琉璃港.html'
    const view=base+palaceWalkHash((host?'':'pano-')+n,pose(),'')
    if($('overview').getAttribute('href')!==view)$('overview').setAttribute('href',view)
  }
}
function activate(i,back){
  const a=shots[i]
  at=i;home(back)
  if(initial&&initial.i===i){
     yaw=initial.yaw;tilt=initial.tilt;field=initial.field
  }
  initial=null
  $('name').textContent=a.title
  $('counter').textContent=pad(i)+' / '+shots.length
  $('zone').textContent=a.zone
  $('enter').textContent=a.link==='view-8'?'在此飞行　→':'在此漫游　→'
  updateWalk()
  document.title=a.title+'　·　水晶宫全景'
  const labels=root.querySelectorAll('[data-index]')
  labels.forEach(n=>n.setAttribute('aria-current',String(+n.dataset.index===i)))
  links=[];$('places').replaceChildren()
  for(let j of a.next){
    const b=shots[j],u=b.pos.map((v,k)=>v-a.pos[k])
    if(a.code>='H22'||Math.abs(u[2])>3.1||Math.hypot(...u)>28)continue
    const el=D.createElement('button')
    el.textContent=b.title
    el.hidden=true;el.tabIndex=-1;el.onclick=()=>go(j)
    u[2]-=Math.min(Math.hypot(...u)*.241,2.6)
    links.push({el,v:u});$('places').append(el)
  }
  doc.dataset.ready=String(i+1)
}
async function go(k,first=false,back=false){
  if(disposed)return
  let i=(k+shots.length)%shots.length
  if(dialog.open)dialog.close()
  back=Boolean(i===1&&back)
  lastTarget=i;lastBack=back
  if(back||reverse)setSpin(false)
  clear(false)
  if(!first&&at===i&&!loading&&!empty){
    $('failure').hidden=true;delete doc.dataset.error;home(back);saveView(i,back);updateWalk();return
  }
  const stamp=++serial
  loading=true
  if(request)request.removeAttribute('src')
  delete doc.dataset.error
  $('enter').setAttribute('aria-disabled','true')
  $('failure').hidden=true
  doc.classList.add('busy')
  const waiting=setTimeout(()=>{if(stamp===serial&&loading)$('loading').hidden=false},240)
  try{
     const im=request=new Image()
     im.src=remote?files[i]:url(files[i])
     await im.decode()
     if(stamp!==serial)return
     setImage(im);activate(i,back);saveView(i,back)
     if(window.createImageBitmap)im.removeAttribute('src')
     $('failure').hidden=true
     delete doc.dataset.error
     redraw()
  }catch(error){
     if(stamp===serial){
       if(error.message==='WebGL '+gl.OUT_OF_MEMORY)textureMax=Math.min(4096,textureMax/2)
       failed(error)
     }
  }finally{
    clearTimeout(waiting)
    if(stamp===serial){
       loading=false;request=null
       $('enter').setAttribute('aria-disabled',String(at<0||empty))
       $('loading').hidden=true
       requestAnimationFrame(()=>doc.classList.remove('busy'))
    }
  }
}
function failed(error){
  doc.dataset.error=error.message
  $('loading').hidden=true
  clear(false)
  $('failure').hidden=false
  $('retry').hidden=!program||!texture
}
function move(dx,dy){
  const sensitivity=field/Math.max(height,1)
  yaw-=dx*sensitivity;tilt=clip(tilt+dy*sensitivity,-89.9,89.9)
  redraw()
}
function scale(factor){field=clip(field*factor,26,103);redraw()}
function split(){const [a,b]=[...pointers.values()];return b?Math.max(4,Math.hypot(a.x-b.x,a.y-b.y)):0}
function unstick(){
  canvas.classList.remove('panning')
  pointers.clear();pressed.clear()
}
canvas.onpointerdown=e=>{
  if(e.button!==0)return
  setSpin(false)
  canvas.focus({preventScroll:true})
  canvas.setPointerCapture(e.pointerId)
  canvas.classList.add('panning')
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,travel:0})
  if(pointers.size>1)for(let x of pointers.values())x.travel=100
}
canvas.onpointermove=e=>{
  const p=pointers.get(e.pointerId)
  if(!p)return
  const dx=e.clientX-p.x,dy=e.clientY-p.y,before=split()
  p.x=e.clientX;p.y=e.clientY;p.travel+=Math.hypot(dx,dy)
  if(pointers.size===1)move(dx,dy)
  else if(pointers.size===2)scale(before/split())
}
canvas.onpointerup=e=>{
  const p=pointers.get(e.pointerId)
  if(p&&pointers.size===1&&p.travel<6)clear()
  pointers.delete(e.pointerId)
  if(!pointers.size)canvas.classList.remove('panning')
}
canvas.onpointercancel=unstick
canvas.addEventListener('wheel',e=>{
  e.preventDefault();setSpin(false)
  scale(Math.exp(clip(e.deltaY*(e.deltaMode? .04:.0011),-.252,.252)))
},{passive:false})
$('retry').onclick=()=>go(lastTarget,true,lastBack)
$('enter').onclick=e=>{
  if(loading||empty||at<0){e.preventDefault();return}
  updateWalk()
  if(host&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();host.walk(pose())}
}
if(host){
  $('logo').title='回到'+host.origin+' · Esc'
  $('returnText').textContent=host.fromShare?'冰港全城':'返回原位'
  for(const id of ['logo','leave']){
    $(id).setAttribute('href',host.backURL)
    $(id).onclick=e=>{e.preventDefault();host.back()}
  }
  $('overview').textContent='独立全景　↗'
  $('overview').target='_blank';$('overview').rel='noopener'
  $('player').src=host.score
  canvas.focus({preventScroll:true})
 }else{
  initial=readPalaceAngles(location.hash.split('~').slice(1).join('~'),decode())
  if(remote)$('overview').textContent='在冰港中打开　↗'
  $('enter').setAttribute('href','00_冰川琉璃港.html#'+shots[decode()].link+'-s1-l2-p0')
}
$('spin').onclick=()=>setSpin(!spin)
$('previous').onclick=()=>go(at-1)
$('next').onclick=()=>go(at+1)
$('reset').onclick=()=>{if(at<0||loading)return;setSpin(false);saveView(at,false);home()}
$('reverse').onclick=()=>go(1,false,!reverse)
$('muteui').onclick=()=>{clear(true);canvas.focus({preventScroll:true})}
$('score').onclick=async()=>{
  const player=$('player')
  player.volume=.40
  if(!player.paused)player.pause()
  else try{await player.play()}catch{notify('无法播放，点按后重试。')}
}
for(let evt of ['playing','pause','ended'])$('player').addEventListener(evt,()=>{
  const on=!$('player').paused
  $('score').setAttribute('aria-pressed',String(on))
  $('score').setAttribute('aria-label',on?'暂停霜窗舞曲':'播放霜窗舞曲')
  $('score').querySelector('span').textContent=on?'暂停音乐':'听演奏'
})
$('full').onclick=async()=>{
   try{
      if(D.fullscreenElement)await D.exitFullscreen()
      else await D.documentElement.requestFullscreen()
   }catch{notify('当前窗口不支持全屏，轻触画面可隐藏工具。')}
}
$('index').onclick=()=>{
   unstick()
   clear(false)
   dialog.showModal();$('index').setAttribute('aria-expanded','true')
   const selected=$('tiles').querySelector('[aria-current=true]')
   selected?.focus({preventScroll:true});selected?.scrollIntoView({block:'center'})
}
$('back').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
dialog.onclose=()=>{$('index').setAttribute('aria-expanded','false');redraw()}
onGlobal('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||dialog.open)return
  if(e.code==='Space'&&e.composedPath()[0].tagName==='BUTTON'&&!doc.classList.contains('clear'))return
  if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Equal','Minus'].includes(e.code)){
    e.preventDefault();setSpin(false);pressed.add(e.code);redraw();return
  }
  const shortcuts={Home:'reset',PageDown:'next',PageUp:'previous',KeyF:'full',KeyM:'score',KeyI:'index',KeyR:'spin',KeyV:'reverse'}
  if(e.code==='Space'||e.code==='KeyH'){e.preventDefault();if(!e.repeat)clear()}
  if(e.code==='Escape'||(host&&e.code==='KeyO')){
     e.preventDefault()
     if(e.repeat)return
     if(host&&(!doc.classList.contains('clear')||e.code==='KeyO'))host.back()
     else clear(false)
     return
  }
  if(shortcuts[e.code]){e.preventDefault();if(!e.repeat)$(shortcuts[e.code]).click()}
})
onGlobal('keyup',e=>pressed.delete(e.code))
onGlobal('blur',unstick)
onGlobal('resize',()=>{if(gl)resize()})
const outside=()=>location.hash.split('~')[0]==='#2-bridge'
if(!host)onGlobal('hashchange',()=>go(decode(),false,outside()))
D.addEventListener('visibilitychange',()=>{
  if(D.hidden){unstick();$('player').pause()}
  else redraw()
},opts)
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();empty=true;setSpin(false);unstick()})
canvas.addEventListener('webglcontextrestored',()=>{
  try{initialise();go(Math.max(at,0),true,reverse)}catch(e){failed(e)}
})
for(let [i,a]of shots.entries()){
   for(let id of ['stops','tiles']){
     const button=D.createElement('button')
     button.dataset.index=i
     button.setAttribute('aria-label',pad(i)+'　'+a.title)
     button.onclick=()=>go(i)
     if(id==='tiles')button.innerHTML='<img alt="" loading="lazy" src="'+(remote?a.thumb:url(a.thumb))+'"><div><small>'+pad(i)+'　/　'+a.zone+'</small>'+a.title+'</div>'
     $(id).append(button)
   }
}
try{
  initialise()
  go(host?host.first:decode(),true,host?host.reverse:outside())
}catch(e){failed(e)}
function dispose(){
  if(disposed)return
  disposed=true;serial++
  controller.abort();cancelAnimationFrame(raf);clearTimeout(warn)
  if(request)request.removeAttribute('src')
  if(dialog.open)dialog.close()
  $('player').pause();$('player').removeAttribute('src')
  if(host&&gl&&originalSize){
    gl.bindTexture(gl.TEXTURE_2D,null)
    if(texture)gl.deleteTexture(texture)
    gl.useProgram(null)
    if(program)gl.deleteProgram(program)
    gl.activeTexture(gl.TEXTURE0)
    const [w,h]=originalSize
    if(gl.canvas.width!==w)gl.canvas.width=w
    if(gl.canvas.height!==h)gl.canvas.height=h
    gl.viewport(0,0,w,h)
  }
  D.title=originalTitle
}
return {go,pose,dispose}
}
if(document.getElementById('sphere'))openPalacePanorama()

// A panorama is a second lens on one harbour. It borrows the live WebGL
// context for a single pass and leaves the city, train and story in memory.
function crystalLens(game,gl,pause,resume){
  const data=meta.panorama,{V}=game,shots=data.shots
  const home=shots.findIndex(s=>s.code==='H17')
  let live=null,layer=null,origin='',pushed=false
  const sky=()=>'-s'+V.season+'-l'+V.light+'-p'+V.palette
  const viewHash=(i,back)=>'#pano-'+(i+1)+(back&&i===1?'-bridge':'')
  function replace(hash){
    if(hash===location.hash)return
    try{history.replaceState(null,'',hash||location.pathname+location.search)}catch{}
  }
  function closest(){
    const camera=V.current
    if(!camera)return home
    const p=camera.b.eye
    const byCode=code=>Math.max(0,shots.findIndex(q=>q.code===code))
    if(V.mode==='view'){
      if([2,8,11,13,15].includes(V.view))return 0
      if(V.view===9)return home
      if(V.view===10)return byCode('H14')
    }
    if(!Palace.inHall(p)&&V.room!==2){
      return Math.abs(p[0]+6)<24&&p[1]>-12&&p[1]<44.5?0:home
    }
    if(V.mode==='concert')return p[2]<20?byCode('H10'):home
    // Prefer the current level. In particular do not pick the stalls from a
    // point directly above them on the gallery, or a side room from the stage.
    let best=Infinity,chosen=home
    for(const [i,s] of shots.entries()){
      if(!s.link.startsWith('hall-'))continue
      const dz=Math.abs(p[2]-s.pos[2])
      let d=Math.hypot(p[0]-s.pos[0],p[1]-s.pos[1],dz*2.8)
      if(dz>3.5)d+=32
      if(d<best){best=d;chosen=i}
    }
    return chosen
  }
  function aim(i,a){
    const shot=shots[i]
    if(!shot)return
    const [kind,no]=shot.link.split('-')
    if(kind==='view'){
       // The exterior camera is suspended over the square. Retain its height
       // in free flight rather than placing the visitor on the ground.
       game.go('fly',0,true)
       V.eye=[...shot.pos];V.name=shot.title
    }else game.go(kind,+no,true)
    V.yaw=(a?.yaw??shot.yaw)*rad
    V.pitch=-(a?.tilt??shot.tilt)*rad
    V.fov=a?.field??shot.fov
    V.auto=false;V.hand=true
  }
  function leave(target=null){
    if(!live)return
    const wasPaused=V.paused
    live.dispose()
    live=null;layer.remove();layer=null
    document.body.classList.remove('panoramic')
    if(target){
      aim(target.i,target)
      V.paused=wasPaused
      replace(palaceWalkHash(shots[target.i].link,target,sky()))
    }
    pushed=false
    resume()
  }
  function back(){
    if(!live)return
    if(pushed){history.back();return}
    replace(origin);leave()
  }
  function open(i,reverse=false,fromHash=false,initial=null,fromShare=false){
    const auto=!Number.isInteger(i)||!shots[i]
    if(auto&&!live){game.frame(0,false);i=closest()}
    if(auto&&live)return
    if(live){live.go(i,false,reverse);return}
    if(auto&&V.current&&distance(V.current.b.eye,shots[i].pos)<1.1){
      const c=V.current.cam
      initial={i,yaw:c.yaw/rad,tilt:-c.pitch/rad,field:c.fov}
      if(i===1&&cos(c.yaw)<-.52)reverse=true
    }
    if(!pause())return
    if(!fromHash)origin=location.hash
    pushed=false
    if(!fromHash){
      try{history.pushState(null,'',viewHash(i,reverse));pushed=true}catch{}
    }
    layer=document.createElement('div')
    layer.id='palace360'
    layer.setAttribute('role','region')
    layer.setAttribute('aria-label','水晶宫高清全景')
    const root=layer.attachShadow({mode:'open'})
    root.innerHTML='<style>'+data.css+'.tourStage{background:transparent}</style><div class="tourStage">'+data.controls+'</div>'
    document.body.classList.add('panoramic')
    document.body.appendChild(layer)
    live=openPalacePanorama({
      gl,root,data,fromShare,stage:root.querySelector('.tourStage'),first:i,reverse,initial,
      origin:V.name||'冰港',backURL:origin||'#view-0',sky:sky(),online:!!meta.online,
      score:meta.online?meta.music['72'].url:meta.music['72'],
      route:(j,b)=>replace(viewHash(j,b)),back,walk:leave
    })
  }
  function route(hash,boot=false,previous=''){
    const m=hash.match(/^#pano-(\d{1,2})(-bridge)?(?:~(.+))?$/)
    if(m&&shots[+m[1]-1]){
      const i=+m[1]-1,reverse=i===1&&!!m[2],initial=readPalaceAngles(m[3],i)
      if(boot)origin='#view-0'
      if(!live&&!boot){
        origin=previous?new URL(previous).hash:''
      }
      open(i,reverse,true,initial,boot)
      return true
    }
    if(live){
      const original=origin===hash
      leave()
      if(original)return true
    }
    return false
  }
  function walkRoute(key,raw){
    const i=shots.findIndex(s=>s.link===key)
    const a=readPalaceAngles(raw,i)
    if(i<0||!a)return false
    aim(i,a);return true
  }
  return {open,route,walkRoute,closest,back,get active(){return !!live}}
}

// All artwork shown in the place index is rendered from this same model.
const $=id=>document.getElementById(id)
const num2=n=>String(n).padStart(2,'0')
const timecode=n=>num2(Math.floor(n/60))+':'+num2(Math.floor(n%60))
const txt=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const signs={
 hall:'M8 17V5l12-3v12M8 8l12-3M8 17a3.3 2.6-18 1 1-6 2 3.3 2.6-18 1 1 6-2ZM20 14a3.3 2.6-18 1 1-6 2 3.3 2.6-18 1 1 6-2Z',
 snow:'M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-1-1-4M21 13l-4 1 1 4M3 13l4 1-1 4M21 11l-4-1 1-4',
 weather:'M2 8c1 3 3 4 5 2s4-7 7-5 4 7 8 2M2 12c2 3 4 3 7-1s5-3 7-1 4 3 6 1M3 16l4 2 4-3 4-1q4 4 7 1',
 sun:'M12 1v3m0 16v3M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17.4 12a5.4 5.4 0 1 1-10.8 0 5.4 5.4 0 0 1 10.8 0Z',
 close:'M5 5l14 14M5 19 19 5',arrow:'M4 12h15M13 5l7 7-7 7',up:'M5 15l7-7 7 7',down:'M5 9l7 7 7-7',
 play:'M6 3.7 20 12 6 20.3Z',pause:'M8 5v14M16 5v14',
 camera:'M2 8q0-1 1-1h4l2-3h6l2 3h4q1 0 1 1v11q0 1-1 1H3q-1 0-1-1ZM16.25 13a4.25 4.25 0 1 1-8.5 0 4.25 4.25 0 0 1 8.5 0ZM18 10h1',
 train:'M5 3q7-2 14 0v12q0 3-3 3H8q-3 0-3-3ZM5 11h14M12 5v6M5 5h14M8 14h1m6 0h1M9 18l-4 4m10-4 4 4M7.5 20h9',
 walk:'M15 4a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 0 1 3.6 0ZM5 13l1.6-4.2 5.6-2 3.3 4.2 3.8 1M12.2 7l-2 6 4 3 1.5 5M9.5 15l-1 3.5-4 3.1',
 house:'M2 11 12 3l10 8M5 11v9h14v-9M10 20v-7h4v7M16 6V3h2v4',
 plane:'M3 12.66 21 3l-7.4 18-3.15-7.16ZM10.45 13.84 21 3',
 map:'M2 5 9 2.6 15 5l7-2.4v16L15 21l-6-2.4L2 21ZM9 2.6v16M15 5v16',
 ticket:'M3 4h18v5q-5 3 0 6v5H3v-5q5-3 0-6ZM15 4v3m0 4v2m0 4v3M8 9h4m-4 5h3',
 muted:'M2 9h4l5-5v16l-5-5H2ZM16 9l6 6m-6 0 6-6',
 audio:'M2 9h4l5-5v16l-5-5H2ZM15 8q4 4 0 8m3-11q7 7 0 14',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 info:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0ZM8.8 8.4a3.31 3.31 0 1 1 5.55 3.14c-1.01.98-2.35.62-2.35 3.04M12 18v-.35',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',check:'M3 12l6 6L21 5',
 more:'M5 11.8v.4m7-.4v.4m7-.4v.4',home:'M3 12a9 9 0 1 1 9 9 9 9 0 0 1-7.9-4.8M3 4v8h8',
 tune:'M5 3v6m0 4v8M3 9h4v4H3ZM12 3v11m0 4v3m-2-7h4v4h-4ZM19 3v2m0 4v12M17 5h4v4h-4Z',
 save:'M12 2v13M6 9l6 6 6-6M3 15v6h18v-6',pin:'M12 22Q4 14 4 10a8 8 0 1 1 16 0q0 4-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'
}
const icon=k=>k&&signs[k]?'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="'+signs[k]+'"/></svg>':''
const btn=(label,cmd,sign='',cl='btn',title='')=>'<button class="'+cl+'" data-do="'+cmd+'"'+(title?' title="'+txt(title)+'" aria-label="'+txt(title)+'"':'')+'>'+icon(sign)+(label?'<span>'+label+'</span>':'')+'</button>'
const circle=(sym,cmd,tip,add='')=>btn('',cmd,sym,'circle '+add,tip)
const choose=(on,label,cmd,logo='')=>btn(label,cmd,logo,'btn'+(on?' on':''))
const fold=(title,body,ops='')=>'<div class="fold"><strong>'+title+'</strong><p>'+body+'</p>'+ops+'</div>'
const group=(body,cl='')=>'<div class="choices '+cl+'">'+body+'</div>'
const row=(title,sub,op,done=false,num=null)=>'<div class="row">'+(num==null?'':'<span class="num">'+num2(num+1)+'</span>')+'<span class="grow"><strong class="'+(done?'done':'')+'">'+title+'</strong>'+(sub?'<small>'+sub+'</small>':'')+'</span>'+op+'</div>'
const flip=(label,sub,flag,cmd)=>row(label,sub,'<button role="switch" aria-label="'+label+'" aria-checked="'+!!flag+'" class="switch '+(flag?'on':'')+'" data-do="'+cmd+'"><i></i></button>')
const cover=(id,cl='')=>meta.covers?.[id]?'<img class="'+cl+'" alt="" loading="lazy" src="'+(meta.online?'':'data:image/webp;base64,')+meta.covers[id]+'">':''
const card=(title,sub,cmd,id,done=false)=>'<button class="item" data-do="'+cmd+'">'+cover(id)+'<span class="entry">'+(done?'<span class="tick">✓</span>':'')+'<strong>'+title+'</strong><small>'+sub+'</small></span></button>'
const cards=arr=>'<div class="cards">'+arr.join('')+'</div>'
const line=(p,project)=>p.map(project).join(' ')
function portMap(p){
 // The line on the ticket comes directly from the measured rail and foot paths.
 const f=([x,y])=>[+(150+x*1.154).toFixed(2),+(142-y*1.154).toFixed(2)]
 let map='<div class="map"><svg viewBox="0 0 300 313" role="img" aria-label="可点击的海湾、步道和环线车站"><path fill="#234457" d="M0 0H300V212L261 193 215 212 153 198 95 202 54 217 0 202Z"/><path fill="#32576a" d="M0 0H300V116L254 93 215 118 178 98 153 112 93 102 65 122 0 111Z"/><path d="M73 87 103 50 119 60 153 31 180 58 195 45 231 82 208 81 163 71 110 87Z" fill="#8fafc0" opacity=".36"/>'
 map+='<g fill="none" stroke-width="1" stroke-linejoin="round"><path d="M12 262q69 16 132 2t143-1M0 278q59 14 144-1t146 0" stroke="#79bed4" opacity=".22"/>'
 map+='<polyline stroke="#efb978" stroke-width="2.2" points="'+line(meta.track.points.filter((_,i)=>!(i%4)),f)+'"/>'
 for(const k of ['E0','E1','E2','E3','E4','WEST','LINK']){
    for(const q of land[k].walks)map+='<polyline stroke="#f2f7f8" stroke-opacity=".68" stroke-width="1.5" points="'+line(q.points,f)+'"/>'
 }
 map+='</g>'
 const marker=(p,name,cmd,side=1,yoff=-6,color='#9defde')=>{
    const [x,y]=f(p)
    return '<g transform="translate('+x+' '+y+')" data-do="'+cmd+'"><circle r="5.2" fill="'+color+'" stroke="#0c2b37" stroke-width="2"/><text y="'+yoff+'" text-anchor="'+(side<0?'end':'start')+'" x="'+side*5+'">'+name+'</text><circle r="10" fill="transparent" opacity=".01"/></g>'
 }
 for(let [i,s] of Stops.entries())map+=marker(s.platform,['主站','雪桥','东林','隧道'][i],'go:station:'+i,i===0||i===2?-1:1,-7,'#fac678')
 for(let [i,title,k,x,y] of [[0,'灯塔',12,1,3],[1,'码头',0,1,2],[2,'炉火街',1,-1,11],[3,'广场',3,1,12],[4,'热泉',5,-1,13],[5,'圆顶村',6,1,14],[6,'水晶宫',18,-1,-2],[10,'冰洞',17,1,-2],[7,'蓝瀑',9,-1,2],[8,'冰镜',11,1,3],[9,'东塔',7,1,-3]]){
    map+=marker(Destinations[k].p,title,'go:place:'+k,x,y)
 }
 const [x,y]=f(p)
 if(x>=0&&x<300&&y>0&&y<313)map+='<g transform="translate('+x+' '+y+')"><circle r="8" stroke="#fff" stroke-width="1.7" fill="#f2814d57"/><circle r="3" fill="#fff4d2"/></g>'
 map+='<path stroke="#bee1dd" fill="none" d="M16 34l5-12 5 12-5-3Z"/><text x="17" y="17">N</text><text x="10" y="300">橙线 · 极夜号　 白线 · 步道</text></svg></div>'
 return map
}
function makeJournal(game){
 const {V,story,memory,effects}=game,world=meta.world
 const s=memory.story,c=memory.collection
 const heads={
  walk:['步行与路引','走进港口',['从这里出发','沿路漫步','港口地图']],
  hall:['水晶宫音乐厅','冰拱之下  /  546 席',['礼堂','选座','六间侧室','步行','全景'] ],
  rooms:['进屋看看','视高 1.60 米',['八处室内','走到门口']],
  train:['极夜号','环线 07',['乘车','车站','转车台']],
  fly:['上空与屋顶','自由飞行',['空中航线','十二处落脚点','取景位']],
  book:['暖冬票','极夜号旅行册',['乐谱','旧票','手信','居民','明信片']],
  tour:['极光驶过雪桥','电影导览',[]],
  light:['季候与光线','港湾气象',['季候','画面']],
  audio:['听见港口','声音',[]],
  help:['旅行指南','冰川琉璃港',['操作','地点','关于']]
 }
 const flags={open:'',tab:0}
 function inlet(i,walking=false){
    const r=RoomList[i]
    return card(r.name,r.area,(walking?'guide':'go')+':room:'+i,'room'+i)
 }
 function placeRow(i,g){
   const p=Destinations[i]
   let dist=0
   if(g){let d=Passage.route(V.mode==='walk'?V.feet:Destinations[0].p,p.p)
      dist=d?Math.round(d.length):0}
   return row(p.name,g?'约 '+dist+' 米　·　'+p.about:p.about,btn(g?'循路走':'去这里',(g?'guide':'go')+':place:'+i,'','btn solid'))
 }
 function body(name,t){
   const scores=[s.scores.ice,s.scores.hearth,s.scores.aurora]
   const count=scores.filter(Boolean).length
   let b=''
   if(name==='walk'){
     if(t===2)return portMap(game.where())+'<p class="copy">点站名或圆点前往。白圈标出你现在的位置。</p>'
     if(t===0){
       b=group(btn('从南港出发','go:place:0','walk','btn gold')+btn('就近落地','go:land:0','pin'))
       b+='<h3>街巷与山径</h3>'
       for(let i of [1,2,3,4,8,18,17,9,10,11,15,16,7,13])b+=placeRow(i,false)
     }else{
       b='<div class="copy">选一个方向，我来带路。'+(V.mode==='walk'?'从脚下的步道开始。':'从南港栈桥开始。')+'移动就能接手，沿途可以自由转头。</div>'
       for(let i of [2,1,3,10,12,5,6,7,8,18,14,17,9,16,0])b+=placeRow(i,true)
     }
   }else if(name==='hall'){
     const shots=Palace.cameras
     const show=i=>card(shots[i].name,shots[i].area,'go:hall:'+i,'hall'+i)
     if(t===0){
       b=cover('view9','cover')+fold('霜窗舞曲','从玻璃穹顶能看见冰拱。七位乐人正在合排，托尔坐在指挥身后，管风琴的中门通向旧谱箱。')
       b+=group(btn('走进礼堂','go:room:2','house','btn gold')+btn('二层俯瞰','go:hall:7','up')+btn('选座','tab:1','ticket'))
       b+=btn('360° 高清全景　·　选机位','tab:4','','btn wide panoLaunch')
       b+=btn('看《霜窗舞曲》　72 秒','go:film:72','play','btn wide')
       b+=flip('聆听原创室内乐','进厅后播放《霜窗舞曲》，全曲 72 秒。',effects.music,'sound:music')
       b+='<h3>冰拱之下</h3>'+cards([card('正门与玫瑰窗','雪桥下','go:view:8','view8'),card('穹顶全景','南看台上空','go:view:9','view9'),show(0),card('六重奏全景','楼座前方','go:view:10','view10')])
       b+='<h3>台前与幕后</h3>'+cards([3,4,18,19,20,21].map(show))
       b+='<h3>环廊和看台</h3>'+cards([2,5,7,8,9,10,11,1].map(show))
       b+=group(btn('和托尔说话','visit:meet:4','hall')+btn('去旧冰洞排练厅','go:place:17','snow'))
     }else if(t===1){
       b+='<div class="copy">池座 384 席 · 二层 162 席。金色为空位，浅蓝为已入座。点选空位试坐，按空格或移动回到过道。</div>'
       const seatLine=(a,n)=>'<div class="seatLine"><small>'+n+'</small>'+a.map(({id,free,title})=>'<button type="button" aria-label="'+txt(title)+(free?'':' 已入座')+'" title="'+txt(title)+'" '+(free?'data-do="go:sit:'+id+'"':'disabled')+' class="chairDot'+(V.chair===id?' me':'')+'"></button>').join('')+'</div>'
       const section=(title,arr)=>'<div class="seatMap"><strong>'+title+'</strong>'+arr.join('')+'</div>'
       const S=Palace.seats
       b+='<h3>池座 · 面向舞台</h3><div class="stgName">舞 台</div>'
       for(let label of ['西','东']){
          b+=section(label+'区　·　里侧 7 座 / 外侧 5 座',Array.from({length:16},(_,j)=>{
             const seats=S.filter(q=>q.group==='池座'&&q.row===j+1&&q.block.startsWith(label))
             return seatLine(label==='西'?seats.reverse():seats,num2(j+1))
          }))
       }
       b+='<h3>南看台 · 二层</h3>'
       for(let label of ['西','东'])b+=section(label+'区',Array.from({length:3},(_,j)=>{
           let a=S.filter(q=>q.group==='南看台'&&q.block===label&&q.row===j+1)
           return seatLine(label==='西'?a.reverse():a,num2(j+1))
       }))
       b+='<h3>侧楼座 · 二层</h3><div class="privateBox">'
       for(let s of ['西','东'])for(let j=1;j<=4;j++)b+=section(s+'廊 '+j+' 号',Array.from({length:2},(_,i)=>seatLine(S.filter(q=>q.group===s+'楼座'&&q.block===j+'号'&&q.row===i+1),num2(i+1))))
       b+='</div>'
     }else if(t===2){
       b=fold('楼梯尽头往北走','两条长廊沿中庭展开，依次连接六个房间。走到北端，能从管风琴后面绕到另一翼。')
       b+=group(btn('上西梯','go:hall:5','up')+btn('上东梯','go:hall:6','up')+btn('进入环廊','go:hall:10','walk'))
       b+='<p class="copy">走进房间，可以细看两件东西。沿西翼再到东翼，听姐妹俩讲一首有三个结尾的摇篮曲。</p>'
       for(let j of [12,15]){
          b+='<h3>'+(j===12?'西翼':'东翼')+'　/　从南到北</h3>'
          for(let i=j;i<j+3;i++)b+='<div class="roomPic">'+cover('hall'+i)+row(shots[i].name,shots[i].about,btn('进门','go:hall:'+i))+'</div>'
       }
     }else if(t===4){
       b=btn('打开附近的全景','panorama','','btn wide gold')
       b+='<p class="copy">在冰港里环顾极光夜的水晶宫。选「返回原位」接着逛，或选「在此漫游」沿着眼前的方向走。</p>'
       b+=cards(meta.panorama.shots.map((a,i)=>'<button class="item" data-do="panorama:'+i+'"><img loading="lazy" alt="" src="'+(meta.online?'':'data:image/webp;base64,')+a.thumb+'"><span class="entry"><strong>'+a.title+'</strong><small>'+num2(i+1)+'　·　'+a.zone+'</small></span></button>'))
       b+=btn('在前厅回望雪桥','panorama:1:bridge','','btn wide')
     }else{
       b+='<p class="copy">选目的地后沿实景走过去，移动可随时接手。'+(V.room===2?'从当前位置出发。':'从正门外起步。')+'</p>'
       for(let i of [2,0,3,4,18,19,20,21,5,6,7,8,9,10,12,13,14,15,16,17])b+=row(shots[i].name,shots[i].area,btn('沿路走','guide:hall:'+i,'walk'))
     }
   }else if(name==='rooms'){
     if(t===1)b='<div class="copy">沿城中步道走到室内。想走进餐车，先在主站等极夜号开门。</div>'
     b+=group(btn('水晶宫 · 看台和六间侧室','menu:hall','hall','btn gold'))
     b+=cards(RoomList.map((_,i)=>inlet(i,t===1)))
     b+='<h3>窗外仍是同一座城</h3><p>走出房门就能接回街道。车厢移动时，你也可以从壁炉一路走到尾台。</p>'
   }else if(name==='train'){
     const tr=game.vehicles().state
     if(!t){
       b=cover('train','cover')+fold(tr.waiting?tr.stop.name+'　·　停靠中':'下一站　'+tr.next.name,'全程 480 米，四站环行。停稳后，餐车靠站一侧的滑门会打开。')
       b+=group(btn('站台上车','board','train','btn gold')+btn('随车下站','leave','pin'))
       b+='<h3>留在车上</h3>'+group([['暖炉过道','go:room:1'],['靠窗坐下','go:seat:2'],['车尾露台','go:seat:4'],['留声机旁','go:seat:8'],['车顶看风景','go:roof:11'],['去车头铜钟','go:bell:0']].map(q=>btn(...q)).join(''))
       b+='<h3>自己走上车</h3><p>在车站页选一座站台，向亮起的车门走。开车以后，沿地毯前后移动。也可以用「随车下站」直接等到下一次开门。</p>'
     }else if(t===1){
       b+='<div class="copy">选站会让列车在此停靠。进站后还可以步行去前方的车门。</div>'
       b+=Stops.map((q,i)=>row(q.name,Math.round(q.s)+' m　·　'+(q.side===1?'左侧':'右侧')+'开门　·　停 '+Transit.plan[i].wait+' 秒',btn('去站台','go:station:'+i,'train'),false,i)).join('')
       b+='<h3>环山铁道</h3>'+portMap(game.where())
     }else{
       b=cover('platform','cover')+'<p>沿主站走到金色转车牌，能看到极夜号在这里换向时留下的刻痕。站牌上还写着两条去远方的线。</p>'
       b+=btn('去转车台','go:place:13','pin','btn wide gold')
       if(meta.online)b+='<h3>下一班列车</h3><p><a href="https://478201622.github.io/star-sand-oasis/" target="_blank" rel="noopener noreferrer">前往星沙绿洲 · 琉璃悬园城 ↗</a></p>'
       else b+='<h3>换乘其他场景</h3><p>如果你手边已经有另一座城的独立网页，可以从本机打开。其他场景使用各自的存档。</p>'
       if(!meta.online)b+=btn('选择本地场景网页','localfile','map','btn wide')+'<input type="file" accept=".html,.htm" id="otherworld" hidden>'
     }
   }else if(name==='fly'){
     if(t===0){
       b=group(btn('从这里起飞','go:fly:0','plane','btn gold')+btn('就近着陆','go:land:0','pin'))
       b+='<h3>跟随飞行</h3>'+GlacierTour.cruises.map((q,i)=>row(q.name,q.about,btn(q.time+' 秒','go:cruise:'+i,'play'),false,i)).join('')
       b+='<h3>操控</h3><p>拖动看向四周。WASD 前后左右，E 上升，Q 下降，按住 Shift 加速。G 就近着陆，靠近屋顶会优先落脚。</p>'
     }else if(t===1){
       b='<div class="copy">已驻足 '+c.rooftops.length+' ／ 12　·　拖船和极夜号顶会带你一起移动。</div>'
       b+=cards(Landings.map((v,i)=>card(v.name,v.id+'　·　'+(i>=10?'随行':v.p[2].toFixed(1)+' m'),'go:roof:'+i,'roof'+i,c.rooftops.includes(i))))
     }else b+=cards(Views.map((v,i)=>card(v.name,'机位 '+num2(i),'go:view:'+i,'view'+i)))
   }else if(name==='book'){
     if(t===0){
       b='<div class="ticket"><small>极 夜 号　 /　 0 7　　'+(s.hasTicket?'已盖星徽':'候车')+'</small><strong>暖冬票</strong><div>'+story.hint()+'</div></div>'
       b+=group(btn('跟着线索走','next','arrow','btn gold')+btn('再见司机','visit:meet:0','train'))
       b+='<h3>三页乐谱　'+count+' ／ 3</h3>'
       for(const [i,q] of world.scores.entries())b+=row(q.name,scores[i]?q.detail:['管风琴背后的谱箱','把热肉桂卷捎给老钟表匠','极光下的旧航海箱'][i],btn(scores[i]?'回看':'去寻找','visit:score:'+i),scores[i],i)
       b+=row('金色汽笛',s.whistleDone?world.ending:'三页齐了，在车头敲响铜钟。',btn('去车头','go:bell:0','train'),s.whistleDone)
       b+='<p class="copy">故事不计时。所有地点从开场就能去。'+(story.save()?'进度只存在此浏览器。':'当前浏览器不允许持久保存，关闭后进度可能消失。')+'</p>'
     }else if(t===1){
       b='<div class="copy">在港里寻找旧票，留住旅人写下的一句话。已找到 '+s.ticketsFound.length+' ／ 10。</div>'
       for(const [i,q]of world.tickets.entries()){
          let got=s.ticketsFound.includes(i)
          b+=row(q.name,got?(i===9&&s.note?txt(s.note):q.text):q.place,btn(got&&i===9?'留言':got?'重访':'去看看',got&&i===9?'act:note:9':'visit:ticket:'+i),got,i)
       }
     }else if(t===2){
       b='<p>走到物件旁边收好，和居民打招呼时就能送出去。每次赠送会记下对方新收到的礼物。</p>'
       for(let [i,q] of world.souvenirs.entries())b+=row(q.name,c.souvenirs.includes(i)?q.detail:q.place,btn('去看看','visit:souvenir:'+i),c.souvenirs.includes(i),i)
     }else if(t===3){
       for(let [i,q] of world.residents.entries())b+=row(q.name+'　·　'+q.role,(s.met.includes(i)?'已见过 · ':'')+q.zone+(s.gifts[i]===undefined?'':' · 收到'+world.souvenirs[s.gifts[i]].name),btn('拜访','visit:meet:'+i),s.met.includes(i),i)
     }else{
       b='<div class="copy">已寄存 '+c.postcards.length+' ／ 8　·　选择一张抵达取景位，再用相机保存无界面的画面。</div>'
       b+=cards(world.postcards.map((v,i)=>card(v.name,v.detail,'visit:postcard:'+i,'mail'+i,c.postcards.includes(i))))
     }
   }else if(name==='tour'){
     b=cover('tour','cover')+'<p>跟着灯塔前的白汽越过雪桥，去热泉和水晶宫听一段冬夜的琴声，最后回到冰镜海湾。</p><h3>选择片长</h3>'
     b+=btn('完整导览　90 秒 · 十镜','go:film:90','play','btn wide gold')+btn('短途导览　60 秒 · 八镜','go:film:60','play','btn wide')
     b+='<h3>音乐厅特别放映</h3>'+btn('霜窗舞曲　72 秒 · 十八镜','go:film:72','hall','btn wide')
     b+=btn('360° 高清全景　·　水晶宫','menu:hall:4','','btn wide panoLaunch')
     b+='<h3>沿途声音</h3>'+flip('原创配乐','三段独立的北国室内乐',effects.music,'sound:music')+flip('环境与动作','汽笛、钟声和水岸',effects.effects,'sound:effects')
     b+='<p class="copy">空格暂停，左右方向键跳转，Esc 结束导览。由眼前的三维场景即时演出。</p>'
   }else if(name==='light'){
     if(!t){
       b=cards(WEATHER.map((q,i)=>card(q,['不冻水岸与晴昼','镜面冰湾与双层极光','灯廊、冰鹿和烟花','融冰、浮冰和瀑布'][i],'weather:season:'+i,'season'+i,V.season===i)))
       b+='<h3>光线与天气</h3>'+group(HOURS.map((q,i)=>choose(V.light===i,q,'weather:light:'+i)).join(''),'w4')
       b+='<h3>小镇配色　<small>按 B 切换</small></h3>'+group(SWATCHES.map((q,i)=>{
          const [a,c,d]=SWATCH_INFO[i]
          return choose(V.palette===i,'<i style="background:linear-gradient(90deg,'+a+' 39%,'+c+' 39% 73%,'+d+' 73%)" class="sw"></i>'+q,'weather:palette:'+i)
       }).join(''))+'<p class="copy pigment">'+SWATCH_INFO[V.palette][3]+'</p>'
       b+=flip('电影光影','辉光、微颗粒和明暗层次',V.filmic,'filmic')
       b+=btn('恢复极光冰镜','restore','home','btn wide')
     }else{
       b='<h3>实时分辨率</h3>'+group(['自动','流畅','高清'].map((q,i)=>choose(V.quality===i,q,'quality:'+i)).join(''),'w3')
       b+='<p class="copy">高清会增加显卡负载。漫游卡顿时可选择流畅。相机可以单独输出高清画面。</p>'
       b+=flip('电影光影','保留细微光晕与胶片颗粒',V.filmic,'filmic')
       b+=flip('暂停时间','停下列车、海浪、人物与飘雪，仍可转动相机。',V.paused,'pause')
       b+=flip('实时统计','显示当前画面的三角面与绘制次数。',V.profile,'profile')
       b+=btn('进入摄影模式','photo','camera','btn wide gold')
     }
   }else if(name==='audio'){
      b='<p>所有声音初始关闭。可以只听餐车和脚下的木板，也可以只留一小段音乐。</p>'
      b+=flip('环境与动作','列车、海浪、炉火、脚步与铃声',effects.effects,'sound:effects')
      b+=flip('风声','只在开启时加入山风，进屋后自动减弱',effects.wind,'sound:wind')
      b+=flip('原创配乐','漫游时循环，导览随镜头播放对应片长',effects.music,'sound:music')
      b+='<h3>想沿途听一听</h3>'+group(btn('坐进餐车','go:room:1','train')+btn('进音乐厅','go:room:2','house'))
      b+=btn('全部静音','mute','muted','btn wide')
   }else if(name==='help'){
      if(t===0){
         b='<p>从海湾远望开始。拖动转动镜头，滚轮或双指缩放。点左上角的山徽回到开场。</p>'
         b+=row('360° 全景','按 O 看附近的水晶宫全景。Esc 返回原位，或点「在此漫游」从当前机位出发。',btn('地点册','menu:hall:4'))
         b+=row('移动与转头','W A S D 移动，方向键转头，Shift 加速。触屏用左下摇杆，右侧拖动看四周。','')
         b+=row('步行与互动','按 R 从码头步行，靠近人或物件按空格互动。沿旅行册中的提示可找到旧车票。','')
         b+=row('自由飞行','按 G 起飞或落地，E 或空格上升，Q 下降。选择屋顶可以直接落脚。','')
         b+=row('乘车','在主站沿亮起的门洞走进餐车。抵达下一站后走回车门，从开门一侧下车。','')
         b+=row('相机与暂停','B 换配色，H 隐藏界面，P 留影，K 暂停时间，F 全屏。Esc 返回。','')
         b+=row('地图与旅行册','M 查地图，J 看暖冬票，数字键 1–4 换季候，0 返回全景。','')
         b+=btn('先走上南港栈桥','go:place:0','walk','btn wide gold')
      }else if(t===1)b=portMap(game.where())+btn('去主站找艾瑞克','visit:meet:0','train','btn wide gold')
      else{
         b=cover('tour','cover')+fold('冰川琉璃港 · 极光蒸汽山城','由南港、西镇、雪桥、圆顶村与冰拱水晶宫五片区域连成一座可漫游的北国小城。车轮与窗外的风景共用同一条 480 米长的环线。')
         b+=meta.online?'<p>首次进入需要加载约 33 MiB 的场景，配乐在开启声音后加载。进度只存在本机浏览器。清除网站数据前，记得导出旅行记录。</p>':'<p>所有模型和配乐都在网页内，无需联网。进度只存在本机浏览器。移动文件或清除网站数据前，记得导出旅行记录。</p>'
         b+=btn('导出我的旅行记录','backup','save','btn wide')
         b+=btn('从本地记录恢复','import','ticket','btn wide')+'<input type="file" accept=".json" id="savefile" hidden>'
         if(meta.online&&meta.hasLooks)b+='<h3>四季的港湾</h3><p><a href="looks/" target="_blank" rel="noopener">比较四套配色与冬日水色 ↗</a></p><p><a href="tour/" target="_blank" rel="noopener">水晶宫全景与雪桥 ↗</a></p>'
         else if(!meta.online&&!meta.assetsOnly)b+='<h3>同目录的更多内容</h3><p><a href="00_分区图册.html" target="_blank" rel="noopener">分区图册与短片</a>　<a href="00_英雄资产转台.html" target="_blank" rel="noopener">尺度与资产转台</a></p><p><a href="00_雪桥与南湾.html" target="_blank" rel="noopener">比较四套配色与冬日水色 ↗</a>　<a href="00_水晶宫导览.html" target="_blank" rel="noopener">水晶宫分层导览</a></p>'
      }
   }
   return b
 }
 function close(){
    $('drawer').hidden=true;flags.open='';flags.tab=0
    document.body.classList.remove('reading')
 }
 function panel(name,t=0,keep=false){
    if(!heads[name])return
    const [title,brand,tabs]=heads[name],a=$('drawer')
    const scroll=keep?$('bodyPane')?.scrollTop||0:0
    a.hidden=false
    a.classList.toggle('right',['audio','light','help'].includes(name))
    flags.open=name;flags.tab=Number(t)
    document.body.classList.add('reading')
    $('speech').hidden=true
    let header='<header><div><div class="eyebrow">'+brand+'</div><h2>'+title+'</h2></div>'+circle('close','close','合上旅行册')+'</header>'
    let links=tabs.length?'<div id="tabs">'+tabs.map((q,i)=>btn(q,'tab:'+i,'',i===flags.tab?'on':'')).join('')+'</div>':''
    a.innerHTML=header+links+'<div id="bodyPane">'+body(name,flags.tab)+'</div>'
    $('bodyPane').scrollTop=scroll
    V.keys.clear()
 }
 function refresh(){if(flags.open)panel(flags.open,flags.tab,true)}
 function conversation(i,line,gift=false){
    close()
    const r=world.residents[i],a=$('speech')
    let content='<header><div><div class="eyebrow">'+r.role+'</div><h2>'+r.name+'</h2></div>'+circle('close','quiet','结束交谈')+'</header><p>'+txt(line)+'</p>'
    if(gift&&c.souvenirs.length){
      content+='<div class="btnRow">'+c.souvenirs.map(n=>btn(world.souvenirs[n].name,'gift:'+i+':'+n)).join('')+'</div>'
    }else{
       content+='<div class="btnRow">'+btn('再聊一句','talk:'+i)+btn('送手信','presents:'+i)+btn('继续走走','quiet','','btn gold')+'</div>'
    }
    a.hidden=false;a.innerHTML=content
    V.keys.clear()
 }
 function write(){
    close()
    $('speech').innerHTML='<header><h2>极夜终站 · 票背</h2>'+circle('close','quiet','关闭')+'</header><p>写下这一程你最想记住的画面。最多 80 字，只存在本机。</p><textarea id="postmark" placeholder="冰上的倒影里，也有一列火车……"></textarea>'+btn('收进旅行册','write','','btn gold wide')
    $('speech').hidden=false
    $('postmark').value=s.note||'';$('postmark').focus();V.keys.clear()
 }
 return {flags,panel,close,refresh,conversation,write}
}

const canvas=$('world'),loader=$('load'),msg=$('loadmsg')
function progress(k,text){$('bar').firstElementChild.style.width=(meta.online?78+22*k:100*k)+'%';msg.textContent=text}
function loadFailed(error){
 loader.hidden=false;loader.style.opacity=1
 msg.textContent=error.message+'\n建议用新版 Chrome 或 Edge 打开网页，确认硬件加速已开启。'
 if(meta.online&&window.harbourFallback)window.harbourFallback(true)
 document.body.dataset.error=error.message;console.error(error.stack||error)
}
function saveFile(file,name){
 const url=URL.createObjectURL(file),a=document.createElement('a')
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
async function portPreview(){
 const graphics=await mountPort(canvas,meta.meshes,archive,progress)
 archive=null
 const game=createPort(graphics,notice),journal=makeJournal(game)
 const {V,story,memory,effects}=game,{panel,close,refresh,flags}=journal
 const coarse=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
 const hud=$('hud'),notes=$('notes'),hint=$('hint'),drawer=$('drawer')
 document.body.classList.toggle('touch',coarse)
 let keyTop='',keyNav='',keyAction='',keyFilm='',keyPhone='',noteTimer,hintTimer
 let manual=false,last=0,activity=performance.now(),start=activity,stamp=0,drawing=false,recording=false
 let photo=false,clean=false,inPreview=false,imported=null,sourceURL=null
 let debug=document.createElement('small');hud.appendChild(debug)
 debug.style.cssText='position:absolute;top:16%;left:2%;background:#0a1f2dd9;padding:6px 12px;border-radius:10px;font-variant-numeric:tabular-nums'
 debug.hidden=true
 function nose(){
   activity=performance.now();document.body.classList.remove('away')
 }
 function notice({message,kind='note',extra}){
    if(kind==='arrive'){
       hint.textContent=message;hint.hidden=false;clearTimeout(hintTimer)
       hintTimer=setTimeout(()=>{hint.hidden=true},1660);return
    }
    if(kind==='dialog')return journal.conversation(extra,message)
    if(kind==='write')return journal.write()
    if(kind==='atlas')return panel('train',2)
    if(kind==='gift')return journal.conversation(extra,message)
    notes.hidden=false;notes.textContent=message;notes.classList.toggle('event',kind!=='note')
    clearTimeout(noteTimer);noteTimer=setTimeout(()=>{notes.hidden=true},kind==='note'?3200:5200)
 }
 function clearPanels(){
   close();$('speech').hidden=true
   notes.hidden=true;hint.hidden=true
   V.keys.clear()
 }
 function cleanScreen(on,settings=false){
   clean=on;photo=on&&settings
   clearPanels()
   document.body.classList.toggle('clean',clean)
   $('photo').hidden=!photo
   if(on&&settings)$('photo').innerHTML='<div class="tools glass">'+circle('minus','zoomout','拉远')+circle('plus','zoomin','推近')+circle(V.paused?'play':'pause','freeze','暂停或继续')+btn('保存高清图','save','save','btn gold')+circle('close','clean','回到漫游')+'</div>'
   nose()
 }
 function tools(){
   let key=[V.season,V.light,...Object.values(effects),flags.open,V.mode,V.tourHold].join()
   if(key!==keyTop){
      keyTop=key
      $('topTools').innerHTML=btn('360°<i> 全景</i>','panorama','','pill panoLaunch','360° 全景 · 水晶宫 · O')
          +btn(WEATHER[V.season]+' <em>'+HOURS[V.light]+'</em>','menu:light',V.season===0?'sun':V.season===3?'snow':'weather','pill'+(flags.open==='light'?' active':''),'季候与光线')
          +circle(Object.values(effects).some(Boolean)?'audio':'muted','menu:audio','声音设置',flags.open==='audio'?'active':'')
          +circle('camera','photo','摄影模式')+circle('full','full','全屏 · F','fs')+circle('info','menu:help','旅行指南 · ?')
   }
   let navkey=[flags.open,flags.tab,V.mode,V.ground,V.skating,V.paused,V.gamerun].join()
   if(navkey!==keyNav){
      keyNav=navkey
      const nav=[['导览','tour','play'],['步行','walk','walk'],['进屋','rooms','house'],['水晶宫','hall','hall'],['乘车','train','train'],['飞行','fly','plane'],['地图','walk:2','map'],['暖冬票','book','ticket']]
      const active=flags.open==='walk'&&flags.tab===2?'walk:2':flags.open
      $('nav').innerHTML=nav.map(([name,link,g],i)=>btn(name,'menu:'+link,g,'navBtn'+(active===link?' on':'')+(i===0?' primary':''))).join('')
   }
   const canMove=['walk','fly','car'].includes(V.mode)
   let keypad=coarse&&canMove&&!flags.open?V.mode:''
   if(keypad!==keyPhone){
      keyPhone=keypad
      $('mobile').innerHTML=keypad?'<div class="joy" id="joystick" aria-label="移动摇杆"><b></b></div>'+(keypad==='fly'?'<div data-rise="1" class="lift up">↑</div><div data-rise="-1" class="lift">↓</div>':''):''
   }
 }
 function actionBar(shot){
   const {r,near}=shot
   let buttons=[]
   let label=V.mode==='view'?'拖动环顾　·　滚轮推近　·　R 从码头出发':V.mode==='fly'?'WASD 移动　·　E 上升　·　Q 下降　·　G 着陆':V.mode==='walk'?'WASD 行走　·　Shift 奔跑　·　空格互动':''
   if(V.mode==='car')label='WASD 走动　·　靠近桌边，看看同行的旅客'
   if(near.length){
      let count=coarse&&innerWidth<600?2:3
      for(let q of near.slice(0,count))buttons.push(btn(q.title,'act:'+q.act+':'+q.i,'','btn '+(!buttons.length?'gold':'')))
      if(near.length>count)buttons.push(circle('more','more','附近的其他事物'))
   }
   if(V.room===2&&!V.directions){
      if(V.mode==='concert')buttons.push(btn('换座','menu:hall:1','ticket'))
      else if(!near.length)buttons.push(btn('礼堂导览','menu:hall','hall'))
      if(near.length<2)buttons.push(btn(effects.music?'静听环境':'听演奏','act:performance:0',effects.music?'muted':'hall'))
   }
   if(V.mode==='walk'&&V.feet[2]<.32&&V.ground==='ice')buttons.push(btn(V.skating?'收起冰鞋':'穿冰鞋','skate'))
   if(V.mode==='cruise')buttons.push(btn('接手飞行','go:fly:0','plane'))
   if(V.mode==='fly')buttons.push(btn('就近着陆','go:land:0','pin'))
   if(V.mode==='bell')buttons.push(btn('回餐车','go:room:1','train'))
   if(V.mode==='seat')buttons.push(btn('回到过道','go:room:1','walk'))
   if(V.mode==='roof'){
      if(V.roof===11)buttons.push(btn('进餐车','go:room:1','train'))
      if(V.roof===10)buttons.push(btn('回码头','go:place:0','walk'))
      buttons.push(btn('从这里起飞','go:fly:0','plane'))
   }
   if(V.mode==='car'&&!near.length)buttons.push(btn('下站下车','leave','train'))
   if(V.directions||coarse&&V.mode==='walk'&&!near.length)buttons.push(btn(V.gamerun?'慢走':'快跑','run','walk'))
   let k=flags.open||!$('speech').hidden||V.lock?'':buttons.join('')
   if(k!==keyAction){
      keyAction=k
      $('actions').innerHTML=k?'<div>'+k+'</div>':''
   }
   let show=!!(V.directions&&!flags.open)
   $('guidance').hidden=!show
   if(show){
      let d=V.directions
      let bar=d.end.name+'　<small>还剩 '+Math.ceil(max(0,d.L-d.progress))+' m</small><button data-do="stopwalking">停下</button>'
      if($('guidance').innerHTML!==bar)$('guidance').innerHTML=bar
   }
   const tip=$('tips')
   tip.textContent=label
   tip.style.opacity=k||flags.open||V.directions||V.lock||!$('speech').hidden||performance.now()-start>11200?0:1
 }
 function filmUi(){
   const c=V.cinema
   const tour=$('tour')
   tour.hidden=!c
   document.body.classList.toggle('film',!!c)
   if(!c){keyFilm='';return}
   const key=[c.duration,c.index,V.tourHold,effects.music].join()
   if(keyFilm!==key){
     keyFilm=key
     $('headFilm').innerHTML='<span>'+(c.duration===72?'霜窗舞曲':'极光驶过雪桥')+'　 /　 '+num2(c.index)+'</span>'+circle('close','exitFilm','结束导览')
     $('lyrics').innerHTML='<small>'+c.shot.subCaption+'</small>'+c.shot.caption
     $('playbar').innerHTML=circle(V.tourHold?'play':'pause','pause','暂停或继续')+'<span id="clockFace"></span><input type="range" id="seek" min="0" step=".05" max="'+c.duration+'" aria-label="导览进度"><span>'+timecode(c.duration)+'</span>'+circle(effects.music?'audio':'muted','filmSound','配乐开关')+circle('full','full','全屏')
   }
   $('clockFace').textContent=timecode(c.seconds)
   $('lyrics').style.opacity=c.caption
   if(!dragTimeline)$('seek').value=c.seconds
   $('splice').style.opacity=c.gate*.96
   $('black').style.opacity=c.fade
 }
 function ui(shot,now){
    filmUi()
    if((V.cinema||photo)&&now-activity>2900&&!V.tourHold&&!dragTimeline)document.body.classList.add('away')
    if(V.cinema)return
    $('splice').style.opacity=0;$('black').style.opacity=0
    if(clean)return
    tools()
    const r=shot.r,st=r.state
    const mode={view:'远眺',walk:'步行',car:'车内',seat:'随车',concert:'看台',fly:'飞行',bell:'车头',roof:'驻足',cruise:'伴飞'}[V.mode]
    let p=V.name||'冰川琉璃港'
    if(V.paused)p+=' · 暂停'
    const location='<b>'+p+'</b><small>'+mode+'　·　'+(V.mode==='walk'||V.mode==='car'?'视高 1.60 m':'海拔 '+Math.max(0,shot.b.eye[2]).toFixed(1)+' m')+'</small>'
    if($('location').innerHTML!==location)$('location').innerHTML=location
    $('compass').querySelector('svg').style.transform='rotate('+(-shot.cam.yaw/rad)+'deg)'
    const info=st.waiting?'停靠 · '+st.stop.name:'下一站 · '+st.next.name
    const time=st.waiting?Math.ceil(-st.u):Math.ceil(st.left)
    let count=V.paused?'候车中':time+' 秒后'+(st.waiting?'发车':'到达')
    let line=btn('<b>'+info+'</b><small>极夜号　'+count+'</small>','menu:train','train','')
    if($('rail').lastText!==line){$('rail').lastText=line;$('rail').innerHTML=line}
    actionBar(shot)
    const reader=$('reading'),part=Palace.H.salons?.[V.detail]
    reader.hidden=!(part&&!flags.open&&$('speech').hidden)
    if(part&&reader.slotIndex!==V.detail){
      reader.slotIndex=V.detail
      reader.firstElementChild.textContent=Palace.cameras[12+part.room].name+'　 /　 '+(V.detail%2+1)+' · 2'
      reader.querySelector('h2').textContent=part.title
      reader.lastElementChild.textContent=part.line
    }
    debug.hidden=!V.profile
    if(V.profile)debug.textContent=shot.stats.tris.toLocaleString()+' 面　'+shot.stats.draws+' 次绘制　'+shot.stats.activeLights+' 盏近灯'
 }
 async function snap(){
   const q=V.current
   if(!q||drawing)return
   drawing=true
   try{
     const ratio=innerWidth/innerHeight,w=Math.round(2560*min(1,ratio)),h=Math.round(w/ratio)
     graphics.draw(q.cam,q.t,{...q.opts,w,h})
     const blob=await new Promise(done=>canvas.toBlob(done,'image/png'))
     if(!blob)throw Error('浏览器无法生成快照')
     saveFile(blob,'冰川琉璃港_'+V.name+'_'+Date.now()+'.png')
     notice({message:'已保存干净画面　'+w+' × '+h})
   }catch(e){notice({message:e.message})}
   finally{drawing=false}
 }
 async function fullscreen(){
   try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
      else notice({message:'这台设备请用浏览器的全屏选项。'})
   }catch{notice({message:'这台设备请用浏览器的全屏选项。'})}
 }
 function menu(a,t){
    if(flags.open===a&&flags.tab===t)close()
    else panel(a,t)
 }
 function doCommand(cmd){
    const [name,a,b]=cmd.split(':'),i=Number(b??0)
    nose()
    if(name==='panorama')return lens.open(a==null?undefined:+a,b==='bridge')
    if(name==='menu')return menu(a,i)
    if(name==='tab')return panel(flags.open,+a)
    if(name==='close'||name==='quiet'){close();$('speech').hidden=true;return}
    if(name==='restore'){V.filmic=true;game.weather(1,2,0,false);refresh();return}
    if(name==='weather'){
       game.weather(a==='season'?i:null,a==='light'?i:null,a==='palette'?i:null,false)
       refresh();return
    }
    if(name==='pause'||name==='freeze'){game.moment();if(photo)cleanScreen(true,true);refresh();return}
    if(name==='quality'){V.quality=Number(a);refresh();return}
    if(name==='profile'){V.profile=!V.profile;refresh();return}
    if(name==='filmic'){V.filmic=!V.filmic;game.weather(null,null,null,false);refresh();return}
    if(name==='sound'){game.audio(a,!effects[a]);refresh();return}
    if(name==='filmSound')return game.audio('music',!effects.music)
    if(name==='mute'){for(let key in effects)game.audio(key,false);refresh();return}
    if(name==='backup'){
       saveFile(new Blob([JSON.stringify(memory,null,2)],{type:'application/json'}),'暖冬票_'+Date.now()+'.json')
       return
    }
    if(name==='import')return $('savefile')?.click()
    if(name==='localfile')return $('otherworld')?.click()
    if(name==='accept'&&imported){
       try{localStorage.setItem('glacierport.world.v1',JSON.stringify(imported));location.reload()}
       catch(e){notice({message:'此浏览器不允许存档。'})}
       return
    }
    if(name==='exitPortal'){
       $('portal')?.remove()
       if(sourceURL)URL.revokeObjectURL(sourceURL)
       sourceURL=null;inPreview=false;nose();game.score(true);return
    }
    if(name==='full')return fullscreen()
    if(name==='photo')return cleanScreen(true,true)
    if(name==='clean')return cleanScreen(false)
    if(name==='save')return snap()
    if(name==='zoomin'||name==='zoomout')return game.zoom(name==='zoomin'?-.115:.115)
    if(name==='more'){
       $('speech').hidden=false
       $('speech').innerHTML='<header><h2>就在身边</h2>'+circle('close','quiet','关闭')+'</header><div class="btnRow">'+V.current.near.map(q=>btn(q.title,'act:'+q.act+':'+q.i)).join('')+'</div>'
       return
    }
    if(name==='write'){
        let q=$('postmark')?.value
        if(!story.can('note',9,q)){notice({message:story.act('note',9,q)});return}
        $('speech').hidden=true;return game.action('note',9,q)
    }
    if(name==='talk')return game.action('meet',Number(a))
    if(name==='presents')return journal.conversation(+a,memory.collection.souvenirs.length?'把哪一份手信交给'+meta.world.residents[a].name+'？':'还没有手信。可以先去烘焙店的柜台前看看。',true)
    if(name==='gift')return game.action('gift',Number(a),i)
    if(name==='stopwalking'){V.directions=null;V.gamerun=false;return}
    if(name==='run'){V.gamerun=!V.gamerun;return}
    if(name==='skate'){V.skating=!V.skating;return}
    clearPanels()
    clean=false;photo=false;document.body.classList.remove('clean');$('photo').hidden=true
    if(name==='go')game.go(a,i)
    else if(name==='visit')game.visit(a,i)
    else if(name==='act')game.action(a,i)
    else if(name==='guide')game.guided(a,i)
    else if(name==='board')game.board()
    else if(name==='leave'){
       if(V.mode!=='car'&&V.mode!=='seat')game.go('room',1,true)
       game.leave()
    }else if(name==='next')game.next()
    else if(name==='exitFilm')V.tourLength===72?game.go('hall',7,true):game.go('view',0,true)
    else if(name==='flywalk')game.go(V.mode==='fly'?'land':'fly')
    else if(name==='walk')game.go('place',0)
    start=performance.now()
    keyAction='*';keyNav=''
 }
 function filePicked(el){
   const x=el.files?.[0]
   if(!x)return
   if(el.id==='savefile'){
     if(x.size>24000)return notice({message:'请选择由旅行册导出的小型 JSON 记录。'})
     x.text().then(text=>{
        let data=JSON.parse(text)
        if(data.version!=='glacierport.world.v1'||typeof data.collection!=='object'||!data.story)throw Error()
        let restored=WarmTicket.create(meta.world,{getItem(){return text}}).state
        imported=restored
        close()
        $('speech').hidden=false
        $('speech').innerHTML='<header><h2>恢复这份记录？</h2>'+circle('close','quiet','取消')+'</header><p>文件里有 '+restored.story.ticketsFound.length+' 张旧票、'+restored.story.met.length+' 位相识的朋友，恢复后会替换本机的进度。</p>'+btn('恢复并重新打开','accept','ticket','btn gold wide')
     }).catch(()=>notice({message:'这份文件不是冰川琉璃港的旅行记录。'}))
   }else if(el.id==='otherworld'){
     if(!/\.html?$/i.test(x.name)||x.size>260000000)return notice({message:'请选择独立的本地场景网页。'})
     close();inPreview=true;game.sound.stopScore()
     sourceURL=URL.createObjectURL(new Blob([x],{type:'text/html;charset=utf-8'}))
     const portal=document.createElement('div');portal.id='portal'
     portal.style.cssText='position:fixed;inset:0;z-index:12;background:#071a25'
     portal.innerHTML='<iframe title="转车台场景预览" sandbox="allow-scripts" style="width:100%;height:100%;border:none"></iframe><div style="position:fixed;top:8px;left:50%;transform:translateX(-50%)">'+btn('返回冰川琉璃港','exitPortal','home','pill')+'</div>'
     document.body.appendChild(portal);portal.firstChild.src=sourceURL
   }
 }
 let dragTimeline=false
 document.addEventListener('click',e=>{
   const button=e.target.closest('[data-do]')
   if(button&&!button.disabled){e.preventDefault();doCommand(button.dataset.do)}
 })
 document.addEventListener('input',e=>{
   if(e.target.id==='seek'){nose();game.seek(+e.target.value)}
 })
 document.addEventListener('change',e=>{
   if(e.target.type==='file')filePicked(e.target)
   dragTimeline=false
 })
 window.addEventListener('keydown',e=>{
   let key=e.code
   if(e.ctrlKey||e.altKey||e.metaKey||inPreview)return
   if(e.target.tagName==='TEXTAREA'&&key!=='Escape')return
   if(e.target.tagName==='INPUT'&&key!=='Escape'&&key!=='Space')return
   if(key==='Tab')return
   if(key==='Enter'&&e.target.tagName==='BUTTON')return
   if(key==='Escape'){
      e.preventDefault()
      if(clean)cleanScreen(false)
      else if(flags.open||!$('speech').hidden)clearPanels()
      else if(V.mode==='film')doCommand('exitFilm')
      else if(V.detail>=0)doCommand('act:backdetail:0')
      else if(V.directions)doCommand('stopwalking')
      else if(V.mode!=='view')doCommand('go:view:0')
      return
   }
   if(!/^(Key[ABEFSDGHIJKMNOPQRWZX]|Digit[0-4]|Space|Shift(Left|Right)|Arrow(Up|Down|Left|Right)|Slash|Enter|KeyC)$/.test(key))return
   e.preventDefault()
   if(e.repeat)return
   nose()
   if(key==='KeyF')return fullscreen()
   if(V.mode==='film'){
     if(key==='Space'||key==='KeyK')game.moment()
     if(key==='ArrowRight'||key==='ArrowLeft')game.seek(V.tourClock+(key==='ArrowRight'?4:-4))
     return
   }
   if(key==='KeyO')return doCommand('panorama')
   if(key==='KeyH')return cleanScreen(!clean)
   if(key==='KeyP')return snap()
   if(key==='KeyB'){
      game.weather(null,null,(V.palette+1)%SWATCHES.length,false)
      refresh();notice({message:'配色　'+SWATCHES[V.palette]});return
   }
   if(key==='KeyK')return game.moment()
   if(key==='KeyM')return doCommand('menu:walk:2')
   if(key==='KeyJ')return doCommand('menu:book')
   if(key==='Slash'||key==='KeyI')return doCommand('menu:help')
   if(key.startsWith('Digit')){const i=Number(key.at(-1));if(!i)doCommand('go:view:0');else{game.weather(i-1);refresh()}return}
   if(key==='KeyG')return doCommand('flywalk')
   if(key==='KeyR')return doCommand('walk')
   if(flags.open||!$('speech').hidden)clearPanels()
   if((key==='Space'||key==='Enter')&&V.mode!=='fly'){
      const first=V.current?.near[0]
      if(first)doCommand('act:'+first.act+':'+first.i)
      else if(V.mode==='view')doCommand('go:film:90')
      else if(V.mode==='seat')doCommand('go:room:1')
      return
   }
   V.keys.add(key)
 })
 function release(){
    V.stick=[0,0];V.veer=[0,0];V.keys.clear();V.lift=0
    dragTimeline=false
    const stick=$('joystick')?.firstElementChild
    if(stick)stick.style.transform=''
 }
 window.addEventListener('keyup',e=>V.keys.delete(e.code))
 window.addEventListener('blur',release)
 document.addEventListener('visibilitychange',()=>{
   if(inPreview)return
   if(document.hidden){
      release()
      if(V.mode==='film'&&!V.tourHold)game.moment()
      game.sound.set({wind:false,music:false,effects:false})
   }else{game.sound.set(effects);last=performance.now()}
 })
 const pointers=new Map()
 function pinch(){let [a,b]=pointers.values();return b?hypot(b.x-a.x,b.y-a.y):0}
 canvas.addEventListener('pointerdown',e=>{
   nose()
   if(flags.open||!$('speech').hidden){clearPanels();return}
   canvas.setPointerCapture(e.pointerId)
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY})
 })
 window.addEventListener('pointerdown',e=>{if(e.target.id==='seek')dragTimeline=true})
 window.addEventListener('pointermove',e=>{
    nose()
    let p=pointers.get(e.pointerId)
    if(!p||V.lock)return
    let a=pinch(),dx=e.clientX-p.x,dy=e.clientY-p.y
    p.x=e.clientX;p.y=e.clientY
    if(pointers.size>1){
       let b=pinch()
       if(b>6&&a>6)game.zoom(Math.log(a/b))
       p.multi=true;return
    }
    const factor=clamp(1.71/innerHeight,.00146,.00412)
    const sign=V.mode==='view'?-1:1
    game.turn(-dx*factor,sign*dy*factor*-1.)
 })
 function pointerEnd(e){
    let p=pointers.get(e.pointerId)
    if(p&&!p.multi&&pointers.size===1&&hypot(e.clientX-p.ox,e.clientY-p.oy)<4){
       if(V.mode==='film')nose()
       else if(clean&&!photo)cleanScreen(false)
       else if(!clean&&V.current?.near[0]){
         const front=V.current.b,ar=innerWidth/innerHeight
         const x=e.clientX/innerWidth*2-1,y=1.-e.clientY/innerHeight*2
         const target=unit(add(front.front,add(mul(front.right,x*ar/front.lens),mul(front.up,y/front.lens))))
         const hit=V.current.near.filter(q=>q.p).map(q=>({...q,a:dot(target,unit(sub(q.p,front.eye)))})).sort((a,b)=>b.a-a.a)[0]
         if(hit&&hit.a>.968)doCommand('act:'+hit.act+':'+hit.i)
       }
    }
    pointers.delete(e.pointerId);dragTimeline=false
 }
 window.addEventListener('pointerup',pointerEnd)
 window.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);release()})
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 canvas.addEventListener('wheel',e=>{e.preventDefault();game.zoom(clamp(e.deltaY*.00116,-.29,.29))},{passive:false})
 $('mobile').addEventListener('pointerdown',e=>{
    const pad=e.target.closest('.joy,.lift')
    if(!pad)return
    e.preventDefault();pad.setPointerCapture(e.pointerId)
    const box=pad.getBoundingClientRect()
    const drag=e=>{
       if(pad.dataset.rise){V.lift=+pad.dataset.rise;return}
       let x=(e.clientX-box.left-box.width*.5)/(box.width*.359),y=(e.clientY-box.top-box.height*.5)/(box.width*.359)
       const d=max(1,hypot(x,y))
       V.stick=[x/d,y/d];pad.firstElementChild.style.transform='translate('+x/d*24+'px,'+y/d*24+'px)'
    }
    drag(e);pad.addEventListener('pointermove',drag)
    pad.addEventListener('lostpointercapture',()=>{pad.removeEventListener('pointermove',drag);release()},{once:true})
 })
 const drawFrame=dt=>{
    V.ar=canvas.clientWidth/max(1,canvas.clientHeight)
    const a=game.frame(dt)
    ui(a,performance.now())
    return a.stats
 }
 const controls={graphics,game,journal,doCommand,
   render({eye=[0,-172,36],target=[0,8,23],fov=49,t=0,s=1,l,opts={}}={}){
     manual=true
     return graphics.draw(toCam(eye,target,fov),t,{...skyState(s,l),debug:true,scale:1,...opts})
   },
   sample(t,duration=90,opts={}){
      manual=true
      const q=GlacierTour.frame(t,duration)
      const stats=graphics.draw(q.cam,q.t,{...q.opts,...opts})
      return {stats,shot:q.index,title:q.shot.subCaption,text:q.shot.caption,gate:q.gate,fade:q.fade,caption:q.caption}
   },
   still(){manual=true},
   tick(dt=0){manual=true;return drawFrame(dt)},
   resume(){last=performance.now();manual=false}
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();manual=true;notice({message:'显卡连接中断，正在恢复场景。'})})
 canvas.addEventListener('webglcontextrestored',()=>location.reload())
 function breathe(now){
    if(!manual&&!drawing&&!document.hidden&&!inPreview){
       const delta=(now-last)/1000
       const dt=V.mode==='film'?clamp(delta,0,.164):clamp(delta,0,.085)
       if(dt>=.007){
          last=now
          try{drawFrame(dt)}catch(e){loadFailed(e);manual=true}
       }
    }
    requestAnimationFrame(breathe)
 }
 progress(.94,'点亮第一盏舷灯')
 const lens=crystalLens(game,graphics.gl,()=>{
   if(inPreview||drawing||V.cinema)return false
   if(clean)cleanScreen(false)
   release();pointers.clear();clearPanels();nose()
   game.sound.set({effects:false,wind:false,music:false})
   inPreview=true
   return true
 },()=>{
   inPreview=false
   release();pointers.clear();nose()
   if(!document.hidden)game.sound.set(effects)
   drawFrame(0)
   canvas.focus({preventScroll:true})
   last=performance.now()
 })
 window.port=controls
 function useHash(e){
   if(e&&lens.route(location.hash,false,e.oldURL))return
   if(inPreview)return
   const [anchor,...look]=location.hash.split('~')
   const m=anchor.match(/^#(hall|sit|room|place|roof|view|film|detail)-(\d{1,3})(?:-s([0-3]))?(?:-l([0-3]))?(?:-p([0-3]))?$/)
   if(!m)return
   const i=Number(m[2]),k=m[1]
   if(k==='film'&&![60,72,90].includes(i))return
   if(i>=({hall:Palace.cameras.length,sit:546,room:RoomList.length,detail:Palace.H.salons?.length||0,place:Destinations.length,roof:Landings.length,view:Views.length,film:91})[k])return
   if(m.slice(3).some(v=>v!=null)&&k!=='film'){
      game.weather(...m.slice(3).map(v=>v==null?null:Number(v)),false)
      V.from=null
   }
   clearPanels()
   if(!look.length||!lens.walkRoute(k+'-'+i,look.join('~')))game.go(k,i,true)
   nose()
 }
 window.addEventListener('hashchange',useHash)
 useHash()
 window.first=drawFrame(0)
 if(location.hash.startsWith('#pano-'))lens.route(location.hash,true)
 const ready=()=>{
    last=activity=start=performance.now()
    loader.hidden=true
    document.body.classList.remove('loading')
    document.body.dataset.ready='yes'
    requestAnimationFrame(breathe)
 }
 progress(1,'冰川琉璃港')
 requestAnimationFrame(ready)
}
portPreview().catch(loadFailed)

