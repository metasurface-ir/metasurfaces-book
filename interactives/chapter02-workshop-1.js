(() => {
  'use strict';

  const translations = {
    play: 'پخش',
    pause: 'مکث',
    linear: 'خطی',
    circular: 'دایره‌ای',
    elliptical: 'بیضوی',
    zero: 'میدان صفر',
    undefined: 'تعریف‌نشده',
    noRotation: 'بدون چرخش',
    clockwise: 'ساعت‌گرد',
    counterclockwise: 'پادساعت‌گرد',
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

  const workshop = document.getElementById('polarization-workshop');
  const inBook = workshop.hasAttribute('data-book-workshop');
  const root = document.documentElement;
  const language = new URLSearchParams(location.search).get('lang');
  const fromPersianEdition = /(?:^|\/)fa(?:\/|$)/.test(location.pathname);
  const isPersian = inBook ? root.lang === 'fa' : language === 'fa' || (language !== 'en' && fromPersianEdition);
  const text = isPersian ? translations : englishStates;

  if (isPersian && !inBook) {
    document.documentElement.lang = 'fa';
    document.documentElement.dir = 'rtl';
    document.title = 'کارگاه ۱ فصل ۲ · قطبش';
    for (const element of workshop.querySelectorAll('[data-fa]')) {
      element.textContent = element.dataset.fa;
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
  const timeCursor = document.getElementById('time-cursor');
  const xMarker = document.getElementById('current-x');
  const yMarker = document.getElementById('current-y');
  const timeValue = document.getElementById('time-value');
  const presetButtons = workshop.querySelectorAll('[data-preset]');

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
