(() => {
  'use strict';

  const translations = {
    heading: 'آزمایش قطبش',
    intro: 'دو مؤلفهٔ متعامد میدان الکتریکی را ترکیب کنید و مسیر نوک بردار حاصل را در یک تناوب ببینید.',
    controls: 'تنظیم میدان',
    presetLinear: 'خطی با زاویهٔ ۴۵ درجه',
    presetCircular: 'دایره‌ای',
    presetElliptical: 'بیضوی مایل',
    amplitudeX: 'دامنهٔ افقی Aₓ',
    amplitudeY: 'دامنهٔ عمودی Aᵧ',
    phase: 'فاز Eᵧ نسبت به Eₓ',
    trajectory: 'مسیر بردار میدان الکتریکی',
    trajectoryTitle: 'مسیر قطبش و بردار لحظه‌ای میدان الکتریکی',
    viewing: 'دید به‌سمت منبع است، یعنی +z به‌سمت بیننده است و +y رو به بالا است.',
    components: 'مؤلفه‌ها در یک دورهٔ تناوب',
    componentsTitle: 'نمودار مؤلفه‌های افقی و عمودی میدان برحسب زمان نرمال‌شده',
    time: 'زمان به‌صورت کسری از دورهٔ تناوب',
    play: 'پخش',
    pause: 'مکث',
    state: 'نوع قطبش',
    jones: 'بردار جونز',
    orientation: 'زاویهٔ محور بزرگ ψ',
    ratio: 'محور کوچک / محور بزرگ',
    rotation: 'جهت چرخش در این نما',
    linear: 'خطی',
    circular: 'دایره‌ای',
    elliptical: 'بیضوی',
    zero: 'میدان صفر',
    undefined: 'تعریف‌نشده',
    noRotation: 'بدون چرخش',
    clockwise: 'ساعت‌گرد',
    counterclockwise: 'پادساعت‌گرد',
    tryHeading: 'امتحان کنید',
    tryCircle: 'با حالت خطی ۴۵ درجه شروع کنید. دامنه‌ها را برابر نگه دارید و اختلاف فاز را به +۰٫۵π برسانید. نسبت محورهای خط و دایره را مقایسه کنید.',
    tryRotate: 'با همین دامنه‌ها، فازهای +۰٫۵π و −۰٫۵π را مقایسه کنید. در نمودار زمانی و جهت چرخش بردار چه تغییری می‌بینید؟',
    checkpoint: 'نسبت محورها را برای دو مؤلفه با دامنهٔ نابرابر بررسی کنید',
    answer: 'Aₓ را ۰٫۸۰، Aᵧ را ۰٫۴۰ و δ را +۰٫۵π تنظیم کنید. محورهای اصلی در امتداد x و y هستند و نسبت محور کوچک به بزرگ ۰٫۵۰ است. در تعریف معکوس کتاب، نسبت محور بزرگ به کوچک ۲٫۰۰ است.',
    source: 'الهام از تمرین آموزشی Open-Photonics در فصل نظریهٔ الکترومغناطیس برای فوتونیک',
  };

  const englishStates = {
    linear: 'Linear',
    circular: 'Circular',
    elliptical: 'Elliptical',
    zero: 'Zero field',
    undefined: 'Undefined',
    noRotation: 'No rotation',
    clockwise: 'Clockwise',
    counterclockwise: 'Counterclockwise',
    play: 'Play',
    pause: 'Pause',
  };

  const isPersian = new URLSearchParams(location.search).get('lang') === 'fa';
  const text = isPersian ? translations : englishStates;

  if (isPersian) {
    document.documentElement.lang = 'fa';
    document.documentElement.dir = 'rtl';
    document.title = 'کارگاه ۱ فصل ۲ · قطبش';
    for (const element of document.querySelectorAll('[data-text]')) {
      element.textContent = translations[element.dataset.text];
    }
  }

  const presets = {
    linear: [0.70, 0.70, 0],
    circular: [0.70, 0.70, 0.50],
    elliptical: [0.90, 0.45, 0.25],
  };
  const tau = 2 * Math.PI;
  const amplitudeX = document.getElementById('amplitude-x');
  const amplitudeY = document.getElementById('amplitude-y');
  const phaseInput = document.getElementById('phase');
  const timeInput = document.getElementById('time');
  const playButton = document.getElementById('play');
  const fieldVector = document.getElementById('field-vector');
  const fieldTip = document.getElementById('field-tip');
  const projectionX = document.getElementById('projection-x');
  const projectionY = document.getElementById('projection-y');
  if (window.parent !== window) document.documentElement.dataset.embedded = '';
  const timeCursor = document.getElementById('time-cursor');
  const xMarker = document.getElementById('current-x');
  const yMarker = document.getElementById('current-y');
  const timeValue = document.getElementById('time-value');
  const presetButtons = document.querySelectorAll('[data-preset]');

  let field;
  let playing = false;
  let animationId;
  let previousTimestamp;

  function sample(periodFraction) {
    const theta = tau * periodFraction;
    return [field.x * Math.cos(theta), field.y * Math.cos(theta + field.delta)];
  }

  function pathFrom(samplePoint) {
    const path = [];
    const steps = 180;
    for (let i = 0; i <= steps; i++) {
      const [x, y] = samplePoint(i / steps);
      path.push((i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2));
    }
    return path.join(' ');
  }

  function updateReadouts() {
    const {x, y, delta} = field;
    // Squared principal semiaxes are eigenvalues of the two-component covariance matrix.
    const xx = x * x;
    const yy = y * y;
    const xy = x * y * Math.cos(delta);
    const majorSquared = (xx + yy + Math.hypot(xx - yy, 2 * xy)) / 2;
    // Use the determinant for the minor axis to avoid cancellation near linear polarization.
    const signedArea = -x * y * Math.sin(delta);
    const ratio = majorSquared > 0 ? Math.min(1, Math.abs(signedArea) / majorSquared) : 0;
    let state = 'elliptical';
    if (majorSquared === 0) state = 'zero';
    else if (ratio < 1e-10) state = 'linear';
    else if (1 - ratio < 1e-10) state = 'circular';

    document.getElementById('state').textContent = text[state];
    const phasePi = phaseInput.valueAsNumber.toFixed(2);
    document.getElementById('jones').textContent =
      '[' + x.toFixed(2) + ', ' + y.toFixed(2) + ' e^(i·' + phasePi + 'π)]';
    const orientation = document.getElementById('orientation');
    if (state === 'circular' || state === 'zero') {
      orientation.textContent = text.undefined;
    } else {
      const tilt = Math.atan2(2 * xy, xx - yy) * 90 / Math.PI;
      orientation.textContent = tilt.toFixed(1) + '°';
    }
    document.getElementById('axial-ratio').textContent = state === 'zero' ? '—' : ratio.toFixed(2);
    document.getElementById('rotation').textContent =
      state === 'zero' || state === 'linear' ? text.noRotation :
        text[signedArea < 0 ? 'clockwise' : 'counterclockwise'];
  }

  function updateCursor(fraction) {
    const [x, y] = sample(fraction);
    const tipX = 150 + 94 * x;
    const tipY = 129 - 94 * y;
    const traceX = 40 + 314 * fraction;
    fieldVector.setAttribute('x2', tipX);
    fieldVector.setAttribute('y2', tipY);
    projectionX.setAttribute('x2', tipX);
    projectionY.setAttribute('x1', tipX);
    projectionY.setAttribute('x2', tipX);
    projectionY.setAttribute('y1', 129);
    projectionY.setAttribute('y2', tipY);
    fieldTip.setAttribute('cx', tipX);
    fieldTip.setAttribute('cy', tipY);
    timeCursor.setAttribute('x1', traceX);
    timeCursor.setAttribute('x2', traceX);
    xMarker.setAttribute('cx', traceX);
    xMarker.setAttribute('cy', 108 - 73 * x);
    yMarker.setAttribute('cx', traceX);
    yMarker.setAttribute('cy', 108 - 73 * y);
    timeValue.value = fraction.toFixed(2);
  }

  function updateField() {
    const phasePi = phaseInput.valueAsNumber;
    field = {
      x: amplitudeX.valueAsNumber,
      y: amplitudeY.valueAsNumber,
      delta: Math.PI * phasePi,
    };
    document.getElementById('amplitude-x-value').value = field.x.toFixed(2);
    document.getElementById('amplitude-y-value').value = field.y.toFixed(2);
    document.getElementById('phase-value').value = phasePi.toFixed(2) + 'π';

    for (const button of presetButtons) {
      const [x, y, phase] = presets[button.dataset.preset];
      button.setAttribute('aria-pressed', String(x === field.x && y === field.y && phase === phasePi));
    }

    document.getElementById('ellipse-path').setAttribute('d', pathFrom(fraction => {
      const [x, y] = sample(fraction);
      return [150 + 94 * x, 129 - 94 * y];
    }));
    document.getElementById('component-x-path').setAttribute('d', pathFrom(fraction => {
      const [x] = sample(fraction);
      return [40 + 314 * fraction, 108 - 73 * x];
    }));
    document.getElementById('component-y-path').setAttribute('d', pathFrom(fraction => {
      const [, y] = sample(fraction);
      return [40 + 314 * fraction, 108 - 73 * y];
    }));
    updateReadouts();
    updateCursor(timeInput.valueAsNumber);
  }

  function animate(timestamp) {
    if (!playing) return;
    if (previousTimestamp !== undefined) {
      const fraction = (timeInput.valueAsNumber + (timestamp - previousTimestamp) / 4200) % 1;
      timeInput.value = fraction;
      updateCursor(timeInput.valueAsNumber);
    }
    previousTimestamp = timestamp;
    animationId = requestAnimationFrame(animate);
  }

  function pause() {
    playing = false;
    cancelAnimationFrame(animationId);
    previousTimestamp = undefined;
    playButton.textContent = text.play;
  }

  for (const button of presetButtons) {
    button.addEventListener('click', () => {
      const [x, y, phase] = presets[button.dataset.preset];
      amplitudeX.value = x;
      amplitudeY.value = y;
      phaseInput.value = phase;
      updateField();
    });
  }

  for (const control of [amplitudeX, amplitudeY, phaseInput]) {
    control.addEventListener('input', updateField);
  }

  timeInput.addEventListener('input', () => {
    pause();
    updateCursor(timeInput.valueAsNumber);
  });

  function play() {
    playing = true;
    playButton.textContent = text.pause;
    animationId = requestAnimationFrame(animate);
  }

  playButton.addEventListener('click', () => {
    if (playing) pause();
    else play();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  updateField();
  if (!document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) play();
})();
