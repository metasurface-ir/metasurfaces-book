'use strict';

const wavelengthMicrometers = 1.55;
const vacuumWavenumber = 2 * Math.PI / wavelengthMicrometers;
const degrees = Math.PI / 180;

// The book's common tangential E basis uses exp(+iωt − ik·r).
// q2 = kz2/k0 has negative imaginary part for a decaying transmitted field.
function solveInterface(incidentIndex, farIndex, angle, polarization) {
  const tangential = incidentIndex * Math.sin(angle * degrees);
  const incidentNormal = incidentIndex * Math.cos(angle * degrees);
  const discriminant = (farIndex - incidentIndex) * (farIndex + incidentIndex) + incidentNormal ** 2;
  const cutoff = incidentIndex > farIndex &&
    Math.abs(discriminant) <= 1e-12 * Math.max(1, incidentIndex ** 2, farIndex ** 2);
  const normal = cutoff ? 0 : Math.sqrt(Math.max(0, discriminant));
  const attenuation = cutoff ? 0 : Math.sqrt(Math.max(0, -discriminant));

  // Write r = (A − B)/(A + B) and t = 1 + r. Multiplying the TM
  // admittance quotient by q1*q2 keeps this finite at the critical angle.
  const firstReal = polarization === 'TE' ? incidentNormal : incidentIndex ** 2 * normal;
  const firstImag = polarization === 'TE' ? 0 : -(incidentIndex ** 2) * attenuation;
  const secondReal = polarization === 'TE' ? normal : farIndex ** 2 * incidentNormal;
  const secondImag = polarization === 'TE' ? -attenuation : 0;
  const sumReal = firstReal + secondReal;
  const sumImag = firstImag + secondImag;
  const diffReal = firstReal - secondReal;
  const diffImag = firstImag - secondImag;
  const denominator = sumReal ** 2 + sumImag ** 2;
  const reflectedReal = (diffReal * sumReal + diffImag * sumImag) / denominator;
  const reflectedImag = (diffImag * sumReal - diffReal * sumImag) / denominator;
  const transmittedReal = 1 + reflectedReal;
  const transmittedImag = reflectedImag;
  const reflectance = Math.min(1, reflectedReal ** 2 + reflectedImag ** 2);
  let transmittance = 0;
  if (normal > 0) {
    const admittanceRatio = polarization === 'TE'
      ? normal / incidentNormal
      : (farIndex / incidentIndex) ** 2 * incidentNormal / normal;
    transmittance = Math.min(1, admittanceRatio * (transmittedReal ** 2 + transmittedImag ** 2));
  }

  return {
    tangential, incidentNormal, normal, attenuation, cutoff,
    reflectedReal, reflectedImag, transmittedReal, transmittedImag,
    reflectance, transmittance,
    criticalAngle: incidentIndex > farIndex ? Math.asin(farIndex / incidentIndex) / degrees : null,
    brewsterAngle: incidentIndex === farIndex ? null : Math.atan(farIndex / incidentIndex) / degrees,
    decayLength: attenuation ? 1 / (vacuumWavenumber * attenuation) : null,
  };
}

const root = document.documentElement;
const workshop = document.getElementById('interface-workshop');
const inBook = workshop.hasAttribute('data-book-workshop');
const fromPersianEdition = /(?:^|\/)fa(?:\/|$)/.test(location.pathname);
const language = new URLSearchParams(location.search).get('lang');
const persian = inBook ? root.lang === 'fa' : language === 'fa' || (language !== 'en' && fromPersianEdition);
const translate = (english, farsi) => persian ? farsi : english;
if (persian && !inBook) {
  root.lang = 'fa';
  root.dir = 'rtl';
  document.title = 'کارگاه ۲ فصل ۲ · نور در مرز دو دی‌الکتریک';
  workshop.querySelectorAll('[data-fa]').forEach(element => { element.textContent = element.dataset.fa; });
  workshop.querySelectorAll('[data-fa-label]').forEach(element => element.setAttribute('aria-label', element.dataset.faLabel));
}
const number = new Intl.NumberFormat(root.lang, { maximumFractionDigits: 3 });
const indexNumber = new Intl.NumberFormat(root.lang, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const angleNumber = new Intl.NumberFormat(root.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const percentNumber = new Intl.NumberFormat(root.lang, { style: 'percent', maximumFractionDigits: 2 });
const formatAngle = angle => angle === null ? '—' : angleNumber.format(angle) + '°';
const show = (id, value) => { document.getElementById(id).textContent = value; };

const incidentInput = document.getElementById('incident-index');
const farInput = document.getElementById('transmission-index');
const angleInput = document.getElementById('incidence');
const fieldCanvas = document.getElementById('field-view');
const fieldContext = fieldCanvas.getContext('2d');
let fieldImage, realField, imagField, fieldWidthMicrometers, lengthPerPixel;
const colorCanvas = document.createElement('canvas');
colorCanvas.width = colorCanvas.height = 1;
const colorContext = colorCanvas.getContext('2d', { willReadFrequently: true });
const curveCanvas = document.getElementById('reflection-view');
const rayCanvas = document.getElementById('ray-view');
const pauseButton = document.getElementById('pause-field');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const darkPreference = matchMedia('(prefers-color-scheme: dark)');
let polarization = 'TE';
let exactAngle = null;
let running = !motionPreference.matches;
let angle, incidentIndex, farIndex, model, colors;
let phase = 0;
let lastFrame = null;
let animationFrame = null;
let palette;

function readColors() {
  const style = getComputedStyle(workshop);
  const get = (name, fallback) => style.getPropertyValue(name).trim() || fallback;
  colors = {
    surface: get('--surface', '#ffffff'),
    side: get('--side', '#f5f6fa'),
    ink: get('--ink', '#222a37'),
    muted: get('--muted', '#566176'),
    line: get('--line', '#dce0e9'),
    accent: get('--accent', '#5043a5'),
    te: get('--plot-x', '#5043a5'),
    tm: get('--plot-y', '#0e7e79'),
    transmission: get('--plot-z', '#b06023'),
    fieldZero: get('--field-zero', '#142a43'),
    positive: get('--field-positive', '#e56452'),
    negative: get('--field-negative', '#278ac3'),
  };

  function rgb(color) {
    colorContext.clearRect(0, 0, 1, 1);
    colorContext.fillStyle = color;
    colorContext.fillRect(0, 0, 1, 1);
    return colorContext.getImageData(0, 0, 1, 1).data;
  }
  const neutral = rgb(colors.fieldZero);
  const positive = rgb(colors.positive);
  const negative = rgb(colors.negative);
  palette = Array.from({ length: 257 }, (_, index) => {
    const strength = Math.abs(index - 128) / 128;
    const peak = index < 128 ? negative : positive;
    const colorWeight = Math.min(1, strength / .72);
    const highlight = Math.max(0, (strength - .72) / .28) * .55;
    return [0, 1, 2].map(channel => {
      const shade = neutral[channel] + colorWeight * (peak[channel] - neutral[channel]);
      return Math.round(shade + highlight * (255 - shade));
    });
  });
}

function sampleField() {
  // Sample the field with square spatial pixels. Change the visible depth as
  // the available plot height changes while keeping the horizontal scale.
  const displayWidth = Math.max(1, fieldCanvas.clientWidth);
  // Show several wavelengths at once without changing the model wavelength.
  fieldWidthMicrometers = Math.max(5.5, Math.min(16, displayWidth * .017));
  lengthPerPixel = fieldWidthMicrometers / fieldCanvas.width;
  const newHeight = Math.max(2, Math.round(fieldCanvas.width * fieldCanvas.clientHeight / displayWidth));
  if (!fieldImage || fieldCanvas.height !== newHeight) {
    fieldCanvas.height = newHeight;
    fieldImage = fieldContext.createImageData(fieldCanvas.width, newHeight);
    realField = new Float32Array(fieldCanvas.width * newHeight);
    imagField = new Float32Array(realField.length);
  }
  const width = fieldCanvas.width;
  const height = fieldCanvas.height;
  const xCos = new Float64Array(width);
  const xSin = new Float64Array(width);
  for (let column = 0; column < width; column += 1) {
    const xPhase = -vacuumWavenumber * model.tangential * (column - width / 2) * lengthPerPixel;
    xCos[column] = Math.cos(xPhase);
    xSin[column] = Math.sin(xPhase);
  }
  // Factor out the common tangential phase and compute the normal dependence once per row.
  for (let row = 0; row < height; row += 1) {
    const z = (row - height / 2 + 0.5) * lengthPerPixel;
    let normalReal, normalImag;
    if (z < 0) {
      const zPhase = vacuumWavenumber * model.incidentNormal * z;
      const cosine = Math.cos(zPhase);
      const sine = Math.sin(zPhase);
      normalReal = (1 + model.reflectedReal) * cosine - model.reflectedImag * sine;
      normalImag = (model.reflectedReal - 1) * sine + model.reflectedImag * cosine;
    } else {
      const amplitude = Math.exp(-vacuumWavenumber * model.attenuation * z);
      const zPhase = -vacuumWavenumber * model.normal * z;
      const cosine = Math.cos(zPhase);
      const sine = Math.sin(zPhase);
      normalReal = amplitude * (model.transmittedReal * cosine - model.transmittedImag * sine);
      normalImag = amplitude * (model.transmittedReal * sine + model.transmittedImag * cosine);
    }
    for (let column = 0; column < width; column += 1) {
      const index = row * width + column;
      realField[index] = normalReal * xCos[column] - normalImag * xSin[column];
      imagField[index] = normalReal * xSin[column] + normalImag * xCos[column];
    }
  }
}

function drawField() {
  const cosine = Math.cos(phase);
  const sine = Math.sin(phase);
  const rgba = fieldImage.data;
  for (let index = 0, pixel = 0; index < realField.length; index += 1, pixel += 4) {
    const instantaneous = realField[index] * cosine - imagField[index] * sine;
    const color = palette[Math.max(0, Math.min(256, Math.round(128 + 64 * instantaneous)))];
    rgba[pixel] = color[0];
    rgba[pixel + 1] = color[1];
    rgba[pixel + 2] = color[2];
    rgba[pixel + 3] = 255;
  }
  fieldContext.putImageData(fieldImage, 0, 0);

  const width = fieldCanvas.clientWidth;
  const height = fieldCanvas.clientHeight;
  fieldContext.save();
  fieldContext.setTransform(fieldCanvas.width / width, 0, 0, fieldCanvas.height / height, 0, 0);
  fieldContext.direction = 'ltr';
  drawFieldAnnotations(fieldContext, width, height);
  fieldContext.restore();
}

function drawFieldAnnotations(context, width, height) {
  const center = width / 2, middle = height / 2;
  const ink = '#f2f7ff', background = '#0b1c31e8';
  const font = persian ? 'Vazirmatn, Tahoma, sans-serif' : 'system-ui, sans-serif';
  context.font = '11px ' + font;
  context.textBaseline = 'middle';

  function label(text, x, y, align = 'left', color = ink) {
    const box = context.measureText(text).width + 8;
    const left = align === 'left' ? x : x - box;
    context.fillStyle = background;
    context.fillRect(left, y - 7, box, 14);
    context.fillStyle = color;
    context.fillText(text, left + 4, y);
  }

  line(context, 0, middle, width, middle, '#ebf4ff96');
  line(context, center, 0, center, height, '#ebf4ff75', 1, [3, 4]);
  label('n₁ = ' + indexNumber.format(incidentIndex), 6, 11);
  label('n₂ = ' + indexNumber.format(farIndex), 6, middle + 12);
  label('λ₁ = ' + number.format(Math.round(1000 * wavelengthMicrometers / incidentIndex)) +
    translate(' nm', ' نانومتر'), 6, height - 11);

  const length = middle * .69;
  const dx = length * Math.sin(angle * degrees), dy = length * Math.cos(angle * degrees);
  arrow(context, center - dx, middle - dy, center, middle, background, 4);
  arrow(context, center - dx, middle - dy, center, middle, ink, 1.5);
  label(translate('Incident', 'فرودی'), center - dx - 7, Math.max(13, middle - dy - 7), 'right');
  if (model.reflectance > 1e-8) {
    arrow(context, center, middle, center + dx, middle - dy, background, 4);
    arrow(context, center, middle, center + dx, middle - dy, ink, 1.5);
    label(translate('Reflected', 'بازتابی') + ' ' + percentNumber.format(model.reflectance),
      center + dx + 7, Math.max(13, middle - dy - 7));
  }
  if (model.attenuation || model.cutoff) {
    const color = '#91e5c4';
    const endpoint = center + Math.min(width * .14, 58);
    arrow(context, center, middle + 3, endpoint, middle + 3, color, 1.4);
    label(model.attenuation ? translate('Evanescent', 'میدان میرا') : translate('Grazing', 'مماس بر مرز'),
      endpoint + 6, middle + 13, 'left', color);
  } else if (model.transmittance > 1e-8) {
    const tx = center + length * model.tangential / farIndex;
    const ty = middle + length * model.normal / farIndex;
    arrow(context, center, middle, tx, ty, background, 4);
    arrow(context, center, middle, tx, ty, ink, 1.5);
    label(translate('Transmitted', 'عبوری'), tx + 7, ty);
  }

  const right = width - 11;
  const bar = width * .50 / fieldWidthMicrometers;
  label(number.format(500) + translate(' nm', ' نانومتر'), right + 4, height - 22, 'right');
  line(context, right - bar, height - 9, right, height - 9, background, 4);
  line(context, right - bar, height - 9, right, height - 9, ink, 1.5);
}

function getDiagram(canvas) {
  const width = Math.max(1, canvas.clientWidth);
  const height = Math.max(1, canvas.clientHeight);
  const density = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  const context = canvas.getContext('2d');
  context.scale(density, density);
  context.fillStyle = colors.surface;
  context.fillRect(0, 0, width, height);
  context.font = (width < 240 ? '11px ' : '13px ') + (persian ? 'Vazirmatn, Tahoma, sans-serif' : 'system-ui, sans-serif');
  context.direction = 'ltr';
  return { context, width, height };
}

function line(context, x0, y0, x1, y1, color, weight = 1, dash = []) {
  context.strokeStyle = color;
  context.lineWidth = weight;
  context.setLineDash(dash);
  context.beginPath();
  context.moveTo(x0, y0);
  context.lineTo(x1, y1);
  context.stroke();
  context.setLineDash([]);
}

function arrow(context, x0, y0, x1, y1, color, width) {
  line(context, x0, y0, x1, y1, color, width);
  const direction = Math.atan2(y1 - y0, x1 - x0);
  const end = Math.min(10, Math.hypot(x1 - x0, y1 - y0) / 3);
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(x1, y1);
  for (const flank of [-0.55, 0.55]) {
    context.lineTo(x1 - end * Math.cos(direction + flank), y1 - end * Math.sin(direction + flank));
  }
  context.fill();
}

function drawRays() {
  const { context, width, height } = getDiagram(rayCanvas);
  const center = width / 2, interfaceY = height / 2;
  context.fillStyle = colors.side;
  context.fillRect(0, interfaceY, width, height - interfaceY);
  if (model.attenuation) {
    const gradient = context.createLinearGradient(0, interfaceY, 0, height);
    const bandDepth = Math.min(0.9, 3 * model.decayLength / (fieldCanvas.height / 2 * lengthPerPixel));
    gradient.addColorStop(0, colors.transmission);
    gradient.addColorStop(bandDepth, colors.side);
    context.globalAlpha = 0.35;
    context.fillStyle = gradient;
    context.fillRect(0, interfaceY, width, height - interfaceY);
    context.globalAlpha = 1;
  }
  line(context, 0, interfaceY, width, interfaceY, colors.muted);
  line(context, center, 8, center, height - 8, colors.muted, 1, [3, 5]);
  const length = Math.min(width * 0.40, height * 0.43);
  const sine = Math.sin(angle * degrees);
  const cosine = Math.cos(angle * degrees);
  arrow(context, center - length * sine, interfaceY - length * cosine, center, interfaceY, colors.te, 5);
  if (model.reflectance > 1e-8) {
    arrow(context, center, interfaceY, center + length * sine, interfaceY - length * cosine,
      colors.tm, Math.max(0.8, 5 * model.reflectance));
  }
  if (model.normal > 0) {
    arrow(context, center, interfaceY, center + length * model.tangential / farIndex,
      interfaceY + length * model.normal / farIndex, colors.transmission, Math.max(0.8, 5 * model.transmittance));
  } else if (model.cutoff) {
    arrow(context, center, interfaceY, center + width * 0.33, interfaceY, colors.transmission, 1.2);
  }

  context.fillStyle = colors.ink;
  context.direction = 'ltr';
  context.fillText('n₁', 12, 20);
  context.fillText('n₂', 12, height - 12);
  context.fillText('z = 0', 12, interfaceY - 8);
  context.textAlign = 'right';
  context.fillText('θᵢ = ' + formatAngle(angle), width - 11, 20);
}

function drawReflectance() {
  const { context, width, height } = getDiagram(curveCanvas);
  const compact = width < 240;
  const left = compact ? 35 : 48, right = width - 14, top = 19, bottom = height - 33;
  const x = theta => left + theta / 90 * (right - left);
  const y = power => bottom - power * (bottom - top);

  context.fillStyle = colors.muted;
  context.textAlign = 'right';
  for (const fraction of compact ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]) {
    line(context, left, y(fraction), right, y(fraction), colors.line);
    context.fillText(percentNumber.format(fraction), left - 6, y(fraction) + 4);
  }
  context.textAlign = 'center';
  for (const theta of compact ? [0, 30, 60, 90] : [0, 15, 30, 45, 60, 75, 90]) {
    line(context, x(theta), top, x(theta), bottom, colors.line);
    context.fillText(number.format(theta) + '°', x(theta), bottom + 17);
  }
  context.fillText(translate('Incidence angle', 'زاویهٔ فرود'), (left + right) / 2, height - 7);

  if (model.criticalAngle !== null) {
    const marker = x(model.criticalAngle);
    line(context, marker, top, marker, bottom, colors.muted, 1, [4, 4]);
    context.fillText('θc', marker, top - 7);
  }
  if (model.brewsterAngle !== null) {
    const marker = x(model.brewsterAngle);
    line(context, marker, top, marker, bottom, colors.tm, 1, [2, 4]);
    context.fillStyle = colors.tm;
    context.fillText('θB', marker, bottom - 7);
  }
  const secondary = polarization === 'TE' ? 'TM' : 'TE';
  for (const mode of [secondary, polarization]) {
    context.strokeStyle = mode === 'TE' ? colors.te : colors.tm;
    context.lineWidth = mode === polarization ? 2.7 : 1.5;
    context.beginPath();
    for (let step = 0; step <= 300; step += 1) {
      const theta = step * 89.99 / 300;
      const power = solveInterface(incidentIndex, farIndex, theta, mode).reflectance;
      if (step) context.lineTo(x(theta), y(power));
      else context.moveTo(x(theta), y(power));
    }
    context.stroke();
  }
  context.beginPath();
  context.fillStyle = polarization === 'TE' ? colors.te : colors.tm;
  context.arc(x(angle), y(model.reflectance), 4.8, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = colors.surface;
  context.lineWidth = 1.2;
  context.stroke();
}

function redraw() {
  readColors();
  drawField();
  drawRays();
  drawReflectance();
}

function refresh() {
  incidentIndex = Number(incidentInput.value);
  farIndex = Number(farInput.value);
  angle = exactAngle ?? Number(angleInput.value);
  model = solveInterface(incidentIndex, farIndex, angle, polarization);
  show('incident-index-value', indexNumber.format(incidentIndex));
  show('transmission-index-value', indexNumber.format(farIndex));
  show('incidence-value', formatAngle(angle));
  angleInput.setAttribute('aria-valuetext', formatAngle(angle));
  incidentInput.setAttribute('aria-valuetext', indexNumber.format(incidentIndex));
  farInput.setAttribute('aria-valuetext', indexNumber.format(farIndex));
  show('reflection-value', percentNumber.format(model.reflectance));
  show('transmission-value', percentNumber.format(model.transmittance));
  show('critical-value', formatAngle(model.criticalAngle));
  show('brewster-value', formatAngle(model.brewsterAngle));
  show('decay-value', model.decayLength === null ? '—' :
    number.format(Math.round(model.decayLength * 1000)) + translate(' nm', ' نانومتر'));

  let regime = translate('Propagating field in the far medium', 'میدان رونده در محیط دوم');
  if (model.cutoff) regime = translate('Critical angle · grazing transmission', 'زاویهٔ بحرانی · موج عبوری مماس بر مرز');
  if (model.attenuation) regime = translate('Total internal reflection · evanescent field', 'بازتاب کلی داخلی · میدان میرا');
  if (polarization === 'TM' && model.brewsterAngle !== null && Math.abs(angle - model.brewsterAngle) < 1e-10) {
    regime = translate('Brewster angle · zero TM reflection', 'زاویهٔ بروستر · بازتاب TM صفر است');
  }
  show('regime', regime);
  document.getElementById('cutoff-note').hidden = !(polarization === 'TM' && model.cutoff);
  document.getElementById('select-critical').disabled = model.criticalAngle === null;
  document.getElementById('select-brewster').disabled = model.brewsterAngle === null || model.brewsterAngle > 89.9;
  document.getElementById('polar-te').setAttribute('aria-pressed', String(polarization === 'TE'));
  document.getElementById('polar-tm').setAttribute('aria-pressed', String(polarization === 'TM'));
  const component = document.createElement('sub');
  component.textContent = polarization === 'TE' ? 'y' : 'x';
  document.getElementById('field-component').replaceChildren('E', component);
  fieldCanvas.setAttribute('aria-label', translate('Animated tangential electric field', 'پویانمایی میدان الکتریکی مماس'));
  rayCanvas.setAttribute('aria-label', translate('Ray geometry at ', 'هندسهٔ پرتوها در زاویهٔ ') + formatAngle(angle));
  curveCanvas.setAttribute('aria-label', translate('TE and TM power reflectance curves', 'منحنی‌های توان بازتابی TE و TM'));

  sampleField();
  redraw();
}

function animate(timestamp) {
  if (!running) return;
  if (lastFrame === null) lastFrame = timestamp;
  if (timestamp - lastFrame >= 28) {
    phase = (phase + Math.min(70, timestamp - lastFrame) / 1900 * 2 * Math.PI) % (2 * Math.PI);
    lastFrame = timestamp;
    drawField();
  }
  animationFrame = requestAnimationFrame(animate);
}

function setAnimation(active) {
  running = active;
  lastFrame = null;
  if (animationFrame !== null) cancelAnimationFrame(animationFrame);
  animationFrame = running ? requestAnimationFrame(animate) : null;
  pauseButton.textContent = running ? translate('Pause animation', 'مکث نمایش') : translate('Play animation', 'پخش نمایش');
}

for (const input of [incidentInput, farInput, angleInput]) {
  input.addEventListener('input', () => { exactAngle = null; refresh(); });
}
for (const mode of ['TE', 'TM']) {
  document.getElementById('polar-' + mode.toLowerCase()).onclick = () => { polarization = mode; refresh(); };
}
function preset(first, second) {
  incidentInput.value = first;
  farInput.value = second;
  exactAngle = null;
  refresh();
}
document.getElementById('preset-silica').onclick = () => preset(3.476, 1.444);
document.getElementById('preset-air').onclick = () => preset(3.476, 1);
document.getElementById('swap-media').onclick = () => preset(farIndex, incidentIndex);
document.getElementById('select-brewster').onclick = () => {
  polarization = 'TM';
  exactAngle = model.brewsterAngle;
  angleInput.value = exactAngle;
  refresh();
};
document.getElementById('select-critical').onclick = () => {
  exactAngle = model.criticalAngle;
  angleInput.value = exactAngle;
  refresh();
};
pauseButton.onclick = () => setAnimation(!running);
motionPreference.addEventListener('change', event => setAnimation(!event.matches));
darkPreference.addEventListener('change', redraw);
new MutationObserver(redraw).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
new ResizeObserver(() => {
  sampleField();
  redraw();
}).observe(workshop);

refresh();
setAnimation(running);
