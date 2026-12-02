(() => {
  'use strict';
  const radians = Math.PI / 180;
  const wrap = degrees => (degrees % 360 + 360) % 360;
  const signed = degrees => wrap(degrees + 180) - 180;
  const library = [[1, 0], [1.4, 45], [1.8, 90], [2.2, 135], [2.6, 180], [3, 225], [3.4, 270], [3.8, 315]];
  const candidates = [['A', .95, 20], ['B', .84, 70], ['C', .76, 105], ['D', .62, 145]];
  const phaseColors = ['#19568e', '#1d9eac', '#eb8e46', '#a7337a', '#19568e']
    .map(hex => hex.match(/[\da-f]{2}/g).map(hexByte => parseInt(hexByte, 16)));

  function phaseColor(degrees) {
    const index = wrap(degrees) / 90;
    const bin = Math.floor(index);
    const color = phaseColors[bin].map((value, i) => Math.round(value + (phaseColors[bin + 1][i] - value) * (index - bin)));
    return 'rgb(' + color.join(',') + ')';
  }

  for (const root of document.querySelectorAll('[data-synthesis]')) {
    if (!root.dataset.synthesis) {
      const params = new URLSearchParams(location.search);
      root.dataset.synthesis = params.get('activity') || 'phase';
      document.documentElement.lang = params.get('lang') || (location.pathname.includes('/fa/') ? 'fa' : 'en');
      document.documentElement.dir = document.documentElement.lang === 'fa' ? 'rtl' : 'ltr';
    }
    const language = root.lang || document.documentElement.lang;
    const tr = (en, fa) => language === 'fa' ? fa : en;
    const format = (number, digits = 2) => new Intl.NumberFormat(language, {maximumFractionDigits: digits}).format(number);
    const angle = number => format(number, 1) + '°';
    const control = key => root.querySelector('[data-control="' + key + '"]');
    const value = key => Number(control(key).value);
    const type = key => control(key).value;
    const slider = (key, label, min, max, initial, step = 1) =>
      `<label><span>${label} <bdi data-value="${key}"></bdi></span><input type="range" data-control="${key}" min="${min}" max="${max}" step="${step}" value="${initial}"></label>`;
    const select = (key, label, options) =>
      `<label>${label}<select data-control="${key}">${options.map(([id,text])=>`<option value="${id}">${text}</option>`).join('')}</select></label>`;
    const readouts = labels => `<div class="activity-readouts">${labels.map(([key,label])=>`<span>${label}<output data-result="${key}"></output></span>`).join('')}</div>`;
    const show = (key, text) => { root.querySelector('[data-result="' + key + '"]').textContent = text; };
    const plot = label => `<canvas width="400" height="200" role="img" aria-label="${label}"></canvas>`;
    const controls = html => `<div class="activity-controls">${html}</div>`;
    const table = labels => `<div class="table-wrapper"><table><thead><tr>${labels.map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead><tbody></tbody></table></div>`;
    const rows = (items, selected) => { root.querySelector('tbody').innerHTML = items.map((row,i)=>
      `<tr ${i===selected?'data-selected':''}>${row.map(x=>`<td><bdi>${x}</bdi></td>`).join('')}</tr>`).join(''); };
    const context = () => {
      const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
      ctx.clearRect(0,0,canvas.width,canvas.height);
      return ctx;
    };
    const color = name => getComputedStyle(root).getPropertyValue('--activity-'+name).trim();
    let update;

    switch (root.dataset.synthesis) {
      case 'phase': {
        root.innerHTML = controls(
          select('mode',tr('Profile','نوع توزیع'),[['steer',tr('Steering','انحراف')],['focus',tr('Focusing','تمرکز')],['vortex',tr('Vortex','گردابه')]]) +
          slider('incoming',tr('Incidence (°)','زاویهٔ فرود (°)'),-60,60,0) +
          slider('outgoing',tr('Reflection (°)','زاویهٔ بازتاب (°)'),-70,70,30) +
          slider('pitch',tr('Pitch (mm)','گام (میلی‌متر)'),3,20,5) +
          slider('distance',tr('Focal length (mm)','فاصلهٔ کانونی (میلی‌متر)'),20,150,60) +
          slider('charge',tr('Vortex charge','بار گردابه'),-4,4,1)) +
          plot(tr('Wrapped phase lag across the surface','نقشهٔ تأخیر فاز روی سطح')) +
          '<div class="phase-legend">0° <span></span> 360°</div>' +
          readouts([['value',tr('Lag at (30, 30) mm','تأخیر در نقطهٔ (۳۰، ۳۰) میلی‌متر')],['step',tr('Lag step along x at y = 30 mm','اختلاف تأخیر در راستای x در y = ۳۰ میلی‌متر')]]);
        update = () => {
          const mode = type('mode'), step = value('pitch');
          const slope = 360/30*(Math.sin(value('outgoing')*radians)-Math.sin(value('incoming')*radians));
          const f = value('distance'), ell = value('charge');
          const lag = (x,y) => mode==='steer'?slope*x:mode==='focus'?360/30*(f-Math.hypot(x,y,f)):ell*Math.atan2(y,x)/radians;
          for (const key of ['incoming','outgoing','distance','charge']) {
            control(key).closest('label').hidden = !(mode==='steer' && ['incoming','outgoing'].includes(key) ||
              mode==='focus' && key==='distance' || mode==='vortex' && key==='charge');
          }
          const ctx=context(), columns=40, lines=20;
          for(let row=0;row<lines;row++) for(let col=0;col<columns;col++){
            ctx.fillStyle=phaseColor(lag((col-columns/2+.5)*step,(lines/2-row-.5)*step));
            ctx.fillRect(col*10,row*10,10,10);
          }
          if(mode==='vortex') ctx.clearRect(198,98,4,4);
          show('value',angle(wrap(lag(30,30))));
          show('step',angle(lag(30+step,30)-lag(30,30)));
        };
        break;
      }
      case 'sheet': {
        root.innerHTML = '<div class="activity-presets"><button type="button" data-preset="i">Γ = i</button><button type="button" data-preset="half">Γ = 0.5</button><button type="button" data-preset="active">Γ = 1.5</button></div>' +
          controls(slider('mag',tr('Reflection magnitude','اندازهٔ ضریب بازتاب'),0,1.6,1,.05) +
          slider('arg',tr('Signed argument (°)','آرگومان علامت‌دار (°)'),-180,180,90)) +
          plot(tr('Reflection coefficient relative to the unit circle','ضریب بازتاب نسبت به دایرهٔ واحد')) +
          readouts([['z',tr('Surface impedance (Ω)','امپدانس سطحی (اهم)')],['power',tr('Reflected power fraction','سهم توان بازتابی')],['balance',tr('Power balance','موازنهٔ توان')]]);
        const presets={i:[1,90],half:[.5,0],active:[1.5,0]};
        root.addEventListener('click',event=>{
          const choice=event.target.dataset.preset;
          if(!choice) return;
          [control('mag').value,control('arg').value]=presets[choice];
          refresh();
        });
        update=()=>{
          const m=value('mag'), phi=value('arg')*radians, x=m*Math.cos(phi), y=m*Math.sin(phi);
          const den=(1-x)**2+y*y, eta=120*Math.PI;
          const real=eta*(1-m*m)/den, imag=eta*2*y/den;
          show('z',den<1e-12?'∞':format(real)+' '+(imag<0?'−':'+')+' i '+format(Math.abs(imag)));
          show('power',format(m*m,3));
          show('balance',m>1?tr('Requires gain','به بهره نیاز دارد'):tr('Absorbed fraction','سهم جذب')+' '+format(1-m*m,3));
          const ctx=context();
          ctx.strokeStyle=color('teal');
          ctx.beginPath();ctx.arc(200,100,54,0,2*Math.PI);ctx.stroke();
          ctx.beginPath();ctx.moveTo(106,100);ctx.lineTo(294,100);ctx.moveTo(200,7);ctx.lineTo(200,193);ctx.stroke();
          ctx.fillStyle=color('orange');ctx.beginPath();ctx.arc(200+54*x,100-54*y,6,0,2*Math.PI);ctx.fill();
        };
        break;
      }
      case 'library': {
        root.innerHTML = controls(slider('target',tr('Target lag (°)','تأخیر هدف (°)'),0,359,340) +
          select('count',tr('Allowed states','تعداد حالت‌های مجاز'),[[8,tr('Eight','هشت')],[4,tr('Four','چهار')]]) +
          slider('view',tr('View angle (°)','زاویهٔ دید (°)'),0,180,30)) +
          plot(tr('3D schematic of the selected grounded patch','نمای سه‌بعدی شماتیک پچ زمین‌دار منتخب')) +
          readouts([['length',tr('Patch length (mm)','طول پچ (میلی‌متر)')],['error',tr('Signed lag error','خطای علامت‌دار تأخیر')]]) +
          table([tr('Length (mm)','طول (میلی‌متر)'),tr('Lag','تأخیر فاز'),tr('Signed error','خطای علامت‌دار')]);
        update=()=>{
          const target=value('target');
          const entries=library.filter((_,i)=>value('count')===8||i%2===0);
          const errors=entries.map(([,lag])=>signed(lag-target));
          const best=errors.reduce((pick,error,i)=>Math.abs(error)<Math.abs(errors[pick])?i:pick,0);
          const length=entries[best][0], ctx=context(), yaw=value('view')*radians;
          const c=Math.cos(yaw), s=Math.sin(yaw);
          const xy=([x,y,z])=>[200+27*(c*x-s*y),110+12*(s*x+c*y)-22*z];
          function layer(side, bottom, thickness, topColor, edgeColor) {
            const r=side/2, rim=[[-r,-r],[r,-r],[r,r],[-r,r]];
            const lower=rim.map(([x,y])=>xy([x,y,bottom]));
            const upper=rim.map(([x,y])=>xy([x,y,bottom+thickness]));
            function face(points, fill) {
              ctx.beginPath();
              points.forEach(([x,y])=>ctx.lineTo(x,y));
              ctx.closePath();ctx.fillStyle=fill;ctx.fill();
            }
            for(let i=0;i<4;i++){
              const next=(i+1)%4;
              if(upper[next][0]<upper[i][0]) face([upper[i],upper[next],lower[next],lower[i]],edgeColor);
            }
            face(upper,topColor);
          }
          layer(5,0,.12,color('purple'),color('purple'));
          layer(5,.12,.8,color('teal'),color('blue'));
          layer(length,.92,.07,'#e99858',color('orange'));
          show('length',format(length));show('error',angle(errors[best]));
          rows(entries.map(([l,phase],i)=>[format(l),angle(phase),angle(errors[i])]),best);
        };
        break;
      }
      case 'pb': {
        root.innerHTML = controls(slider('rotation',tr('Clockwise rotation (°)','چرخش ساعت‌گرد (°)'),0,180,45) +
          slider('retardance',tr('Axis retardance (°)','اختلاف فاز دو محور (°)'),0,360,180) +
          slider('amplitude',tr('Axis magnitude','اندازهٔ پاسخ هر محور'),0,1,1,.05) +
          select('basis',tr('Circular basis sign σ','علامت مبنای دایروی σ'),[[1,'+1'],[-1,'−1']].map(([n,s])=>[n,s]))) +
          plot(tr('Rotated anisotropic patch viewed from above','پچ ناهمسانگرد چرخیده از نمای بالا')) +
          readouts([['phase',tr('Signed geometric argument','آرگومان هندسی علامت‌دار')],['cross',tr('Cross-polarized power','توان دگرقطبش')],['co',tr('Co-polarized power','توان هم‌قطبش')]]);
        update=()=>{
          const d=value('retardance')*radians/2, a=value('amplitude'), theta=value('rotation');
          const cross=(a*Math.sin(d))**2, co=(a*Math.cos(d))**2, ctx=context();
          ctx.fillStyle=color('blue');ctx.fillRect(116,16,168,168);
          ctx.translate(200,100);ctx.rotate(theta*radians);
          ctx.fillStyle=color('orange');ctx.fillRect(-62,-17,124,34);
          ctx.resetTransform();
          show('phase',cross<1e-10?tr('Undefined','تعریف‌نشده'):angle(signed(-2*value('basis')*theta)));
          show('cross',format(cross,3));show('co',format(co,3));
        };
        break;
      }
      case 'cost': {
        root.innerHTML=controls(slider('weight',tr('Phase-error weight','وزن خطای فاز'),0,5,1,.1)+
          slider('amplitude',tr('Target magnitude','اندازهٔ هدف'),0,1,.9,.05)+
          slider('phase',tr('Target lag (°)','تأخیر هدف (°)'),0,359,95))+
          table([tr('Design','طرح'),tr('Magnitude','اندازه'),tr('Lag','تأخیر فاز'),tr('Cost','هزینه')])+
          readouts([['best',tr('Lowest-cost design','طرح با کمترین هزینه')]]);
        update=()=>{
          const scores=candidates.map(([,a,phi])=>(a-value('amplitude'))**2+value('weight')*(signed(phi-value('phase'))/180)**2);
          const best=scores.indexOf(Math.min(...scores));
          rows(candidates.map(([name,a,phi],i)=>[name,format(a),angle(phi),format(scores[i],4)]),best);
          show('best',candidates[best][0]);
        };
        break;
      }
      default: continue;
    }

    function refresh() {
      for (const input of root.querySelectorAll('input[type=range]')) {
        const label=root.querySelector('[data-value="'+input.dataset.control+'"]');
        label.textContent=format(Number(input.value));
      }
      update();
    }
    root.addEventListener('input',refresh);
    new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    refresh();
  }
})();
