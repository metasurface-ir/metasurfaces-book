(() => {
  const workshop = document.querySelector('.synthesis-full');
  if (!workshop) return;
'use strict';
const $=(s,root=workshop)=>root.querySelector(s), $$=(s,root=workshop)=>[...root.querySelectorAll(s)];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const wrap360=v=>((v%360)+360)%360;
const wrap180=v=>((v+180)%360+360)%360-180;
const fmt=(x,d=2)=>Math.abs(x)<1e-10?(0).toFixed(d):x.toFixed(d);
$$('form.quiz').forEach(form=>form.addEventListener('submit',e=>{e.preventDefault();let q;try{q=JSON.parse(form.dataset.quiz)}catch(_){return};const answer=$('input:checked',form);const feed=$('.feedback',form);if(!answer){feed.textContent='ابتدا یک گزینه را انتخاب کنید.';delete feed.dataset.good;return;}const idx=Number(answer.value);feed.textContent=q.feedback[idx];feed.dataset.good=String(idx===q.correct)}));
// Content models below are intentionally explanatory and distinct from a full-wave EM solver.
function labShell(title,inside,note=''){
 return `<h4>${title}</h4>${inside}${note?`<p class="lab-caption">${note}</p>`:''}`;
}

function initCompare(el){
 const data={forward:{a:'هندسه و مواد',b:'پاسخ موج',aSmall:'معلوم',bSmall:'مجهول',known:'ابعاد سلول، ماده و شرایط تابش',unknown:'فاز، دامنه و میدان خروجی',label:'تحلیل مستقیم'},inverse:{a:'پاسخ مطلوب',b:'هندسه و مواد',aSmall:'معلوم',bSmall:'مجهول',known:'جهت موج، فرکانس و قطبش هدف',unknown:'پاسخ سطحی و آرایش سلول‌ها',label:'سنتز معکوس'}};
 el.innerHTML=`<h4>مقایسه مسیر دو مسئله</h4><div class="v6-tabs" role="group" aria-label="نوع مسئله"><button type="button" data-comp="forward" aria-pressed="true">تحلیل مستقیم</button><button type="button" data-comp="inverse" aria-pressed="false">سنتز معکوس</button></div><div class="v6-visual-panel"><svg viewBox="0 0 610 178" role="img" aria-label="معلوم و مجهول در تحلیل مستقیم یا سنتز معکوس" id="v6-cmp-svg" xmlns="http://www.w3.org/2000/svg"></svg></div><div class="v6-compare-info"><div><small>داده‌های معلوم</small><strong id="v6-cmp-known"></strong></div><div><small>آنچه باید تعیین شود</small><strong id="v6-cmp-unknown"></strong></div></div>`;
 function update(m){const d=data[m];$$('[data-comp]',el).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.comp===m)));$('#v6-cmp-known',el).textContent=d.known;$('#v6-cmp-unknown',el).textContent=d.unknown;$('#v6-cmp-svg',el).innerHTML=`<defs><marker id="v6-cmp-arr" markerWidth="10" markerHeight="10" refX="8" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#326b98"/></marker></defs><rect x="15" y="19" width="233" height="128" rx="16" fill="#eaf2fb" stroke="#a2bed3"/><rect x="362" y="19" width="233" height="128" rx="16" fill="#e6f4ee" stroke="#a6d1c0"/><path d="M249 83H358" stroke="#326b98" stroke-width="5" marker-end="url(#v6-cmp-arr)"/><g font-family="Tahoma,Arial,sans-serif" text-anchor="middle"><text x="131" y="64" fill="#2e6486" font-size="15">${d.aSmall}</text><text x="131" y="101" fill="#164365" font-size="22" font-weight="700">${d.a}</text><text x="478" y="64" fill="#37836d" font-size="15">${d.bSmall}</text><text x="478" y="101" fill="#155b4c" font-size="22" font-weight="700">${d.b}</text><text x="304" y="170" font-size="13" fill="#607a8e">${d.label}</text></g>`;}
 $$('[data-comp]',el).forEach(b=>b.addEventListener('click',()=>update(b.dataset.comp)));update('forward');
}
function initRoadmap(el){
 const stages=[{name:'نیاز موج',sub:'مشخصات هدف',input:'خواسته مهندسی: بازتاب موج در زاویه ۴۵ درجه',output:'موج فرودی و موج خروجی با مشخصات روشن',meaning:'فرکانس، زاویه تابش، زاویه خروج و قطبش باید معلوم باشند.'},{name:'پاسخ سطحی',sub:'مدل سطح',input:'میدان ورودی و خروجی مطلوب',output:'توزیع فاز، دامنه یا پاسخ مرزی لازم',meaning:'اکنون مشخص می‌شود سطح در هر نقطه باید چه پاسخی ایجاد کند.'},{name:'پیاده‌سازی',sub:'هندسه و آرایه',input:'پاسخ سطحی موردنیاز',output:'انتخاب سلول، ابعاد و آرایش قابل ارزیابی',meaning:'پاسخ واقعی سلول‌ها و سپس آرایه کامل با هدف مقایسه می‌شود.'}];
 el.innerHTML=`<h4>از خواسته موجی تا هندسه</h4><div class="v6-stages" role="group" aria-label="مراحل سنتز"><button type="button" class="v6-stage" data-st="0" aria-pressed="true">۱. نیاز موج<small>مشخصات هدف</small></button><span class="v6-flow-arrow" aria-hidden="true">←</span><button type="button" class="v6-stage" data-st="1" aria-pressed="false">۲. پاسخ سطحی<small>مدل سطح</small></button><span class="v6-flow-arrow" aria-hidden="true">←</span><button type="button" class="v6-stage" data-st="2" aria-pressed="false">۳. پیاده‌سازی<small>سلول و آرایه</small></button></div><div class="v6-stage-detail" aria-live="polite"><h5 id="v6-r-title"></h5><p><strong>ورودی: </strong><span id="v6-r-in"></span></p><p><strong>خروجی: </strong><span id="v6-r-out"></span></p><p id="v6-r-why"></p></div><p class="v6-note">گام بعد، به نتیجه گام قبل نیاز دارد؛ با این حال محدودیت سلول‌ها می‌تواند طراح را به مرحله قبل برگرداند.</p>`;
 function update(i){let s=stages[i];$$('[data-st]',el).forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.st===i)));$('#v6-r-title',el).textContent=`گام ${i+1}: ${s.name}`;$('#v6-r-in',el).textContent=s.input;$('#v6-r-out',el).textContent=s.output;$('#v6-r-why',el).textContent=s.meaning;}
 $$('[data-st]',el).forEach(b=>b.addEventListener('click',()=>update(+b.dataset.st)));update(0);
}
function initWorkflow(el){
 el.innerHTML=labShell('از صورت‌مسئله تا نوع مسئله',`<div class="labgrid"><div class="lab-visual"><p class="small-label">صورت‌مسئله انتخاب‌شده</p><p id="wf-case"></p><div class="readout small"><span>داده معلوم</span><b id="wf-known"></b></div><div class="readout small" style="margin-top:10px"><span>مجهول</span><b id="wf-unknown"></b></div><p id="wf-why" class="vis-caption"></p></div><div class="lab-ctrl"><div class="control"><label for="wf-select">انتخاب سناریو</label><select id="wf-select"><option value="0">ابعاد پچ معلوم؛ محاسبه S11</option><option value="1">انحراف موج به ۳۰ درجه؛ یافتن هندسه</option><option value="2">کانون در فاصله ۱۰ سانتی‌متر؛ یافتن فاز</option></select></div><div class="readout"><span>دسته مسئله</span><b id="wf-type"></b></div></div></div>`);
 const a=[['سلول با ابعاد معلوم داریم و پاسخ آن را می‌خواهیم.','ابعاد و ماده','S11 و میدان پراکنده','مستقیم','ابتدا هندسه معلوم است؛ شبیه‌سازی پاسخ را می‌دهد.'],['جهت خروج موردنظر معلوم است؛ ساختار سطح را می‌خواهیم.','میدان ورودی و زاویه خروجی','فاز و هندسه مناسب','معکوس / سنتز','ابتدا پاسخ هدف، سپس پروفایل فاز، سپس سلول و اعتبارسنجی.'],['فاصله کانونی هدف معلوم است و باید پاسخ فاز را پیدا کنیم.','منبع و نقطه کانونی','پروفایل فاز و سلول','معکوس / سنتز','نیاز موج به نقشه فاز و سپس هندسه ترجمه می‌شود.']];
 function upd(){let x=a[Number($('#wf-select',el).value)];$('#wf-case',el).textContent=x[0];$('#wf-known',el).textContent=x[1];$('#wf-unknown',el).textContent=x[2];$('#wf-type',el).textContent=x[3];$('#wf-why',el).textContent=x[4]}$('#wf-select',el).addEventListener('change',upd);upd();
}


function initSteer(el){
 el.innerHTML=labShell('گرادیان فاز، زاویه بازتاب و گام سلول',`<div class="labgrid"><div class="lab-visual"><svg id="st-new-wave" role="img" aria-label="موج فرودی رو به پایین و موج بازتابی رو به بالا، هر دو در نیم‌فضای بالای فراسطح" viewBox="0 0 620 315"></svg><svg id="st-new-phase" role="img" aria-label="فاز موردنیاز سلول‌ها با فاصله فیزیکی قابل تغییر" viewBox="0 0 620 154"></svg><div class="readout"><span>گرادیان تأخیر فازِ بازتاب</span><b id="st-new-g"></b></div><div class="readout small" style="margin-top:10px"><span>اختلاف تأخیر فاز دو سلول مجاور</span><b id="st-new-d"></b></div><button class="btn secondary" type="button" id="st-new-play" aria-pressed="false">نمایش حرکت جبهه موج</button></div><div class="lab-ctrl"><div class="control"><label for="st-new-in">زاویه فرودی نسبت به عمود رو به پایین: <output id="st-new-in-v"></output>°</label><input id="st-new-in" type="range" min="-40" max="40" step="5" value="0"></div><div class="control"><label for="st-new-out">زاویه بازتاب نسبت به عمود رو به بالا: <output id="st-new-out-v"></output>°</label><input id="st-new-out" type="range" min="-65" max="65" step="5" value="30"></div><div class="control"><label for="st-new-lam">طول‌موج λ₀: <output id="st-new-lam-v"></output> mm</label><input id="st-new-lam" type="range" min="20" max="60" step="1" value="30"></div><div class="control"><label for="st-new-p">گام سلول p: <output id="st-new-p-v"></output> mm</label><input id="st-new-p" type="range" min="2" max="10" step="1" value="5"></div><p class="vis-caption">ابتدا زاویه بازتاب را تغییر دهید. سپس زاویه‌ها و طول‌موج را ثابت نگه دارید و فقط گام سلول را تغییر دهید.</p></div></div>`, 'نمای بالا، یک فراسطح بازتابیِ ایده‌آل را نشان می‌دهد: موج فرودی از بالا می‌رسد و موج بازتابی در همان نیم‌فضا دور می‌شود. رنگ سلول‌ها فقط فاز هدف را نشان می‌دهد؛ بازده یا کوپلینگ محاسبه نمی‌شود.');
 let shift=0,playing=false,raf=0,lastTime=0;
 const rad=x=>x*Math.PI/180, surfaceY=238;
 // In image coordinates +y is downward. Incidence travels +y; reflection travels -y.
 const frontLines=(ang,mode,col,delta)=>{
   const a=rad(ang),dx=Math.sin(a),dy=mode==='inc'?Math.cos(a):-Math.cos(a);
   const nx=-dy,ny=dx;
   let out='';
   for(let i=0;i<5;i++){
     const s=20+i*36+(mode==='inc'?-delta:delta);
     if(s<8||s>165)continue;
     const cx=310+(mode==='inc'?-s*dx:s*dx),cy=surfaceY+(mode==='inc'?-s*dy:s*dy);
     const half=30;
     out+=`<line x1="${cx-half*nx}" y1="${cy-half*ny}" x2="${cx+half*nx}" y2="${cy+half*ny}" stroke="${col}" stroke-width="3.3" opacity="0.60" stroke-linecap="round"/>`;
   }
   return out;
 };
 function render(){
   const ti=+$('#st-new-in',el).value,to=+$('#st-new-out',el).value,lam=+$('#st-new-lam',el).value,p=+$('#st-new-p',el).value;
   for(const k of ['in','out','lam','p'])$('#st-new-'+k+'-v',el).textContent=$('#st-new-'+k,el).value;
   const g=2*Math.PI/lam*(Math.sin(rad(to))-Math.sin(rad(ti))),dp=g*p*180/Math.PI;
   $('#st-new-g',el).textContent=`${fmt(g,5)} rad/mm`;
   $('#st-new-d',el).textContent=`${fmt(dp,2)}°`;
   const a=rad(ti),b=rad(to),D=148;
   const ix=310-D*Math.sin(a),iy=surfaceY-D*Math.cos(a);
   const ox=310+D*Math.sin(b),oy=surfaceY-D*Math.cos(b);
   const cells=Array.from({length:9},(_,i)=>{
     const px=310+(i-4)*(30+2.1*p),ph=(i-4)*dp;
     const hue=((210+ph)%360+360)%360;
     return `<rect x="${px-13}" y="233" width="26" height="11" rx="2" fill="hsl(${hue},66%,48%)" stroke="white" stroke-width="0.8"/>`;
   }).join('');
   $('#st-new-wave',el).innerHTML=`<defs><marker id="st-new-arr-in" markerWidth="9" markerHeight="9" refX="7" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="#18568f"/></marker><marker id="st-new-arr-ref" markerWidth="9" markerHeight="9" refX="7" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="#158774"/></marker><clipPath id="st-new-topclip"><rect x="20" y="10" width="580" height="222" rx="11"/></clipPath></defs><rect x="20" y="10" width="580" height="295" rx="15" fill="#edf6fc"/><rect x="20" y="248" width="580" height="57" fill="#dfe8ec"/><path d="M20 248H600" stroke="#9baeb9" stroke-width="1.5"/><path d="M310 20V238" stroke="#87a0b4" stroke-width="1.7" stroke-dasharray="6 6"/><path d="M310 74V33" stroke="#607e97" stroke-width="1.9"/><path d="M304 40L310 30L316 40" stroke="#607e97" stroke-width="1.9" fill="none"/><text x="323" y="43" font-size="13" fill="#43647e">+z</text><g clip-path="url(#st-new-topclip)">${frontLines(ti,'inc','#77a9d8',shift)}${frontLines(to,'ref','#6ac5ad',shift)}</g><path d="M${ix} ${iy}L310 234" stroke="#18568f" stroke-width="4.7" marker-end="url(#st-new-arr-in)" stroke-linecap="round"/><path d="M310 231L${ox} ${oy}" stroke="#158774" stroke-width="4.7" marker-end="url(#st-new-arr-ref)" stroke-linecap="round"/><rect x="57" y="239" width="506" height="7" rx="2" fill="#425d72"/>${cells}<text x="128" y="29" text-anchor="middle" font-size="16" font-weight="700" fill="#245b85">موج فرودی ↓</text><text x="490" y="29" text-anchor="middle" font-size="16" font-weight="700" fill="#187d6e">موج بازتابی ↑</text><text x="305" y="271" text-anchor="middle" font-size="13" fill="#526b7c">زیر فراسطح؛ در این مدل موج عبوری نداریم</text><text x="487" y="225" text-anchor="middle" font-size="13" fill="#385a71">فراسطح، z=0</text><text x="130" y="53" text-anchor="middle" direction="ltr" font-size="13" fill="#235f8f">θin = ${ti}°</text><text x="490" y="53" text-anchor="middle" direction="ltr" font-size="13" fill="#16806c">θout = ${to}°</text>`;
   const gap=27+2.2*p;
   const rects=Array.from({length:9},(_,i)=>{
     const px=310+(i-4)*gap,ang=((i-4)*dp%360+360)%360;
     const hue=((210+ang)%360+360)%360;
     return `<rect x="${px-13}" y="51" width="26" height="43" rx="4" fill="hsl(${hue},68%,51%)"><title>سلول ${i+1}، فاز هدف ${fmt(ang,1)} درجه</title></rect>`;
   }).join('');
   $('#st-new-phase',el).innerHTML=`<rect x="20" y="10" width="580" height="134" rx="13" fill="#f6f9fc"/><text x="310" y="29" text-anchor="middle" font-size="14" fill="#496b86">نمونه‌برداری فاز در راستای x با گام p</text>${rects}<path d="M70 106H550" stroke="#58728c" stroke-width="1.5"/><text x="68" y="127" font-size="12" fill="#526c82">−x</text><text x="532" y="127" font-size="12" fill="#526c82">+x</text><text x="310" y="128" font-size="12" fill="#526c82" text-anchor="middle">p=${p} mm   ΔΦ=${fmt(dp,1)}°</text>`;
 }
 function stop(){playing=false;cancelAnimationFrame(raf);const b=$('#st-new-play',el);b.textContent='نمایش حرکت جبهه موج';b.setAttribute('aria-pressed','false');}
 $('#st-new-play',el).addEventListener('click',()=>{if(playing){stop();return;}playing=true;const b=$('#st-new-play',el);b.textContent='توقف حرکت';b.setAttribute('aria-pressed','true');lastTime=0;const tick=now=>{if(!playing)return;if(lastTime)shift=(shift+(now-lastTime)*0.018)%36;lastTime=now;render();raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stop();});
 $$('input[type=range]',el).forEach(a=>a.addEventListener('input',render));render();
}
function initPhaseProfiles(el){
 el.innerHTML=labShell('سه خانواده توزیع فاز روی یک سطح',`<div class="labgrid"><div class="lab-visual"><svg id="prf-map" role="img" aria-label="نقشه دوبعدی توزیع فاز" viewBox="0 0 480 480"></svg><div class="prf-legend"><div class="prf-wheel"></div><div class="prf-legend-label"><span>۰°</span><span>۹۰°</span><span>۱۸۰°</span><span>۲۷۰°</span><span>۳۶۰°</span></div></div><div class="readout"><span>تأخیر فاز در نقطه (۳۰، ۳۰) میلی‌متر</span><b id="prf-val"></b></div><p class="vis-caption" id="prf-interpret"></p></div><div class="lab-ctrl"><div class="control"><label for="prf-type">نوع پاسخ موجی</label><select id="prf-type"><option value="steer">انحراف باریکه</option><option value="lens">عدسی تخت</option><option value="vortex">گردابه فازی</option></select></div><div class="control" id="prf-theta-wrap"><label for="prf-theta">زاویه خروج: <output id="prf-theta-v">30</output>°</label><input type="range" id="prf-theta" min="0" max="60" step="5" value="30"></div><div class="control" id="prf-f-wrap" hidden><label for="prf-f">فاصله کانونی F: <output id="prf-f-v">100</output> mm</label><input type="range" id="prf-f" min="60" max="200" step="10" value="100"></div><div class="control" id="prf-l-wrap" hidden><label for="prf-l">بار توپولوژیکی ℓ: <output id="prf-l-v">2</output></label><input type="range" id="prf-l" min="-3" max="3" step="1" value="2"></div><div class="readout small"><span>ساختار پروفایل</span><b id="prf-label"></b></div></div></div>`, 'رنگ‌ها نمایش دوری فاز در بازه صفر تا ۳۶۰ درجه‌اند؛ رنگ هیچ اطلاعاتی درباره دامنه، شدت یا بازده موج نمی‌دهد. نقطه مرکزی گردابه تعریف فاز یکتا ندارد.');
 function upd(){const type=$('#prf-type',el).value,theta=+$('#prf-theta',el).value,F=+$('#prf-f',el).value,L=+$('#prf-l',el).value;
 for(const k of ['theta','f','l'])$('#prf-'+k+'-v',el).textContent=$('#prf-'+k,el).value;
 $('#prf-theta-wrap',el).hidden=type!=='steer';$('#prf-f-wrap',el).hidden=type!=='lens';$('#prf-l-wrap',el).hidden=type!=='vortex';
 const k=2*Math.PI/30,deg=180/Math.PI;
 const phase=(x,y)=>type==='steer'?k*x*Math.sin(theta/deg):type==='lens'?k*(F-Math.sqrt(x*x+y*y+F*F)):(x===0&&y===0?NaN:L*Math.atan2(y,x));
 const n=25,size=15.2,left=50,top=50;let cells='';for(let j=0;j<n;j++){for(let i=0;i<n;i++){const x=(i-(n-1)/2)*5,y=((n-1)/2-j)*5,val=phase(x,y),angle=((val*deg)%360+360)%360;const fill=Number.isFinite(angle)?`hsl(${(210+angle)%360},69%,51%)`:'#e1e7ef';cells+=`<rect x="${left+i*size}" y="${top+j*size}" width="${size+0.3}" height="${size+0.3}" fill="${fill}"/>`;}}
 $('#prf-map',el).innerHTML=`<rect x="14" y="13" width="452" height="452" rx="14" fill="#f2f7fb"/><g>${cells}</g><rect x="${left}" y="${top}" width="${n*size}" height="${n*size}" fill="none" stroke="#4d6c86" stroke-width="1.8"/><path d="M${left+n*size/2} 48V${top+n*size+5}M48 ${top+n*size/2}H${left+n*size+5}" stroke="#e9f4ff" stroke-width="1.4" stroke-dasharray="5 6"/><circle cx="${left+n*size/2}" cy="${top+n*size/2}" r="4" fill="#ffffff" stroke="#1e4f76" stroke-width="2"/><text x="430" y="248" fill="#40647c" font-size="15">+x</text><text x="230" y="36" fill="#40647c" font-size="15">+y</text><text x="105" y="448" direction="ltr" fill="#4f6a83" font-size="12">−60</text><text x="410" y="448" direction="ltr" fill="#4f6a83" font-size="12">+60</text>`;
 const val=phase(30,30),ang=((val*deg)%360+360)%360;$('#prf-val',el).textContent=Number.isFinite(ang)?`${fmt(ang,2)}°`:'تعریف‌نشده';
 const titles={steer:'تغییر خطی فاز در راستای x',lens:'توزیع شعاعیِ وابسته به فاصله تا کانون',vortex:'تغییر زاویه‌ای فاز در پیرامون مرکز'};
 const notes={steer:'نوارهای موازی نشان می‌دهند فاز فقط با x تغییر می‌کند؛ تغییر زاویه خروج فاصله نوارها را تغییر می‌دهد.',lens:'حلقه‌ها اثر اختلاف مسیر نقاط سطح تا کانون را نشان می‌دهند؛ با تغییر F، الگوی فاز تغییر می‌کند.',vortex:'تعداد گردش‌های فاز در یک دور کامل برابر قدرمطلق ℓ است و علامت ℓ جهت گردش را تعیین می‌کند.'};
 $('#prf-label',el).textContent=titles[type];$('#prf-interpret',el).textContent=notes[type];
 }
 $$('input,select',el).forEach(a=>a.addEventListener('input',upd));upd();
}


function initGSTCJump(el){
 const examples=[
  {e:[0.8,0.8],h:[0.7,0.7],label:'پیوستگی؛ بدون پرش'},
  {e:[1.2,0.2],h:[0.7,0.7],label:'پرش میدان الکتریکی'},
  {e:[0.8,0.8],h:[1.0,0.25],label:'پرش میدان مغناطیسی'},
  {e:[-0.5,0.85],h:[0.8,-0.35],label:'تغییر جهت میدان'}
 ];
 let which='e', top=0.8, bottom=0.8;
 el.innerHTML=labShell('دو سوی مرز؛ اختلاف میدان را با چشم ببینید',`<div class="labgrid"><div class="lab-visual"><p class="v9-subtitle">نمای جانبی از صفحه z=0 و مؤلفه موازی سطح</p><svg id="gs-svg" viewBox="0 0 520 265" role="img" aria-label="اندازه و جهت میدان مماسی در دو سمت فراسطح"></svg><p class="v9-small" style="margin-top:4px">در مدل GSTC: پرش H با قطبش الکتریکی Pₛ و پرش E با قطبش مغناطیسی Mₛ مرتبط است.</p><div class="v9-result-grid"><div class="v9-stat"><span>پرش میدان: بالا − پایین</span><strong id="gs-delta"></strong></div><div class="v9-stat"><span>میدان میانگین</span><strong id="gs-avg"></strong></div></div><p id="gs-explain" class="v9-interpret" aria-live="polite"></p></div><div class="lab-ctrl"><div class="control"><label for="gs-field">کدام میدان را بررسی کنیم؟</label><select id="gs-field"><option value="e">میدان الکتریکی مماسی Eₜ</option><option value="h">میدان مغناطیسی مماسی Hₜ</option></select></div><div class="control"><label for="gs-case">حالت نمونه</label><select id="gs-case"><option value="0">دو طرف یکسان</option><option value="1">پرش Eₜ</option><option value="2">پرش Hₜ</option><option value="3">تغییر علامت میدان</option></select></div><div class="control"><label for="gs-plus">میدان بالای سطح: <output id="gs-plus-v"></output></label><input type="range" min="-1.5" max="1.5" step="0.05" id="gs-plus"></div><div class="control"><label for="gs-minus">میدان پایین سطح: <output id="gs-minus-v"></output></label><input type="range" min="-1.5" max="1.5" step="0.05" id="gs-minus"></div><p class="v9-small">اعداد بدون بُعد و صرفاً برای نمایش تعریف پرش و میانگین‌اند؛ این ابزار معادلات ماکسول را برای یک ساختار مشخص حل نمی‌کند.</p></div></div>`);
 const plus=$('#gs-plus',el),minus=$('#gs-minus',el),sel=$('#gs-field',el);
 function trig(p1,p2,col){let dx=p2-p1, len=Math.abs(dx); if(len<2)return `<circle cx="${p1}" cy="0" r="3.5" fill="${col}"/>`;let a=dx>0?1:-1;return `<line x1="${p1}" x2="${p2-a*8}" y1="0" y2="0" stroke="${col}" stroke-width="5" stroke-linecap="round"/><path d="M${p2} 0 L${p2-a*12} -7 L${p2-a*12} 7Z" fill="${col}"/>`}
 function draw(){let u=+plus.value,d=+minus.value,sym=which==='e'?'E':'H',delta=u-d,avg=(u+d)/2;$('#gs-plus-v',el).textContent=u.toFixed(2);$('#gs-minus-v',el).textContent=d.toFixed(2);$('#gs-delta',el).textContent=(delta>=0?'+':'')+delta.toFixed(2);$('#gs-avg',el).textContent=(avg>=0?'+':'')+avg.toFixed(2);let x0=252,scale=91;let arrow=(y,value,color)=>`<g transform="translate(0 ${y})">${trig(x0,x0+value*scale,color)}<circle cx="${x0}" cy="0" r="3" fill="#fff" stroke="#8196a6" stroke-width="1.5"/></g>`;
 $('#gs-svg',el).innerHTML=`<rect x="7" y="7" width="506" height="251" rx="13" fill="#f7fbfe"/><rect x="16" y="18" width="488" height="112" rx="8" fill="#eaf4fb"/><rect x="16" y="145" width="488" height="105" rx="8" fill="#fff5e9"/><rect x="25" y="130" width="470" height="15" rx="3" fill="#65879d"/><g stroke="#c8d6e1" stroke-width="1.5" stroke-dasharray="3 5"><path d="M${x0} 34V240"/></g>${arrow(85,u,'#1d6596')}${arrow(193,d,'#b3682d')}<g font-size="14" fill="#244b67"><text x="27" y="45">بالای سطح؛ z&gt;0</text><text x="27" y="171">پایین سطح؛ z&lt;0</text><text x="396" y="117">${sym}ₜ⁺</text><text x="396" y="218">${sym}ₜ⁻</text><text x="430" y="141" fill="#fff">z=0</text></g><text x="283" y="56" font-size="12" fill="#53758d">0</text><text x="282" y="185" font-size="12" fill="#89674b">0</text><text x="27" y="239" font-size="12" fill="#63798a">پیکان به چپ = مقدار منفی</text>`;
 $('#gs-explain',el).textContent=Math.abs(delta)<.0001?'هر دو سمت مقدار برابر دارند؛ پرش این مؤلفه صفر است.':`این بار میدان دو سمت یکسان نیست: پرش ${sym}ₜ برابر ${delta.toFixed(2)} و میانگین برابر ${avg.toFixed(2)} است. پرش، تفاضل دو سوی مرز است؛ نه اندازه خود میدان.`;
 }
 function preset(){let x=examples[+$('#gs-case',el).value];let vals=x[which];plus.value=vals[0];minus.value=vals[1];draw()}
 sel.addEventListener('change',()=>{which=sel.value;preset()});$('#gs-case',el).addEventListener('change',preset);
 [plus,minus].forEach(c=>c.addEventListener('input',draw));preset();
}
function initImpedance(el){
 let mag=1,phi=90,playing=false,frame=0,raf=null;
 const eta=377;
 el.innerHTML=labShell('از ضریب بازتاب تا امپدانس و توان',`<div class="labgrid"><div class="lab-visual"><p class="v9-subtitle">نقطه Γ در صفحه مختلط؛ دایره واحد مرز پسیو بودن است</p><svg id="imp-svg" viewBox="0 0 520 244" role="img" aria-label="صفحه مختلط ضریب بازتاب، دایره واحد، ناحیه پسیو و موقعیت Γ"></svg><div class="v9-result-grid"><div class="v9-stat"><span>امپدانس سطحی Zₛ</span><strong id="imp-z"></strong></div><div class="v9-stat"><span>توان بازتابی R=|Γ|²</span><strong id="imp-r"></strong></div></div><p class="v9-subtitle" style="margin-top:14px">موج فرودی و بازتابی در فاصله از سطح</p><svg id="imp-wave" viewBox="0 0 520 189" role="img" aria-label="موج فرودی و موج بازتابی با دامنه و فاز قابل تغییر"></svg><div class="v9-energy-rows" role="img" aria-label="دو نوار توان با مقیاس مشترک؛ فرودی در سطر اول و بازتابی در سطر دوم"><div class="v9-energy-row"><span>فرودی: ۱</span><div class="v9-energy-track"><span id="imp-meter-inc" style="width:39.0625%;background:#527eae"></span></div></div><div class="v9-energy-row"><span>بازتابی: <b id="imp-r-short"></b></span><div class="v9-energy-track"><span id="imp-meter-ref" style="width:0;background:#d88b42"></span></div></div></div><p class="v9-card-caption" id="imp-powertext"></p><p id="imp-status" class="v9-interpret" aria-live="polite"></p></div><div class="lab-ctrl"><div class="control"><label>سه نقطه مثال کتاب و یک حالت فاز خالص</label><div class="v9-presets" id="imp-presets"><button type="button" data-imp-preset="A">A: j</button><button type="button" data-imp-preset="B">B: 0.5</button><button type="button" data-imp-preset="C">C: 1.5</button><button type="button" data-imp-preset="P">فاز خالص</button></div></div><div class="control"><label for="imp-mag">اندازه |Γ|: <output id="imp-mag-val"></output></label><input id="imp-mag" type="range" min="0" max="1.6" step="0.01" value="1"></div><div class="control"><label for="imp-phase">فاز Γ: <output id="imp-phase-val"></output>°</label><input id="imp-phase" type="range" min="-180" max="180" step="1" value="90"></div><div class="readout small"><span>ضریب بازتاب مختلط</span><b id="imp-gamma"></b></div><button id="imp-animate" class="btn ghost" type="button" aria-pressed="false">پخش حرکت دو موج</button><p class="v9-small">می‌توانید نقطه Γ را با انگشت یا ماوس جابه‌جا کنید. برای دیدن اثر فاز، اندازه را ثابت نگه دارید؛ برای بررسی پسیو بودن، نقطه را از دایره واحد عبور دهید.</p></div></div>`, 'فرض محاسبه: صفحه زمین، تابش عمودی در فضای آزاد، یک کانال بازتابی و مدل امپدانس اسکالر. نمودارهای موج، نمایش آموزشیِ همان مدل یک‌بعدی‌اند.');
 const mCtl=$('#imp-mag',el),pCtl=$('#imp-phase',el);
 function pretty(v){return (Math.abs(v)<.00005?0:v).toFixed(2)}
 function selectPreset(name){let vals={A:[1,90],B:[.5,0],C:[1.5,0],P:[1,45]}[name];mag=vals[0];phi=vals[1];mCtl.value=mag;pCtl.value=phi;update(name)}
 function waves(){let t=frame,k=2*Math.PI/95;let samples=(a,phase,dir,y)=>{let pts=[];for(let x=35;x<=461;x+=4){let ang=(dir*k*(x-35))-t+phase;pts.push(`${x},${(y-18*a*Math.cos(ang)).toFixed(2)}`)}return pts.join(' ')};let d=phi*Math.PI/180;
 $('#imp-wave',el).innerHTML=`<rect x="6" y="6" width="508" height="177" rx="12" fill="#f8fbfe"/><path d="M32 61H466 M32 133H466" stroke="#d2dfeb" stroke-width="1.5" stroke-dasharray="4 5"/><polyline points="${samples(1,0,1,61)}" fill="none" stroke="#18568f" stroke-width="2.8"/><polyline points="${samples(mag,d,-1,133)}" fill="none" stroke="#bd5819" stroke-width="2.8"/><rect x="464" y="16" width="12" height="153" rx="3" fill="#8199ad"/><path d="M340 31H410" stroke="#18568f" stroke-width="3"/><path d="M410 31l-9 -5v10Z" fill="#18568f"/><path d="M410 107H340" stroke="#bd5819" stroke-width="3"/><path d="M340 107l9 -5v10Z" fill="#bd5819"/><g font-size="13" fill="#365977"><text x="42" y="22">فرودی؛ اندازه ۱</text><text x="42" y="101">بازتابی؛ اندازه ${pretty(mag)}</text><text x="480" y="92" transform="rotate(90 480 92)">سطح</text></g>`;
 }
 function update(selected){mag=+mCtl.value;phi=+pCtl.value;let angle=phi*Math.PI/180,re=mag*Math.cos(angle),im=mag*Math.sin(angle),den=(1-re)**2+im**2;$('#imp-mag-val',el).textContent=mag.toFixed(2);$('#imp-phase-val',el).textContent=phi.toFixed(0);$('#imp-gamma',el).textContent= Math.abs(im)<.005?pretty(re):Math.abs(re)<.005?(im<0?'−j':'j')+pretty(Math.abs(im)):`${pretty(re)} ${im<0?'−':'+'} j${pretty(Math.abs(im))}`;let R=mag*mag;$('#imp-r',el).textContent=`${(R*100).toFixed(1)}%`;
 let zRe=eta*(1-mag*mag)/den,zIm=eta*(2*im)/den;
 $('#imp-z',el).textContent=den<1e-8?'∞ Ω':(Math.abs(zRe)<.005?(zIm<0?'−j':'j')+pretty(Math.abs(zIm))+' Ω':Math.abs(zIm)<.005?pretty(zRe)+' Ω':`${pretty(zRe)} ${zIm<0?'−':'+'} j${pretty(Math.abs(zIm))} Ω`);
 $('#imp-status',el).textContent=mag>1+1e-6?`اندازه Γ از ۱ بیشتر است؛ R=${(R*100).toFixed(1)}٪. این پاسخ در مدل بازتابی تک‌کاناله به انرژی اضافی نیاز دارد.`:Math.abs(mag-1)<1e-6?'روی دایره واحد هستیم: R=۱۰۰٪. تغییر فازِ Γ توان را عوض نمی‌کند؛ امپدانس ایده‌آل راکتیو است.':`داخل دایره واحد هستیم: ${(R*100).toFixed(1)}٪ بازتاب و ${((1-R)*100).toFixed(1)}٪ جذب در این مدلِ بدون کانال دیگر.`;
 let cx=249,cy=127,r=78,px=cx+r*re,py=cy-r*im,pass=mag<=1,add=`<circle id="imp-dot" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="10" style="cursor:grab;touch-action:none" fill="${pass?'#157a67':'#bf5a37'}" stroke="#fff" stroke-width="3"/>`;
 $('#imp-svg',el).innerHTML=`<rect x="6" y="6" width="508" height="232" rx="12" fill="#f8fbfd"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#e8f5ee" stroke="#2b8a71" stroke-width="2" stroke-dasharray="7 4"/><path d="M60 ${cy}H460 M${cx} 18V228" stroke="#a9bdcd" stroke-width="1.5"/><g stroke="#d7e3eb" stroke-dasharray="3 5"><path d="M${cx-r} 20V229 M${cx+r} 20V229"/></g><path d="M${cx} ${cy}L${px.toFixed(1)} ${py.toFixed(1)}" stroke="#295c8a" stroke-width="3"/>${add}<g fill="#24475e" font-size="13"><text x="444" y="117">Re Γ</text><text x="256" y="24">Im Γ</text><text x="${cx+r-9}" y="142">1</text><text x="${cx-r-13}" y="142">−1</text><text x="${cx+8}" y="112">0</text><text x="28" y="43" fill="#1b735c">پسیو / بی‌اتلاف یا تلفاتی</text><text x="28" y="61" fill="#b1552d">بیرون دایره: فعال در مدل</text><text x="${Math.min(Math.max(px+10,18),475)}" y="${Math.min(Math.max(py-12,27),227)}" font-weight="700">Γ</text></g>`;
 $('#imp-meter-inc',el).style.width='39.0625%';$('#imp-meter-ref',el).style.width=`${Math.min(R/2.56*100,100)}%`;$('#imp-r-short',el).textContent=R.toFixed(2);$('#imp-powertext',el).textContent=`مقیاس هر دو نوار یکسان است (صفر تا ۲٫۵۶ برابر توان فرودی). خط‌چین، سطح توان یک‌واحدی را نشان می‌دهد.`;
 $$('[data-imp-preset]',el).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.impPreset===selected)));waves();
 }
 mCtl.addEventListener('input',()=>update(''));pCtl.addEventListener('input',()=>update(''));
 // Drag the gamma vector tip in the complex plane. This is a direct conceptual manipulation, not a full-wave solver.
 const plane=$('#imp-svg',el); let dragging=false;
 function moveDot(e){const box=plane.getBoundingClientRect(),x=(e.clientX-box.left)/box.width*520,y=(e.clientY-box.top)/box.height*244,dx=x-249,dy=127-y,rr=Math.min(1.6,Math.hypot(dx,dy)/78);let ang=Math.atan2(dy,dx)*180/Math.PI;if(rr>.02)pCtl.value=Math.round(ang);mCtl.value=rr.toFixed(2);update('');}
 plane.addEventListener('pointerdown',e=>{if(e.target.id==='imp-dot'){dragging=true;plane.setPointerCapture(e.pointerId);moveDot(e)}});
 plane.addEventListener('pointermove',e=>{if(dragging)moveDot(e)});
 plane.addEventListener('pointerup',e=>{if(dragging){dragging=false;if(plane.hasPointerCapture(e.pointerId))plane.releasePointerCapture(e.pointerId)}});
 plane.addEventListener('pointercancel',()=>{dragging=false});
 $$('[data-imp-preset]',el).forEach(b=>b.addEventListener('click',()=>selectPreset(b.dataset.impPreset)));
 const btn=$('#imp-animate',el);
 function stop(){playing=false;btn.textContent='پخش حرکت دو موج';btn.setAttribute('aria-pressed','false');if(raf!==null){cancelAnimationFrame(raf);raf=null}}
 btn.addEventListener('click',()=>{if(playing){stop();return}playing=true;btn.textContent='توقف حرکت دو موج';btn.setAttribute('aria-pressed','true');const tick=()=>{if(!playing)return;if(document.hidden||!el.closest('.unit').classList.contains('active')){stop();return}frame+=0.065;waves();raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick)});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 selectPreset('A');
}

function initLocalPeriodic54(el){
 el.innerHTML=labShell('همسایه‌های واقعی با همسایه‌های فرضی چه تفاوتی دارند؟',`<div class="labgrid"><div class="lab-visual"><p class="cal54-visual-label">آرایه واقعی: همسایه‌ها می‌توانند متفاوت باشند</p><svg id="lp54-real" viewBox="0 0 540 135" role="img" aria-label="نمای بالای پچ‌های آرایه واقعی با سلول مرکزی مشخص"></svg><p class="cal54-visual-label" style="margin-top:11px">مدل دوره‌ای سلول مرکزی: تمام همسایه‌ها یکسان فرض می‌شوند</p><svg id="lp54-periodic" viewBox="0 0 540 135" role="img" aria-label="نمای آرایه فرضی دوره‌ای با سلول‌های یکسان"></svg></div><div class="lab-ctrl"><div class="control"><label for="lp54-diff">میزان تفاوت اندازه همسایه‌ها: <output id="lp54-diffv"></output></label><input type="range" id="lp54-diff" min="0" max="100" step="10" value="60"></div><div class="readout small"><span>سلول مرکزی در هر دو مدل</span><b>طول پچ: ۲٫۶ میلی‌متر</b></div><p class="cal54-caption" id="lp54-note"></p><button class="btn secondary" id="lp54-reset" type="button">همسایه‌های یکسان را ببینید</button></div></div>`,'هر دو نما، مدل هندسی هستند؛ این ابزار تغییر عددی فاز بر اثر تزویج را محاسبه نمی‌کند.');
 const get=x=>el.querySelector(x), weights=[-0.9,0.65,-0.5,0,0.6,-0.7,0.9];
 function svgRow(diff,periodic){let out=`<rect x="8" y="5" width="524" height="125" rx="12" fill="#f4f8fc"/>`;
  for(let i=0;i<7;i++){let x=20+i*74,y=25,sz=Math.max(1.0,Math.min(3.8,2.6+(periodic?0:weights[i]*diff*1.45))),ww=sz/3.8*51;out+=`<rect x="${x}" y="24" width="65" height="81" rx="7" fill="${i===3?'#e5f5ee':'#e7f0f8'}" stroke="${i===3?'#3f9476':'#b4c9da'}" stroke-width="${i===3?'2.5':'1'}"/><rect x="${x+32.5-ww/2}" y="${64-ww/2}" width="${ww}" height="${ww}" rx="2" fill="#bc8445" stroke="#8e5e2e" stroke-width="1.3"/><text x="${x+32.5}" y="119" text-anchor="middle" font-size="11" fill="#4a6379">${i===3?'هدف':(i+1).toString()}</text>`;}
  return out;
 }
 function draw(){let d=+get('#lp54-diff').value;get('#lp54-diffv').textContent=`${d}٪`;get('#lp54-real').innerHTML=svgRow(d/100,false);get('#lp54-periodic').innerHTML=svgRow(d/100,true);get('#lp54-note').textContent=d===0?'اکنون همسایه‌های واقعی هم یکسان‌اند و فرضِ تکرار دوره‌ای از نظر هندسی با این آرایه تطابق دارد.':'با متفاوت شدن همسایه‌ها، فرض شبیه‌سازی سلول مرکزی دیگر دقیقاً با محیط واقعی آن برابر نیست. مقدار خطا را باید با حل میدان سنجید.';}
 get('#lp54-diff').addEventListener('input',draw);get('#lp54-reset').addEventListener('click',()=>{get('#lp54-diff').value='0';draw();});draw();
}
function initQuantize(el){
 const base=[20,70,130,185,240,290,340,15];
 const lib=[[1.0,0],[1.4,45],[1.8,90],[2.2,135],[2.6,180],[3.0,225],[3.4,270],[3.8,315]];
 let targets=base.slice();
 el.innerHTML=labShell('از فاز هدف تا طول پچ؛ هر انتخاب را خودتان امتحان کنید',`<div class="labgrid"><div class="lab-visual"><p class="cal54-visual-label">۱. فاز هدف و فاز انتخاب‌شده روی دایره</p><svg id="q54-wheel" viewBox="0 0 500 280" role="img" aria-label="دایره فاز با دو نشانگر فاز هدف و فاز انتخاب‌شده و اختلاف دایره‌ای"></svg><div class="cal54-legend"><span class="cal54-key"><i class="cal54-dot" style="background:#d36423"></i>فاز هدف</span><span class="cal54-key"><i class="cal54-dot" style="background:#16777e"></i>فاز انتخاب‌شده</span></div><p class="cal54-visual-label">۲. جدول کالیبراسیون: اندازه پچ و فاز متناظر</p><svg id="q54-curve" viewBox="0 0 500 265" role="img" aria-label="نمودار هشت نقطه فاز بازتاب برحسب طول پچ"></svg><p class="cal54-visual-label">۳. طول پچ‌های انتخاب‌شده در هشت موقعیت</p><svg id="q54-array" viewBox="0 0 500 122" role="img" aria-label="چیدمان تصویری هشت پچ مربعی با طول‌های انتخاب‌شده"></svg><div class="cal54-mini-grid"><div class="readout"><span>خطای فاز در این موقعیت</span><b id="q54-err"></b></div><div class="readout"><span>میانگین قدر مطلق خطا (۸ موقعیت)</span><b id="q-mae"></b></div></div></div><div class="lab-ctrl"><div class="control"><label for="q-index">انتخاب موقعیت از آرایه</label><select id="q-index">${base.map((_,i)=>`<option value="${i}">موقعیت ${i+1}</option>`).join('')}</select></div><div class="control"><label for="q-target">فاز هدف: <output id="q-target-val"></output> درجه</label><input type="range" id="q-target" min="0" max="359" step="1" value="20"></div><div class="control"><label for="q54-resolution">تعداد حالت‌های مجاز جدول</label><select id="q54-resolution"><option value="8">۸ حالت مثال کتاب (هر ۴۵ درجه)</option><option value="4">۴ حالت از همان جدول (هر ۹۰ درجه)</option></select></div><div class="readout small"><span>طول پچ منتخب</span><b id="q54-length"></b></div><div class="readout small"><span>فاز منتخب</span><b id="q54-selected"></b></div><p class="cal54-caption" id="q54-cause"></p><button class="btn secondary" id="q-reset" type="button">بازگشت به داده‌های مثال کتاب</button></div></div><p class="cal54-caption" style="margin-top:13px">در صفحه کوچک، جدول را افقی بکشید تا همه ستون‌ها دیده شوند.</p><div class="scroll-x"><table class="data-table" id="q-table"><thead><tr><th>موقعیت</th><th>فاز هدف</th><th>فاز انتخابی</th><th>طول پچ</th><th>خطای علامت‌دار</th></tr></thead><tbody></tbody></table></div>`,'حالت چهارگزینه‌ای فقط یک تمرین فرضی با حذف نیمی از انتخاب‌های همان جدول است. داده‌های کالیبراسیون از مثال کتاب‌اند؛ این نمودار، منحنی تجربی پیوسته یا شبیه‌سازی تمام‌موج نیست.');
 const get=s=>el.querySelector(s), wrap=d=>((d+180)%360+360)%360-180, rad=d=>d*Math.PI/180;
 const choose=(target,allowed)=>allowed.reduce((best,item)=>Math.abs(wrap(item[1]-target))<Math.abs(wrap(best[1]-target))?item:best,allowed[0]);
 const point=(angle,r,cx,cy)=>[cx+r*Math.cos(rad(angle-90)),cy+r*Math.sin(rad(angle-90))];
 function draw(){let idx=+get('#q-index').value,allowed=+get('#q54-resolution').value===8?lib:lib.filter((_,i)=>i%2===0),list=targets.map(t=>choose(t,allowed)),errs=targets.map((t,i)=>wrap(list[i][1]-t)),err=errs[idx],selected=list[idx],mae=errs.reduce((s,x)=>s+Math.abs(x),0)/8;
 get('#q-target-val').textContent=String(targets[idx]);get('#q54-selected').textContent=selected[1]+'°';get('#q54-length').textContent=selected[0].toFixed(1)+' mm';get('#q54-err').textContent=(err>0?'+':'')+err+'°';get('#q-mae').textContent=mae.toFixed(2)+'°';
 get('#q54-cause').textContent=`فاز هدف ${targets[idx]}° است و نزدیک‌ترین حالت مجاز ${selected[1]}°؛ فاصله کوتاه‌تر روی دایره فاز ${Math.abs(err)}° است.`;
 let cx=180,cy=139,r=91,wheel=`<rect width="500" height="280" rx="12" fill="#f5f9fd"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#a9c1d4" stroke-width="2.5"/>`;
 for(let a=0;a<360;a+=45){let [ax,ay]=point(a,r,cx,cy),[bx,by]=point(a,r-10,cx,cy);wheel+=`<path d="M${ax.toFixed(1)} ${ay.toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}" stroke="#aac0d0" stroke-width="1.5"/>`;}
 for(let a of [0,90,180,270]){let [x,y]=point(a,r+17,cx,cy);wheel+=`<text x="${x.toFixed(1)}" y="${(y+4).toFixed(1)}" text-anchor="middle" font-size="13" fill="#476a86">${a}°</text>`;}
 for(let p of allowed){let [x,y]=point(p[1],r,cx,cy);wheel+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="#7f9ab0"/>`;}
 let [tx,ty]=point(targets[idx],r-15,cx,cy),[sx,sy]=point(selected[1],r-15,cx,cy);
 wheel+=`<path d="M${cx} ${cy}L${tx.toFixed(1)} ${ty.toFixed(1)}" stroke="#d36423" stroke-width="3.6"/><path d="M${cx} ${cy}L${sx.toFixed(1)} ${sy.toFixed(1)}" stroke="#16777e" stroke-width="3.6"/><circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="6.5" fill="#d36423" stroke="white" stroke-width="2"/><circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="6" fill="#16777e" stroke="white" stroke-width="2"/>`;
 wheel+=`<rect x="306" y="63" width="174" height="143" rx="10" fill="#e9f2f9"/><text x="392" y="95" text-anchor="middle" font-size="15" font-weight="700" fill="#274e6b">موقعیت ${idx+1}</text><text x="392" y="124" text-anchor="middle" font-size="14" fill="#a45c0a">هدف: ${targets[idx]}°</text><text x="392" y="150" text-anchor="middle" font-size="14" fill="#126c65">انتخاب: ${selected[1]}°</text><text x="392" y="179" text-anchor="middle" font-size="14" font-weight="700" fill="#294b63">فاصله: ${Math.abs(err)}°</text>`;
 get('#q54-wheel').innerHTML=wheel;
 const xScale=L=>48+(L-1.0)/2.8*410, yScale=phase=>225-phase/315*178;
 let curve=`<rect width="500" height="265" rx="12" fill="#f5f9fd"/><path d="M48 24V225H466" fill="none" stroke="#718da3" stroke-width="1.7"/>`;
 for(let ph of [0,90,180,270]){let y=yScale(ph);curve+=`<path d="M48 ${y}H467" stroke="#d9e5ed" stroke-width="1"/><text x="36" y="${y+4}" text-anchor="end" font-size="12" fill="#53728a">${ph}°</text>`;}
 for(let L of [1,1.8,2.6,3.4]){let x=xScale(L);curve+=`<text x="${x}" y="242" text-anchor="middle" font-size="12" fill="#53728a">${L.toFixed(1)}</text>`;}
 curve+=`<text x="438" y="256" text-anchor="middle" font-size="12" fill="#53728a">L (mm)</text><text x="28" y="16" font-size="12" fill="#53728a">Φ</text>`;
 for(let [L,p] of lib){let x=xScale(L),y=yScale(p),isSelected=selected[0]===L,available=allowed.some(k=>k[0]===L);curve+=`<circle cx="${x}" cy="${y}" r="${isSelected?9:6}" fill="${isSelected?'#c78026':available?'#276b9e':'#cad7df'}" stroke="${isSelected?'#fff':'#f5f9fd'}" stroke-width="${isSelected?'3':'1.5'}"/><title>${L.toFixed(1)} mm → ${p}°</title>`;}
 curve+=`<rect x="280" y="21" width="185" height="48" rx="8" fill="#fff" stroke="#c8d9e5"/><text x="372" y="42" text-anchor="middle" font-size="12" fill="#294b65">پچ ${selected[0].toFixed(1)} mm</text><text x="372" y="59" text-anchor="middle" font-size="12" fill="#985913">فاز ${selected[1]}°</text>`;
 get('#q54-curve').innerHTML=curve;
 let arr=`<rect width="500" height="122" rx="12" fill="#f5f9fd"/>`;
 for(let i=0;i<8;i++){let x=10+i*60,w=list[i][0]/3.8*42,px=x+25-w/2;arr+=`<rect x="${x+1}" y="16" width="50" height="75" rx="6" fill="${i===idx?'#e2f4ed':'#e5edf5'}" stroke="${i===idx?'#2c9072':'#c2d5e4'}" stroke-width="${i===idx?'2.5':'1'}"/><rect x="${px}" y="${54-w/2}" width="${w}" height="${w}" rx="2" fill="#bd884e" stroke="#8a5c2c"/><text x="${x+26}" y="108" text-anchor="middle" font-size="11" fill="#41637e">${i+1}</text>`;}
 get('#q54-array').innerHTML=arr;
 get('#q-table tbody').innerHTML=targets.map((t,i)=>`<tr ${i===idx?'style="background:#e9f7f1"':''}><th>${i+1}</th><td class="num">${t}°</td><td class="num">${list[i][1]}°</td><td class="num">${list[i][0].toFixed(1)} mm</td><td class="num">${errs[i]>0?'+':''}${errs[i]}°</td></tr>`).join('');
 }
 function sync(){let idx=+get('#q-index').value;get('#q-target').value=targets[idx];draw();}
 get('#q-index').addEventListener('change',sync);
 get('#q-target').addEventListener('input',()=>{targets[+get('#q-index').value]=+get('#q-target').value;draw();});
 get('#q54-resolution').addEventListener('change',draw);
 get('#q-reset').addEventListener('click',()=>{targets=base.slice();get('#q-index').value='0';get('#q54-resolution').value='8';sync();});sync();
}


function initPB(el){
 el.innerHTML=labShell('PB Phase | چرخش، قطبش و سهم توان',`<div class="labgrid"><div class="lab-visual"><svg id="pb-svg" viewBox="0 0 470 250" role="img" aria-label="زاویه سلول و سهم فاز هندسی"></svg><svg id="pb56-components" viewBox="0 0 470 156" role="img" aria-label="اندازه نسبی مؤلفه هم‌قطبش و دگرقطبش"></svg><div class="pb56-labels"><div><span>فاز هندسی Cross-pol</span><strong id="pb-phase">−60°</strong></div><div><span>توان Cross-pol / توان فرودی</span><strong id="pb-eff">90.25%</strong></div></div><div class="pb56-power" aria-label="تراز سهم توان"><div id="pb56-cross" style="width:90.25%;background:#148b97"></div><div id="pb56-co" style="width:0%;background:#d36423"></div><div id="pb56-other" style="width:9.75%;background:#9aabbd"></div></div><div class="pb56-legend"><span><i style="background:#148b97"></i>Cross-pol <b id="pb56-cross-v"></b></span><span><i style="background:#d36423"></i>Co-pol <b id="pb56-co-v"></b></span><span><i style="background:#9aabbd"></i>سایر سهم‌ها <b id="pb56-other-v"></b></span></div><p id="pb56-insight" class="vis-caption"></p></div><div class="lab-ctrl"><div class="control"><label for="pb-angle">زاویه دوران θ: <output id="pb-angle-v">30</output>°</label><input id="pb-angle" type="range" min="0" max="180" step="1" value="30"></div><div class="control"><label for="pb-ret">اختلاف فاز دو محور Δφ: <output id="pb-ret-v">180</output>°</label><input id="pb-ret" type="range" min="0" max="180" step="5" value="180"></div><div class="pb56-actions"><button type="button" class="btn secondary" id="pb-angle-test">فقط دوران را تغییر بده</button><button type="button" class="btn secondary" id="pb-ret-test">فقط اختلاف فاز را تغییر بده</button></div><details class="pb56-more"><summary>تنظیمات تکمیلی: دست‌سانی و دامنه</summary><div class="control"><label for="pb-spin">دست‌سانی σ</label><select id="pb-spin"><option value="1">+۱ (LCP)</option><option value="-1">−۱ (RCP)</option></select></div><div class="control"><label for="pb-amp">اندازه پاسخ هر محور a: <output id="pb-amp-v">0.95</output></label><input id="pb-amp" type="range" min="0" max="1" step="0.01" value="0.95"></div></details><button type="button" class="btn secondary" id="pb-reset">بازگشت به مثال کتاب</button></div></div>`, 'دو دایره کوچک، اندازه نسبی مؤلفه‌های خروجی را نشان می‌دهند؛ جهت پیکان‌ها نمایشگر دست‌سانی در مبنای کتاب است. این مدل، پاسخ دو محور را هم‌دامنه فرض می‌کند.');
 function upd(){
  const theta=Number($('#pb-angle',el).value),sigma=Number($('#pb-spin',el).value),delta=Number($('#pb-ret',el).value),a=Number($('#pb-amp',el).value);
  $('#pb-angle-v',el).textContent=theta;$('#pb-ret-v',el).textContent=delta;$('#pb-amp-v',el).textContent=fmt(a,2);
  const ph=wrap180(-2*sigma*theta), cross=a*a*Math.sin(delta*Math.PI/360)**2,co=a*a*Math.cos(delta*Math.PI/360)**2,other=Math.max(0,1-cross-co),meaningful=cross>1e-7;
  $('#pb-phase',el).textContent=meaningful?`${fmt(ph,1)}°`:'نامعین: مؤلفه صفر';
  $('#pb-eff',el).textContent=`${fmt(cross*100,2)}%`;
  [['cross',cross],['co',co],['other',other]].forEach(([id,v])=>{$('#pb56-'+id,el).style.width=(v*100)+'%';$('#pb56-'+id+'-v',el).textContent=fmt(v*100,1)+'%';});
  $('#pb56-insight',el).textContent=!meaningful?'Cross-pol صفر است و فاز آن تعریف نمی‌شود.':Math.abs(delta-180)<1e-7?'با HWP ایده‌آل، سهم تبدیل با θ تغییر نمی‌کند؛ فاز PB تغییر می‌کند.':'اختلاف فاز دو محور، سهم توان تبدیل‌شده را تغییر می‌دهد.';
  const px=118,py=134,gr=315,gy=131,r=58,pa=ph*Math.PI/180,qx=gr+r*Math.cos(pa),qy=gy-r*Math.sin(pa);
  $('#pb-svg',el).innerHTML=`<defs><marker id="pb56-a" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L7 4L0 8Z" fill="#38718e"/></marker></defs>
  <rect x="6" y="6" width="458" height="238" rx="13" fill="#f5f9fd"/><text x="118" y="31" font-size="17" text-anchor="middle" fill="#234c6b" font-weight="700">دوران سلول</text><text x="315" y="31" font-size="17" text-anchor="middle" fill="#234c6b" font-weight="700">فاز PB</text>
  <circle cx="${px}" cy="${py}" r="91" fill="white" stroke="#e0eaf1"/><path d="M${px-83} ${py}H${px+83} M${px} ${py-83}V${py+83}" stroke="#bacbd9" stroke-width="1.5" stroke-dasharray="5 5"/>
  <g transform="translate(${px} ${py}) rotate(${-theta})"><rect x="-56" y="-16" width="112" height="32" rx="10" fill="#27729d" stroke="#134866" stroke-width="2"/><path d="M-46 0H46" stroke="#cae9f7" stroke-width="2.5" stroke-dasharray="7 5"/><text x="62" y="-9" font-size="15" fill="#25536e">u</text><text x="0" y="-29" font-size="15" fill="#25536e">v</text></g>
  <text x="118" y="228" font-size="13" text-anchor="middle" fill="#476b84">θ = ${theta}°</text>
  <circle cx="${gr}" cy="${gy}" r="${r}" stroke="#b8cddd" stroke-width="9" fill="white"/><circle cx="${gr}" cy="${gy}" r="${r-20}" stroke="#e8eef3" stroke-width="1" stroke-dasharray="3 6" fill="none"/>
  ${meaningful?`<path d="M${gr} ${gy}L${qx} ${qy}" stroke="#148b97" stroke-width="4" stroke-linecap="round" marker-end="url(#pb56-a)"/>`:''}<circle cx="${gr}" cy="${gy}" r="6" fill="#148b97"/>
  <text x="${gr}" y="${gy+92}" text-anchor="middle" font-size="16" fill="#315975">${meaningful?`${fmt(ph,0)}°`:'نامعین'}</text><text x="${gr}" y="${gy+115}" text-anchor="middle" font-size="12" fill="#647f91">Φ = −2σθ</text>`;
  function circleComponent(x,label,radius,color,dir,percent){let rr=Math.max(0,radius);let path=rr>1?`<circle cx="${x}" cy="69" r="${rr}" stroke="${color}" stroke-width="3" fill="none"/>`:'';
   let arc=rr>5?`<path d="M${x+rr*.78} ${69-rr*.62} A${rr} ${rr} 0 0 ${dir===1?1:0} ${x+rr} 69" fill="none" stroke="${color}" stroke-width="3.5"/>`:'';
   return `${path}${arc}<text x="${x}" y="125" fill="#35586c" text-anchor="middle" font-size="15" font-weight="700">${label}: ${fmt(percent*100,1)}%</text>`;
  }
  $('#pb56-components',el).innerHTML=`<rect x="6" y="5" width="458" height="146" rx="12" fill="#f7fafc"/><path d="M236 17V141" stroke="#dce7ef" stroke-width="2"/>
  <text x="119" y="24" text-anchor="middle" font-size="13" fill="#2b6480">Co-pol | همان دست‌سانی</text><text x="354" y="24" text-anchor="middle" font-size="13" fill="#936d37">Cross-pol | دست‌سانی مخالف</text>
  ${circleComponent(119,'Co',46*Math.sqrt(co),'#d36423',sigma,co)}${circleComponent(354,'Cross',46*Math.sqrt(cross),'#148b97',-sigma,cross)}
  <text x="235" y="145" text-anchor="middle" font-size="10.5" fill="#68839a">شعاع ∝ دامنه • سهم توان ∝ شعاع²</text>`;
 }
 $$('input,select',el).forEach(x=>x.addEventListener('input',upd));
 $('#pb-angle-test',el).addEventListener('click',()=>{$('#pb-angle',el).value=45;upd()});
 $('#pb-ret-test',el).addEventListener('click',()=>{$('#pb-ret',el).value=90;upd()});
 $('#pb-reset',el).addEventListener('click',()=>{$('#pb-angle',el).value=30;$('#pb-ret',el).value=180;$('#pb-spin',el).value=1;$('#pb-amp',el).value=.95;upd()});
 upd();
}
function initOptimize(el){
 const candidates=[{name:'طرح A',amp:.95,phi:20},{name:'طرح B',amp:.84,phi:70},{name:'طرح C',amp:.76,phi:105},{name:'طرح D',amp:.62,phi:145}];
 el.innerHTML=labShell('انتخاب طرح با تابع هزینه چندمعیاره',`<div class="labgrid"><div class="lab-visual"><div class="scroll-x"><table class="data-table" id="op-table"><thead><tr><th>طرح</th><th>دامنه</th><th>فاز</th><th>تابع هزینه</th></tr></thead><tbody></tbody></table></div><div class="readout"><span>طرح برتر بر اساس وزن انتخاب‌شده</span><b id="op-best"></b></div><p class="vis-caption" id="op-scores"></p></div><div class="lab-ctrl"><div class="control"><label for="op-weight">وزن نسبی خطای فاز: <output id="op-weight-v"></output></label><input id="op-weight" type="range" min="0" max="2" step="0.05" value="0.4"></div><div class="control"><label for="op-target-a">دامنه هدف: <output id="op-target-a-v"></output></label><input id="op-target-a" type="range" min="0.5" max="1" step="0.05" value="0.8"></div><div class="control"><label for="op-target-p">فاز هدف: <output id="op-target-p-v"></output>°</label><input id="op-target-p" type="range" min="0" max="180" step="5" value="90"></div></div></div>`, 'تمام داده‌های طرح‌های A تا D ساختگی‌اند. تابع آموزشی L=(a−atarget)²+w×[wrap(φ−φtarget)/180]² است؛ این ابزار نه حل‌گر موج است نه مدل جانشین آموزش‌دیده.');
 function upd(){let w=+$('#op-weight',el).value,a=+$('#op-target-a',el).value,phi=+$('#op-target-p',el).value;['weight','target-a','target-p'].forEach(id=>$('#op-'+id+'-v',el).textContent=$('#op-'+id,el).value);let scores=candidates.map(c=>({...c,cost:(c.amp-a)**2+w*(wrap180(c.phi-phi)/180)**2}));let best=scores.reduce((b,c)=>c.cost<b.cost?c:b,scores[0]);$('#op-table tbody',el).innerHTML=scores.map(s=>`<tr ${s.name===best.name?'style="background:#e9f8f0"':''}><th>${s.name}${s.name===best.name?' ✓':''}</th><td class="num">${fmt(s.amp)}</td><td class="num">${s.phi}°</td><td class="num">${fmt(s.cost,4)}</td></tr>`).join('');$('#op-best',el).textContent=best.name;$('#op-scores',el).textContent='بهترین طرح، کمترین مقدار تابع هزینه را دارد؛ این نتیجه فقط برای همین مجموعه فرضی و همین تعریف تابع هزینه معتبر است.'};$$('input',el).forEach(x=>x.addEventListener('input',upd));upd();
}
const labInits={localperiodic54:initLocalPeriodic54,gstc:initGSTCJump,phaseprofiles:initPhaseProfiles,compare:initCompare,roadmap:initRoadmap,workflow:initWorkflow,steer:initSteer,impedance:initImpedance,quantize:initQuantize,pb:initPB,optimize:initOptimize};
$$('[data-lab]').forEach(el=>{try{labInits[el.dataset.lab](el)}catch(err){el.innerHTML='<p>بارگذاری ابزار انجام نشد؛ متن، روابط و پاسخ‌های تشریحی همچنان در دسترس‌اند.</p>';}});

// True mouse/touch driven 3D orbital viewer for the first figure in 5-4.
// All vertices are generated procedurally; no remote 3D library or image texture.
(function initUnitCellOrbit54(){
 const root=document.getElementById('cell-orbit-54');
 if(!root)return;
 const canvas=root.querySelector('#orbit54-canvas');
 const ctx=canvas.getContext('2d');
 if(!ctx)return;
 const byId=id=>root.querySelector('#'+id);
 const pi=Math.PI, rad=d=>d*pi/180;
 const state={yaw:rad(38),pitch:rad(27),zoom:1,L:2.2,explode:0,layer:'',auto:false,held:false,ox:0,oy:0,travel:0,last:0,frame:0,activePreset:'iso'};
 const colors={patch:'#e2b252',dielectric:'#aed5e9',ground:'#a77b4b'};
 const layerTexts={patch:'پچ فلزی: با تغییر طول L، توزیع جریان و پاسخ تشدیدی سلول تغییر می‌کند.',dielectric:'زیرلایه دی‌الکتریک: جنس و ضخامت آن بر میدان و پاسخ سلول اثر می‌گذارد.',ground:'صفحه زمین: در ساختار بازتابی، مسیر عبور مستقیم موج را می‌بندد.'};
 function clamp(x,a,b){return Math.min(b,Math.max(a,x))}
 function fmt(n){return String(n.toFixed(1))}
 function colorShift(hex,b){const v=parseInt(hex.slice(1),16),r=(v>>16)&255,g=(v>>8)&255,bl=v&255;const scale=1+b;return `rgb(${Math.max(0,Math.min(255,Math.round(r*scale)))},${Math.max(0,Math.min(255,Math.round(g*scale)))},${Math.max(0,Math.min(255,Math.round(bl*scale)))})`}
 function box(x,y,z,w,h,d,key){
  const X=w/2,Z=d/2,b=y-h/2,t=y+h/2;
  const V=[[-X,b,-Z],[X,b,-Z],[X,b,Z],[-X,b,Z],[-X,t,-Z],[X,t,-Z],[X,t,Z],[-X,t,Z]].map(q=>[q[0]+x,q[1],q[2]+z]);
  return [{id:'top',vs:[7,6,5,4],n:[0,1,0]},{id:'bottom',vs:[0,1,2,3],n:[0,-1,0]},{id:'front',vs:[3,2,6,7],n:[0,0,1]},{id:'back',vs:[1,0,4,5],n:[0,0,-1]},{id:'right',vs:[2,1,5,6],n:[1,0,0]},{id:'left',vs:[0,3,7,4],n:[-1,0,0]}].map(f=>({key,id:f.id,normal:f.n,pts:f.vs.map(i=>V[i])}));
 }
 function resize(){
  const r=canvas.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
  if(!r.width||!r.height)return;
  canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);draw();
 }
 function draw(){
  const W=canvas.clientWidth,H=canvas.clientHeight;
  if(!W||!H)return;
  ctx.clearRect(0,0,W,H);
  const cy=Math.cos(state.yaw),sy=Math.sin(state.yaw),cp=Math.cos(state.pitch),sp=Math.sin(state.pitch);
  const camera=[sy*cp,sp,cy*cp],right=[cy,0,-sy],up=[-sy*sp,cp,-cy*sp];
  const size=Math.min(W*.195,H*.33)*state.zoom;
  const centerX=W*.50,centerY=H*.53;
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const project=p=>({x:centerX+dot(p,right)*size,y:centerY-dot(p,up)*size,depth:dot(p,camera)});
  // A faint grounding shadow provides spatial depth without implying a physical fourth layer.
  ctx.save();ctx.fillStyle='rgba(36,77,110,.07)';ctx.beginPath();ctx.ellipse(centerX,centerY+H*.30,W*.23,H*.038,0,0,2*pi);ctx.fill();ctx.restore();
  const sep=state.explode;
  const patchSize=3*state.L/5;
  const faces=[
    ...box(0,-.4325-sep*.62,0,3,.105,3,'ground'),
    ...box(0,-.08,0,3,.62,3,'dielectric'),
    ...box(0,.275+sep*.78,0,patchSize,.07,patchSize,'patch')
  ];
  const lit=[.46,.85,.30],ld=Math.hypot(...lit);for(let i=0;i<3;i++)lit[i]/=ld;
  let visible=[];
  for(const f of faces){
   if(dot(f.normal,camera)<=.001)continue;
   const ctr=f.pts.reduce((acc,p)=>acc.map((x,i)=>x+p[i]/4),[0,0,0]);
   visible.push({...f,screen:f.pts.map(project),depth:dot(ctr,camera)});
  }
  visible.sort((a,b)=>a.depth-b.depth);
  const strokes={patch:'#ae7123',dielectric:'#679bb7',ground:'#72502a'};
  for(const f of visible){
   const light=dot(f.normal,lit);
   let brightness=f.id==='top'?.10:f.id==='bottom'?-0.33:-.18;
   brightness+=light*.12;
   ctx.beginPath();f.screen.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();
   ctx.fillStyle=colorShift(colors[f.key],brightness);ctx.fill();
   ctx.strokeStyle=state.layer===f.key?'#0b8eaf':strokes[f.key];
   ctx.lineWidth=state.layer===f.key?3.3:1.25;ctx.stroke();
   if(f.id==='top' && f.key==='patch'){
    ctx.save();ctx.clip();let grad=ctx.createLinearGradient(f.screen[0].x,f.screen[0].y,f.screen[2].x,f.screen[2].y);
    grad.addColorStop(0,'rgba(255,255,255,.21)');grad.addColorStop(.48,'rgba(255,255,255,0)');grad.addColorStop(1,'rgba(107,68,14,.07)');ctx.fillStyle=grad;ctx.fill();ctx.restore();
   }
  }
  // Transparent dashed connections appear in exploded mode, clarifying layer alignment.
  if(sep>.06){
   ctx.save();ctx.strokeStyle='rgba(47,115,153,.42)';ctx.setLineDash([5,5]);ctx.lineWidth=1.4;
   const coords=[[-1.48,-1.48],[-1.48,1.48],[1.48,-1.48],[1.48,1.48]];
   for(const [x,z] of coords){const a=project([x,-.4-sep*.62,z]),b=project([x,-.39,z]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
   ctx.restore();
  }
  // Projected labels are tethered to points on the actual geometry, so they move correctly when orbiting.
  function label(text,p,dx,dy,accent){
   const q=project(p),lx=q.x+dx,ly=q.y+dy;ctx.save();ctx.font='600 12px Tahoma, Arial, sans-serif';
   const tw=ctx.measureText(text).width; const rw=tw+17,rh=26;
   const xx=clamp(lx-rw/2,8,W-rw-8), yy=clamp(ly-rh/2,55,H-rh-45);
   ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(xx+rw/2,yy+rh/2);ctx.strokeStyle='rgba(59,102,130,.40)';ctx.lineWidth=1;ctx.stroke();
   ctx.fillStyle=accent;ctx.beginPath();ctx.arc(q.x,q.y,3.3,0,2*pi);ctx.fill();
   ctx.fillStyle='rgba(255,255,255,.94)';ctx.strokeStyle='#d1e1eb';ctx.lineWidth=1;
   ctx.beginPath();ctx.roundRect(xx,yy,rw,rh,6);ctx.fill();ctx.stroke();ctx.fillStyle='#214c69';ctx.direction='rtl';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,xx+rw/2,yy+rh/2+1);ctx.restore();
  }
  const narrow=W<400;
  if(!narrow && state.pitch>-.9){
   label('پچ فلزی',[0,.31+sep*.78,0],W*.19,-H*.10,'#c98f27');
   label('دی‌الکتریک',[0,-.09,1.5],W*.17,H*.11,'#64aaca');
   label('صفحه زمین',[0,-.47-sep*.62,1.48],-W*.18,H*.14,'#8a653c');
  }
  if(state.layer){
   ctx.save();ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(13,H-60,Math.min(W-26,175),28);ctx.fillStyle='#29617d';ctx.font='600 12px Tahoma, Arial, sans-serif';ctx.direction='rtl';ctx.textAlign='right';
   const title={patch:'پچ فلزی',dielectric:'زیرلایه دی‌الکتریک',ground:'صفحه زمین'}[state.layer];ctx.fillText(title,Math.min(W-26,177),H-42);ctx.restore();
  }
  byId('orbit54-angle').textContent='چرخش: '+Math.round(((state.yaw*180/pi)%360+360)%360)+'°';
 }
 function preset(name){
  state.auto=false;byId('orbit54-spin').setAttribute('aria-pressed','false');byId('orbit54-spin').textContent='چرخش خودکار';
  const angles={iso:[rad(38),rad(27)],top:[rad(0),rad(89)],side:[rad(35),rad(2)],bottom:[rad(0),rad(-89)]};
  [state.yaw,state.pitch]=angles[name]||angles.iso;state.activePreset=name;
  const names={iso:'نمای سه‌بعدی',top:'نمای بالا',side:'نمای جانبی',bottom:'نمای زیر'};
  byId('orbit54-viewname').textContent=names[name]||'';
  root.querySelectorAll('[data-orbit54-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.orbit54View===name)));
  draw();
 }
 function redrawManual(){state.activePreset='';byId('orbit54-viewname').textContent='نمای آزاد';root.querySelectorAll('[data-orbit54-view]').forEach(b=>b.setAttribute('aria-pressed','false'));draw()}
 function stopAuto(){state.auto=false;byId('orbit54-spin').textContent='چرخش خودکار';byId('orbit54-spin').setAttribute('aria-pressed','false')}
 const onDown=e=>{canvas.focus({preventScroll:true});stopAuto();state.held=true;state.ox=e.clientX;state.oy=e.clientY;state.travel=0;canvas.setPointerCapture(e.pointerId);e.preventDefault()};
 canvas.addEventListener('pointerdown',onDown);
 canvas.addEventListener('pointermove',e=>{
  if(!state.held)return;
  const dx=e.clientX-state.ox,dy=e.clientY-state.oy;
  state.travel+=Math.abs(dx)+Math.abs(dy);state.ox=e.clientX;state.oy=e.clientY;
  state.yaw+=dx*.009;state.pitch=clamp(state.pitch-dy*.008,-pi/2+.02,pi/2-.02);
  redrawManual();e.preventDefault();
 });
 const endDrag=e=>{state.held=false};
 canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);canvas.addEventListener('lostpointercapture',endDrag);
 canvas.addEventListener('wheel',e=>{if(document.activeElement!==canvas)return;e.preventDefault();state.zoom=clamp(state.zoom*Math.exp(-e.deltaY*.0015),.68,1.75);draw()},{passive:false});
 canvas.addEventListener('keydown',e=>{
  const dirs={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]};
  if(dirs[e.key]){e.preventDefault();stopAuto();state.yaw+=dirs[e.key][0];state.pitch=clamp(state.pitch+dirs[e.key][1],-pi/2+.02,pi/2-.02);redrawManual()}
  else if(e.key==='+'||e.key==='='){e.preventDefault();state.zoom=clamp(state.zoom*1.1,.68,1.75);draw()}
  else if(e.key==='-'){e.preventDefault();state.zoom=clamp(state.zoom/1.1,.68,1.75);draw()}
 });
 byId('orbit54-l').addEventListener('input',e=>{state.L=+e.target.value;byId('orbit54-l-value').textContent=fmt(state.L)+' mm';byId('orbit54-patch-param').textContent='L = '+fmt(state.L)+' mm';draw()});
 byId('orbit54-explode').addEventListener('input',e=>{state.explode=+e.target.value/100;byId('orbit54-explode-value').textContent=Math.round(state.explode*100)+'٪';draw()});
 root.querySelectorAll('[data-orbit54-view]').forEach(b=>b.addEventListener('click',()=>preset(b.dataset.orbit54View)));
 root.querySelectorAll('[data-orbit54-layer]').forEach(b=>b.addEventListener('click',()=>{
  state.layer=state.layer===b.dataset.orbit54Layer?'':b.dataset.orbit54Layer;
  root.querySelectorAll('[data-orbit54-layer]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.orbit54Layer===state.layer)));
  byId('orbit54-layer-info').textContent=layerTexts[state.layer]||'برای بررسی اجزای سلول، روی نام هر لایه بزنید یا مدل را بچرخانید.';
  draw();
 }));
 byId('orbit54-reset').addEventListener('click',()=>{stopAuto();state.zoom=1;state.explode=0;state.L=2.2;byId('orbit54-l').value='2.2';byId('orbit54-l-value').textContent='2.2 mm';byId('orbit54-patch-param').textContent='L = 2.2 mm';byId('orbit54-explode').value='0';byId('orbit54-explode-value').textContent='۰٪';preset('iso')});
 let lastFrame=0;
 byId('orbit54-spin').addEventListener('click',()=>{
  state.auto=!state.auto;byId('orbit54-spin').textContent=state.auto?'توقف چرخش':'چرخش خودکار';byId('orbit54-spin').setAttribute('aria-pressed',String(state.auto));lastFrame=0;
  if(state.auto)requestAnimationFrame(animate);
 });
 function animate(now){
  if(!state.auto||document.hidden)return;
  const dt=lastFrame?Math.min(60,now-lastFrame):16;lastFrame=now;
  state.yaw+=dt*.00045;redrawManual();
  requestAnimationFrame(animate);
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAuto()});
 if('ResizeObserver' in window){new ResizeObserver(resize).observe(canvas)} else window.addEventListener('resize',resize);
 requestAnimationFrame(resize);preset('iso');
})();

(function initPolarization56(){
 const root=document.querySelector('.pol56'), svg=document.getElementById('pol56-plot'); if(!root||!svg)return;
 let mode='linear',playing=false,phase=0,raf=0,last=0;
 const $=s=>root.querySelector(s), PI=Math.PI, cx=210,cy=122,scale=94;
 const xy=(kind,t)=>kind==='linear'?[Math.cos(t),.72*Math.cos(t)]:kind==='circular'?[Math.cos(t),Math.sin(t)]:[Math.cos(t),.48*Math.sin(t)];
 function draw(){let ds=[];for(let i=0;i<=120;i++){let [x,y]=xy(mode,2*PI*i/120);ds.push((i?'L':'M')+(cx+x*scale).toFixed(1)+' '+(cy-y*scale).toFixed(1));}
  $('#pol56-trace').setAttribute('d',ds.join(' '));let [x,y]=xy(mode,phase),px=cx+x*scale,py=cy-y*scale;
  $('#pol56-vector').setAttribute('d',`M${cx} ${cy} L${px} ${py}`);$('#pol56-dot').setAttribute('cx',px);$('#pol56-dot').setAttribute('cy',py);
  const data={linear:['Linear','نوک E روی یک خط حرکت می‌کند.','Linear: راستای میدان ثابت است.'],circular:['Circular','نوک E یک دایره می‌سازد.','Circular: دو مؤلفه هم‌اندازه با اختلاف فاز ۹۰°'],elliptical:['Elliptical','نوک E یک بیضی می‌سازد.','Elliptical: دو مؤلفه با اندازه متفاوت']};
  $('#pol56-kind').textContent=data[mode][0];$('#pol56-description').textContent=data[mode][1];$('#pol56-live').textContent=data[mode][2];
 }
 function frame(time){if(!playing)return; if(last)phase+=(time-last)*.0019;last=time;draw();raf=requestAnimationFrame(frame)}
 function stop(){playing=false;last=0;cancelAnimationFrame(raf);$('#pol56-play').textContent='پخش حرکت میدان';$('#pol56-play').setAttribute('aria-pressed','false')}
 root.querySelectorAll('[data-pol-kind]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.polKind;phase=0;root.querySelectorAll('[data-pol-kind]').forEach(k=>{const on=k===b;k.classList.toggle('active',on);k.setAttribute('aria-pressed',String(on))});draw()}));
 $('#pol56-play').addEventListener('click',()=>{if(playing){stop();return;}playing=true;last=0;$('#pol56-play').textContent='توقف حرکت';$('#pol56-play').setAttribute('aria-pressed','true');raf=requestAnimationFrame(frame)});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches){$('#pol56-play').textContent='پخش حرکت (اختیاری)'}
 draw();
})();

// Zoom static scientific figures without network requests or third-party libraries.
(function enableFigure56Zoom(){
 const figures=document.querySelectorAll('#lesson-6-content .v22-figure');
 if(!figures.length || typeof HTMLDialogElement==='undefined')return;
 const modal=document.createElement('dialog');modal.id='figure56-dialog';
 modal.setAttribute('aria-label','بزرگ‌نمایی شکل علمی');
 modal.innerHTML='<div class="figure56-dialog-bar"><strong>نمای بزرگ‌شده شکل</strong><button type="button" id="figure56-dialog-close">بستن ✕</button></div><div class="figure56-scroll"><img alt=""/></div>';
 workshop.appendChild(modal);
 const img=modal.querySelector('img');
 modal.querySelector('button').addEventListener('click',()=>modal.close());
 modal.addEventListener('click', e=>{if(e.target===modal)modal.close()});
 figures.forEach(figure=>{
  const trigger=figure.querySelector('.fig56-zoom');const original=figure.querySelector('img');
  if(!trigger||!original)return;
  trigger.addEventListener('click',()=>{img.src=original.src;img.alt=original.alt;modal.showModal()});
 });
})();
})();
