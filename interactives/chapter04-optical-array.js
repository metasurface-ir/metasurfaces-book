(() => {
  const root = document.querySelector("[data-optical-array]");
  if (!root) return;

  const fa = root.lang === "fa";
  const t = (en, persian) => (fa ? persian : en);
  const print = (value, digits = 0) =>
    new Intl.NumberFormat(fa ? "fa-IR" : "en", {
      maximumFractionDigits: digits,
      minimumFractionDigits: digits,
      useGrouping: false,
    }).format(value);
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const angleOf = (sine) => (Math.asin(sine) * 180) / Math.PI;
  const tau = 2 * Math.PI;
  const wavelength = 1.55;
  const k = tau / wavelength;
  const tolerance = 1e-10;
  const presets = {
    wide: { count: 16, pitch: 2, lag: 60 },
    compact: { count: 16, pitch: 0.75, lag: 60 },
    narrow: { count: 32, pitch: 0.75, lag: 60 },
  };
  const button = root.querySelector("[data-array-pause]");
  const fields = Object.fromEntries(
    [...root.querySelectorAll("input")].map((input) => [input.name, input]),
  );
  const outputs = Object.fromEntries(
    [...root.querySelectorAll("output")].map((output) => [
      output.dataset.arrayOutput,
      output,
    ]),
  );
  const results = Object.fromEntries(
    [...root.querySelectorAll("[data-array-result]")].map((item) => [
      item.dataset.arrayResult,
      item,
    ]),
  );
  const field = root.querySelector("[data-array-field]").getContext("2d");
  const pattern = root.querySelector("[data-array-pattern]").getContext("2d");
  const style = getComputedStyle(root);
  const color = (key) => style.getPropertyValue("--array-" + key).trim();
  const palette = {
    axis: color("muted"),
    grid: color("grid"),
    curve: color("curve"),
    main: color("main"),
    extra: color("extra"),
    plot: color("plot"),
  };
  const buffer = document.createElement("canvas");
  buffer.width = 224;
  buffer.height = 123;
  const pixels = buffer.getContext("2d");
  const image = pixels.createImageData(buffer.width, buffer.height);
  const real = new Float32Array(buffer.width * buffer.height);
  const imaginary = new Float32Array(real.length);
  const font = fa ? "Vazirmatn, Tahoma, sans-serif" : "system-ui, sans-serif";
  let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = false;
  let timePhase = 0;
  let current;
  let pendingUpdate = 0;

  // The removable singularity occurs at every phase-matched order.
  function power(q, count) {
    const centered = q - tau * Math.round(q / tau);
    if (Math.abs(centered) < tolerance) return 1;
    return (
      (Math.sin((count * centered) / 2) / (count * Math.sin(centered / 2))) ** 2
    );
  }

  function halfPowerOffset(count) {
    let low = 0;
    let high = tau / count;
    for (let step = 0; step < 34; step++) {
      const midpoint = (low + high) / 2;
      if (power(midpoint, count) > 0.5) low = midpoint;
      else high = midpoint;
    }
    return (low + high) / 2;
  }

  function solve() {
    const { count, pitch, lag } = Object.fromEntries(
      Object.entries(fields).map(([name, input]) => [
        name,
        input.valueAsNumber,
      ]),
    );
    const phaseLag = radians(lag);
    const kd = k * pitch;
    const center = phaseLag / kd;
    const gap = wavelength / pitch;
    const separation = halfPowerOffset(count) / kd;
    const directions = [];
    const first = Math.ceil((-1 - center - tolerance) / gap);
    const last = Math.floor((1 - center + tolerance) / gap);
    for (let order = first; order <= last; order++) {
      const sin = center + order * gap;
      const grazing = Math.abs(sin) >= 1 - tolerance;
      directions.push({
        order,
        angle: grazing ? Math.sign(sin) * 90 : angleOf(sin),
        grazing,
      });
    }
    return {
      count,
      pitch,
      lag,
      phaseLag,
      kd,
      directions,
      gap,
      main: directions.find((peak) => peak.order === 0),
      width:
        Math.abs(center) + separation <= 1
          ? angleOf(center + separation) - angleOf(center - separation)
          : null,
      gratingLobes: directions.filter(
        (peak) => peak.order !== 0 && !peak.grazing,
      ).length,
      span: (count - 1) * pitch,
    };
  }

  function readout(model) {
    for (const [name, output] of Object.entries(outputs)) {
      output.value = print(model[name], name === "pitch" ? 2 : 0);
    }
    results.angle.textContent = model.main
      ? print(model.main.angle, 2) + "°"
      : t("Outside visible range", "بیرون بازۀ انتشار");
    results.width.textContent =
      model.width === null ? "—" : print(model.width, 2) + "°";
    results.lobes.textContent = print(model.gratingLobes);
    if (model.gap > 2) {
      results.scan.textContent = t("All angles", "همۀ زاویه‌ها");
    } else if (model.gap <= 1) {
      results.scan.textContent = t("None", "ندارد");
    } else {
      const limit = print(angleOf(model.gap - 1), 1);
      results.scan.textContent = t(
        "Within ±" + limit + "°",
        "درون بازۀ ±" + limit + "°",
      );
    }

    const orderList = model.directions.map((peak) => {
      const order =
        peak.order > 0 ? "+" + print(peak.order) : print(peak.order);
      const note = peak.grazing ? t(" (grazing)", " (مماسی)") : "";
      return (
        "\u2066m = " +
        order +
        "\u2069 · " +
        "\u2066" +
        print(peak.angle, 2) +
        "°\u2069" +
        note
      );
    });
    const details = orderList.length
      ? orderList.join("  |  ")
      : t(
          "No phase-matched order is visible.",
          "در این حالت هیچ مرتبۀ هم‌فازی منتشر نمی‌شود.",
        );
    root.querySelector("[data-array-orders]").textContent =
      t("Phase-matched directions: ", "جهت‌های هم‌فاز: ") + details;
    for (const preset of root.querySelectorAll("[data-array-preset]")) {
      const values = presets[preset.dataset.arrayPreset];
      preset.setAttribute(
        "aria-pressed",
        String(Object.keys(values).every((key) => model[key] === values[key])),
      );
    }
  }

  function line(context, x1, y1, x2, y2, stroke, width = 1) {
    context.strokeStyle = stroke;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  }

  function dot(context, x, y, radius, fill) {
    context.fillStyle = fill;
    context.beginPath();
    context.arc(x, y, radius, 0, tau);
    context.fill();
  }

  function drawPattern(model) {
    const { width, height } = pattern.canvas;
    const x = (degrees) => 48 + ((degrees + 90) * (width - 66)) / 180;
    const y = (decibels) => 21 - (decibels * (height - 65)) / 40;
    const bottom = y(-40);
    pattern.fillStyle = palette.plot;
    pattern.fillRect(0, 0, width, height);
    pattern.fillStyle = palette.axis;
    pattern.font = "15px " + font;
    for (const db of [0, -10, -20, -30, -40]) {
      line(pattern, x(-90), y(db), x(90), y(db), palette.grid);
      pattern.textAlign = "right";
      pattern.fillText(print(db), x(-90) - 7, y(db) + 5);
    }
    for (const degrees of [-90, -60, -30, 0, 30, 60, 90]) {
      line(pattern, x(degrees), y(0), x(degrees), bottom, palette.grid);
      pattern.textAlign = "center";
      pattern.fillText(print(degrees) + "°", x(degrees), bottom + 21);
    }
    pattern.fillText(
      t("Angle from the normal", "زاویه نسبت به خط عمود"),
      width / 2,
      height - 4,
    );
    pattern.setLineDash([4, 4]);
    line(pattern, x(-90), y(-3.0103), x(90), y(-3.0103), palette.axis);
    pattern.setLineDash([]);

    pattern.beginPath();
    for (let index = 0; index <= 1440; index++) {
      const degrees = -90 + index / 8;
      const q = model.kd * Math.sin(radians(degrees)) - model.phaseLag;
      const db = Math.max(-40, 10 * Math.log10(power(q, model.count)));
      if (index === 0) pattern.moveTo(x(degrees), y(db));
      else pattern.lineTo(x(degrees), y(db));
    }
    pattern.strokeStyle = palette.curve;
    pattern.lineWidth = 2;
    pattern.stroke();
    for (const peak of model.directions) {
      dot(
        pattern,
        x(peak.angle),
        y(0),
        4.5,
        peak.order === 0 ? palette.main : palette.extra,
      );
    }
  }

  // Cache a schematic cylindrical-wave sum. The cutoff at each source only
  // regularizes the display; the far-field factor is computed separately.
  function buildField(model) {
    const horizontalSpan = Math.max(12, 1.24 * model.span);
    model.scale = field.canvas.width / horizontalSpan;
    model.baseline = field.canvas.height - 32;
    const emitterPositions = Array.from(
      { length: model.count },
      (_, index) => (index - (model.count - 1) / 2) * model.pitch,
    );
    model.emitters = emitterPositions;
    const normalization = 2.5 / Math.sqrt(model.count);
    for (let row = 0, index = 0; row < buffer.height; row++) {
      const z =
        0.08 + ((1 - row / (buffer.height - 1)) * model.baseline) / model.scale;
      for (let column = 0; column < buffer.width; column++, index++) {
        const x = (column / (buffer.width - 1) - 0.5) * horizontalSpan;
        let re = 0;
        let im = 0;
        for (const [n, position] of emitterPositions.entries()) {
          const distance = Math.hypot(x - position, z);
          const amplitude =
            1 / Math.sqrt(Math.max(0.26, distance) / wavelength);
          const phase = -k * distance - n * model.phaseLag;
          re += amplitude * Math.cos(phase);
          im += amplitude * Math.sin(phase);
        }
        real[index] = re * normalization;
        imaginary[index] = im * normalization;
      }
    }
  }

  function paintField(model) {
    const { width, height } = field.canvas;
    const { baseline, scale } = model;
    const c = Math.cos(timePhase);
    const s = Math.sin(timePhase);
    for (let i = 0, j = 0; i < real.length; i++, j += 4) {
      const value = real[i] * c - imaginary[i] * s;
      const strength = Math.min(1, Math.abs(value));
      const positive = value >= 0;
      image.data[j] = 12 + (positive ? 218 : 61) * strength;
      image.data[j + 1] = 22 + (positive ? 96 : 139) * strength;
      image.data[j + 2] = 40 + (positive ? 69 : 202) * strength;
      image.data[j + 3] = 255;
    }
    pixels.putImageData(image, 0, 0);
    field.fillStyle = palette.plot;
    field.fillRect(0, 0, width, height);
    field.drawImage(buffer, 0, 0, width, baseline);
    line(field, 0, baseline, width, baseline, palette.axis);
    field.setLineDash([5, 4]);
    for (const peak of model.directions) {
      const a = radians(peak.angle);
      const sx = Math.sin(a);
      const cz = Math.cos(a);
      const length = Math.min(
        (width / 2 - 12) / Math.abs(sx),
        (baseline - 16) / cz,
      );
      const stroke = peak.order === 0 ? palette.main : palette.extra;
      const originY = baseline - 6;
      line(
        field,
        width / 2,
        originY,
        width / 2 + length * sx,
        originY - length * cz,
        stroke,
        2,
      );
    }
    field.setLineDash([]);
    for (const [index, position] of model.emitters.entries()) {
      const hue = (((-index * model.lag) % 360) + 360) % 360;
      dot(
        field,
        width / 2 + position * scale,
        baseline,
        model.count > 32 ? 3 : 4.5,
        "hsl(" + hue + " 81% 67%)",
      );
    }
    const bar = 5 * scale;
    const x2 = width - 18;
    const axisY = height - 12;
    line(field, x2 - bar, axisY, x2, axisY, palette.axis, 2);
    line(field, x2 - bar, axisY - 4, x2 - bar, axisY + 4, palette.axis, 2);
    line(field, x2, axisY - 4, x2, axisY + 4, palette.axis, 2);
    field.fillStyle = palette.axis;
    field.font = "14px " + font;
    field.textAlign = "center";
    field.fillText(t("5 μm", "۵ میکرومتر"), x2 - bar / 2, axisY - 5);
    field.textAlign = "left";
    const span = print(model.span, 2);
    field.fillText(
      t(
        "Emitter span " + span + " μm",
        "گسترۀ گسیلنده‌ها " + span + " میکرومتر",
      ),
      11,
      height - 11,
    );
  }

  function update() {
    pendingUpdate = 0;
    current = solve();
    readout(current);
    drawPattern(current);
    buildField(current);
    paintField(current);
  }

  for (const input of Object.values(fields)) {
    input.addEventListener("input", () => {
      if (!pendingUpdate) pendingUpdate = requestAnimationFrame(update);
    });
  }
  for (const preset of root.querySelectorAll("[data-array-preset]")) {
    preset.addEventListener("click", () => {
      for (const [key, value] of Object.entries(
        presets[preset.dataset.arrayPreset],
      ))
        fields[key].value = value;
      update();
    });
  }
  function updateButton() {
    button.textContent = playing
      ? t("Pause animation", "مکث پویانمایی")
      : t("Play animation", "پخش پویانمایی");
  }
  button.addEventListener("click", () => {
    playing = !playing;
    updateButton();
  });

  let previous = 0;
  function animate(now) {
    if (playing && visible && !document.hidden && now - previous >= 33) {
      timePhase = (timePhase + 0.15) % tau;
      paintField(current);
      previous = now;
    }
    requestAnimationFrame(animate);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  }).observe(root.querySelector("[data-array-field]"));
  updateButton();
  update();
  requestAnimationFrame(animate);
})();
