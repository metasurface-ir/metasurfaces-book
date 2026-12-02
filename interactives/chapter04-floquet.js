// Adapted from the supplied five-activity Floquet Explorer.
(() => {
  const root = document.querySelector("[data-floquet-workshop]");
  if (!root) return;
  const fa = root.lang === "fa";
  const t = (en, persian) => (fa ? persian : en);
  const $ = (id) => root.querySelector("#" + id),
    TAU = 2 * Math.PI,
    rad = (d) => (d * Math.PI) / 180,
    deg = (r) => (r * 180) / Math.PI;
  const colors = {};
  function readTheme() {
    const style = getComputedStyle(root);
    for (const key of [
      "ink",
      "muted",
      "teal",
      "red",
      "blue",
      "gold",
      "light",
      "rule",
      "paper",
    ]) {
      colors[key] = style.getPropertyValue("--floquet-" + key).trim();
    }
  }
  function rgb(hex) {
    return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  }
  const locale = fa ? "fa-IR" : "en";
  const number = (value, digits = 0) =>
    new Intl.NumberFormat(locale, {
      maximumFractionDigits: digits,
      minimumFractionDigits: digits,
      useGrouping: false,
    }).format(value);
  const status = {
    propagating: t("propagating", "منتشرشونده"),
    grazing: t("grazing", "مماسی"),
    evanescent: t("evanescent", "میرا"),
  };
  const font = fa ? "Vazirmatn, Tahoma, sans-serif" : "system-ui, sans-serif";
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;
  readTheme();
  let exactPitch = null,
    exactAngle = null,
    tab = "orders",
    playing = !reducedMotion.matches,
    timePhase = 0;
  function parameters() {
    return {
      p: exactPitch ?? +$("pitch").value,
      a: exactAngle ?? +$("angle").value,
      ni: +$("ni").value,
      no: +$("no").value,
    };
  }
  function orderData() {
    const v = parameters(),
      q = v.ni * Math.sin(rad(v.a));
    const lo = Math.min(-5, Math.floor(v.p * (-v.no - q)) - 2),
      hi = Math.max(5, Math.ceil(v.p * (v.no - q)) + 2);
    return Array.from({ length: hi - lo + 1 }, (_, i) => {
      const m = i + lo,
        u = q + m / v.p,
        gap = Math.abs(u) - v.no,
        state =
          Math.abs(gap) < 1e-9
            ? "grazing"
            : gap < 0
              ? "propagating"
              : "evanescent";
      return {
        m,
        u,
        state,
        angle:
          state === "propagating"
            ? deg(Math.asin(u / v.no))
            : state === "grazing"
              ? Math.sign(u) * 90
              : null,
      };
    });
  }
  function base(c) {
    const g = c.getContext("2d");
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = colors.paper;
    g.fillRect(0, 0, c.width, c.height);
    g.font = "23px " + font;
    g.lineWidth = 2;
    return g;
  }
  function text(g, t, x, y, col = colors.ink, size = 23) {
    g.fillStyle = col;
    g.font = size + "px " + font;
    g.fillText(t, x, y);
  }
  function seg(g, x, y, X, Y, col = colors.ink, w = 2) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(X, Y);
    g.stroke();
  }
  function arr(g, x, y, X, Y, col = colors.blue, w = 4) {
    seg(g, x, y, X, Y, col, w);
    const a = Math.atan2(Y - y, X - x);
    seg(
      g,
      X,
      Y,
      X - 13 * Math.cos(a - 0.5),
      Y - 13 * Math.sin(a - 0.5),
      col,
      w,
    );
    seg(
      g,
      X,
      Y,
      X - 13 * Math.cos(a + 0.5),
      Y - 13 * Math.sin(a + 0.5),
      col,
      w,
    );
  }
  function dot(g, x, y, r, col) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
  function drawOrders() {
    const v = parameters(),
      o = orderData(),
      g = base($("momentum")),
      r = base($("rays"));
    $("po").textContent = v.p.toFixed(4);
    $("ao").textContent = v.a.toFixed(2) + "°";
    $("nio").textContent = v.ni.toFixed(2);
    $("noo").textContent = v.no.toFixed(2);
    const extent = Math.max(3, v.no + 1),
      X = (u) => 450 + (u * 350) / extent,
      y = 210;
    g.fillStyle = colors.light;
    g.fillRect(X(-v.no), 120, X(v.no) - X(-v.no), 160);
    seg(g, 70, y, 830, y, colors.muted);
    for (let u = -Math.floor(extent); u <= extent; u++) {
      seg(g, X(u), y - 5, X(u), y + 5, colors.muted);
      text(g, String(u), X(u) - 7, 310, colors.muted, 20);
    }
    text(
      g,
      t("light interval: −nₒ to +nₒ", "بازۀ نور: از ‎−nₒ‎ تا ‎+nₒ‎"),
      275,
      85,
      colors.teal,
      25,
    );
    text(g, "kₓ / k₀", 670, 375, colors.muted, 23);
    o.filter((a) => Math.abs(a.u) < extent).forEach((a) => {
      const col =
        a.state === "propagating"
          ? colors.teal
          : a.state === "grazing"
            ? colors.gold
            : colors.red;
      dot(g, X(a.u), y, 8, col);
      text(g, "m=" + a.m, X(a.u) - 24, a.m % 2 === 0 ? 160 : 250, col, 22);
    });
    seg(r, 65, 350, 835, 350, colors.ink, 5);
    seg(r, 450, 70, 450, 350, colors.rule);
    text(r, t("normal", "عمود"), 470, 65, colors.muted, 20);
    o.filter((a) => a.state !== "evanescent").forEach((a) => {
      const rr = rad(a.angle),
        X = 450 + 255 * Math.sin(rr),
        Y = 350 - 255 * Math.cos(rr),
        col = a.state === "grazing" ? colors.gold : colors.teal;
      arr(r, 450, 350, X, Y, col);
      text(
        r,
        "m=" + a.m + "  " + a.angle.toFixed(1) + "°",
        Math.max(25, Math.min(660, X - 65)),
        Math.max(35, Y - 18),
        col,
        22,
      );
    });
    if (!o.some((a) => a.state !== "evanescent"))
      text(
        r,
        t(
          "No propagating orders in this output medium",
          "در این محیط خروجی مرتبه‌ای منتشر نمی‌شود",
        ),
        100,
        190,
        colors.red,
        26,
      );
    $("orderTable").innerHTML = o
      .map(
        (a) =>
          `<tr><td>${a.m > 0 ? "+" : ""}${a.m}</td><td>${a.u.toFixed(4)}</td><td class="${a.state === "propagating" ? "prop" : a.state === "grazing" ? "graz" : "evan"}">${status[a.state]}</td><td>${a.angle === null ? "—" : a.angle.toFixed(2) + "°"}</td></tr>`,
      )
      .join("");
    const safe = 1 / (v.ni * Math.abs(Math.sin(rad(v.a))) + v.no),
      lag = 360 * v.ni * v.p * Math.sin(rad(v.a));
    $("bound").textContent =
      t(
        `A sufficient condition for all nonzero orders to be evanescent is p / λ₀ < ${number(safe, 4)}. The signed phase lag is ${number(lag, 2)}°. `,
        `برای میرا شدن همۀ مرتبه‌های غیرصفر کافی است نسبت دوره به طول موج کمتر از ‎${number(safe, 4)}‎ باشد. عقب‌افتادگی علامت‌دار فاز ‎${number(lag, 2)}°‎ است. `,
      ) +
      (Math.abs(v.ni * Math.sin(rad(v.a))) >= v.no
        ? t(
            "The zeroth order is grazing or evanescent here.",
            "مرتبۀ صفر در این حالت مماسی یا میراست.",
          )
        : t(
            "The zeroth order is open here.",
            "در این حالت مرتبۀ صفر باز است.",
          ));
  }
  function drawPhase() {
    const v = parameters(),
      delta = TAU * v.ni * v.p * Math.sin(rad(v.a)),
      g = base($("clocks"));
    for (let j = 0; j < 6; j++) {
      const x = 105 + j * 198,
        y = 146,
        R = 61,
        a = -timePhase + j * delta - Math.PI / 2;
      g.strokeStyle = colors.rule;
      g.beginPath();
      g.arc(x, y, R, 0, TAU);
      g.stroke();
      seg(g, x, y - R, x, y - R + 14, colors.muted);
      arr(
        g,
        x,
        y,
        x + (R - 8) * Math.cos(a),
        y + (R - 8) * Math.sin(a),
        colors.teal,
      );
      dot(g, x, y, 4, colors.ink);
      text(g, t("cell ", "سلول ") + number(j), x - 34, 245, colors.ink, 23);
      text(
        g,
        (-j * deg(delta)).toFixed(1) + "°",
        x - 49,
        281,
        colors.muted,
        22,
      );
    }
    const rotation = number(-deg(delta), 2);
    $("phaseReadout").textContent = t(
      `Relative phasor rotation per cell: ${rotation}°. The magnitude of each phasor remains one.`,
      `چرخش نسبیِ فازور از یک سلول به سلول بعد ‎${rotation}°‎ است. اندازۀ هر فازور یک می‌ماند.`,
    );
  }
  function drawNear() {
    const u = +$("u").value,
      g = base($("field")),
      d = base($("decay")),
      prop = u < 1,
      graz = Math.abs(u - 1) < 1e-9,
      alpha = prop ? 0 : TAU * Math.sqrt(u * u - 1),
      kz = prop ? TAU * Math.sqrt(1 - u * u) : 0;
    $("uo").textContent = u.toFixed(2);
    const w = 360,
      h = 180,
      img = g.createImageData(w, h);
    const neutral = rgb(colors.paper),
      positive = rgb(colors.red),
      negative = rgb(colors.blue);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const x = -2 + (4 * i) / (w - 1),
          z = 2 * (1 - j / (h - 1)),
          f =
            Math.cos(timePhase - TAU * u * x - kz * z) *
            (prop ? 1 : Math.exp(-alpha * z)),
          a = Math.abs(f),
          target = f >= 0 ? positive : negative,
          o = 4 * (j * w + i);
        for (let k = 0; k < 3; k++)
          img.data[o + k] = Math.round(
            neutral[k] + (target[k] - neutral[k]) * a,
          );
        img.data[o + 3] = 255;
      }
    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    off.getContext("2d").putImageData(img, 0, 0);
    g.drawImage(off, 70, 55, 600, 300);
    seg(g, 70, 355, 670, 355, colors.ink, 4);
    text(g, "x / λ₀: −2 to +2", 265, 401, colors.muted, 22);
    text(g, "z / λ₀", 8, 30, colors.muted, 20);
    text(g, "2", 24, 67, colors.muted, 20);
    text(g, "0", 24, 355, colors.muted, 20);
    const X = (z) => 85 + (550 * z) / 2,
      Y = (a) => 340 - 250 * a;
    seg(d, 85, 340, 635, 340, colors.muted);
    seg(d, 85, 90, 85, 340, colors.muted);
    [0, 1, 2].forEach((z) =>
      text(d, String(z), X(z) - 6, 375, colors.muted, 21),
    );
    text(d, "z / λ₀", 480, 415, colors.muted, 22);
    text(d, "|E| / |E(0)|", 95, 53, colors.muted, 24);
    d.beginPath();
    for (let i = 0; i <= 200; i++) {
      let z = (2 * i) / 200,
        a = prop ? 1 : Math.exp(-alpha * z);
      if (i === 0) d.moveTo(X(z), Y(a));
      else d.lineTo(X(z), Y(a));
    }
    d.strokeStyle = prop ? colors.blue : graz ? colors.gold : colors.red;
    d.lineWidth = 4;
    d.stroke();
    const kNormal = number(Math.sqrt(Math.abs(1 - u * u)), 4);
    const amplitude = number(Math.exp(-alpha), 4);
    const depth = number(1 / alpha, 4);
    $("nearReadout").textContent = prop
      ? t(
          `Propagating: k_z / k₀ = ${kNormal}. The amplitude envelope does not decay.`,
          `موج منتشر می‌شود و نسبت مؤلفۀ عمودی بردار موج به عدد موج خلأ ‎${kNormal}‎ است. پوشِ دامنه افت نمی‌کند.`,
        )
      : graz
        ? t(
            "At grazing incidence k_z = 0. Phase and amplitude are constant along z, with zero normal flux.",
            "در آستانۀ مماسی، مؤلفۀ عمودی بردار موج صفر است. در امتداد z فاز و دامنه ثابت‌اند و شار عمودی صفر است.",
          )
        : t(
            `Evanescent: α / k₀ = ${kNormal}. The amplitude at z = λ₀ is ${amplitude}. The decay length is ${depth} λ₀.`,
            `هارمونیک میراست و نسبت ضریب افت به عدد موج خلأ ‎${kNormal}‎ است. در ارتفاع یک طول موج، دامنه به ‎${amplitude}‎ می‌رسد و طول افت ‎${depth}‎ برابر طول موج است.`,
          );
  }
  function arrayValue(theta, N, p, steer) {
    const a = TAU * p * (Math.sin(rad(theta)) - Math.sin(rad(steer)));
    let re = 0,
      im = 0;
    for (let j = 0; j < N; j++) {
      re += Math.cos(j * a);
      im += Math.sin(j * a);
    }
    return (re * re + im * im) / (N * N);
  }
  function drawArray() {
    const N = +$("N").value,
      p = +$("ap").value,
      s = +$("as").value,
      g = base($("pattern")),
      X = (a) => 80 + (1040 * (a + 90)) / 180,
      Y = (v) => 382 - 305 * v;
    $("Nout").textContent = N;
    $("apout").textContent = p.toFixed(2);
    $("asout").textContent = s + "°";
    for (let v = 0; v <= 1.001; v += 0.25) {
      seg(g, 80, Y(v), 1120, Y(v), colors.rule);
      text(g, v.toFixed(2), 15, Y(v) + 6, colors.muted, 20);
    }
    for (let a = -90; a <= 90; a += 30) {
      text(g, a + "°", X(a) - 16, 420, colors.muted, 21);
    }
    seg(g, 80, 382, 1120, 382, colors.muted);
    g.beginPath();
    for (let i = 0; i <= 1800; i++) {
      const a = -90 + i * 0.1,
        V = arrayValue(a, N, p, s);
      if (i === 0) g.moveTo(X(a), Y(V));
      else g.lineTo(X(a), Y(V));
    }
    g.strokeStyle = colors.blue;
    g.lineWidth = 3;
    g.stroke();
    text(
      g,
      t("Normalized |AF|²", "توان نرمال‌شدۀ آرایه"),
      80,
      40,
      colors.ink,
      25,
    );
    text(
      g,
      t("Observation angle θ", "زاویۀ مشاهده θ"),
      490,
      466,
      colors.muted,
      22,
    );
    let lobes = [];
    for (let m = -5; m <= 5; m++) {
      const u = Math.sin(rad(s)) + m / p;
      if (Math.abs(u) < 1) {
        const a = deg(Math.asin(u));
        lobes.push(`m=${m}: ${a.toFixed(1)}°`);
        seg(g, X(a), 65, X(a), 382, colors.teal, 1);
      }
    }
    $("arrayReadout").textContent =
      t("Ideal peak directions: ", "جهت‌های قله‌های ایدئال: ") +
      lobes.join("  •  ") +
      t(
        ". Increase N to narrow the peaks.",
        " · برای باریک‌تر شدن قله‌ها، تعداد گسیلنده‌ها را افزایش دهید.",
      );
  }

  let exactPy = 1.2 / 1.55;
  function orders2D() {
    const v = parameters(),
      py = exactPy ?? +$("py").value,
      phi = rad(+$("phi").value),
      ux = v.ni * Math.sin(rad(v.a)) * Math.cos(phi),
      vy = v.ni * Math.sin(rad(v.a)) * Math.sin(phi),
      out = [];
    const ml = Math.min(-5, Math.floor(v.p * (-v.no - ux)) - 1),
      mh = Math.max(5, Math.ceil(v.p * (v.no - ux)) + 1),
      nl = Math.min(-5, Math.floor(py * (-v.no - vy)) - 1),
      nh = Math.max(5, Math.ceil(py * (v.no - vy)) + 1);
    for (let m = ml; m <= mh; m++)
      for (let n = nl; n <= nh; n++) {
        const u = ux + m / v.p,
          w = vy + n / py,
          r = Math.hypot(u, w),
          gap = r - v.no,
          state =
            Math.abs(gap) < 1e-9
              ? "grazing"
              : gap < 0
                ? "propagating"
                : "evanescent";
        out.push({
          m,
          n,
          u,
          v: w,
          r,
          state,
          polar:
            state === "evanescent"
              ? null
              : deg(Math.asin(Math.min(1, r / v.no))),
          azimuth: r < 1e-12 ? 0 : deg(Math.atan2(w, u)),
        });
      }
    return out;
  }
  function draw2D() {
    const v = parameters(),
      o = orders2D(),
      g = base($("circle2d")),
      py = exactPy ?? +$("py").value,
      extent = Math.max(2.6, v.no + 0.6),
      sc = 225 / extent,
      cx = 450,
      cy = 300;
    $("pyout").textContent = py.toFixed(4);
    $("phiout").textContent = $("phi").value + "°";
    g.fillStyle = colors.light;
    g.beginPath();
    g.arc(cx, cy, sc * v.no, 0, TAU);
    g.fill();
    g.strokeStyle = colors.teal;
    g.lineWidth = 3;
    g.stroke();
    seg(g, 100, cy, 800, cy, colors.rule);
    seg(g, cx, 55, cx, 545, colors.rule);
    text(g, "kₓ / k₀", 720, cy + 35, colors.muted, 21);
    text(g, "kᵧ / k₀", cx + 18, 50, colors.muted, 21);
    text(
      g,
      t("circle radius = nₒ = ", "شعاع دایره برابر nₒ است: ") + number(v.no, 2),
      270,
      580,
      colors.teal,
      24,
    );
    o.filter((a) => Math.abs(a.u) < 3.4 && Math.abs(a.v) < 2.6).forEach((a) => {
      const col =
        a.state === "propagating"
          ? colors.teal
          : a.state === "grazing"
            ? colors.gold
            : colors.red;
      const X = cx + a.u * sc,
        Y = cy - a.v * sc;
      dot(g, X, Y, 7, col);
      text(g, `(${a.m},${a.n})`, X + 10, Y - 11, col, 20);
    });
    const open = o.filter((a) => a.state !== "evanescent");
    const count = number(open.filter((a) => a.state === "propagating").length);
    $("twoDreadout").textContent =
      t(
        `${count} propagating channels in this output medium. `,
        `تعداد کانال‌های منتشرشونده در محیط خروجی ${count} است. `,
      ) +
      (v.no === 1.5
        ? t("Compare with the air side.", "این حالت را با سمت هوا مقایسه کنید.")
        : t(
            "Return to the substrate challenge to see additional channels.",
            "برای دیدن کانال‌های دیگر به حالت زیرلایه برگردید.",
          ));
    $("twoDtable").innerHTML = open
      .map(
        (a) =>
          `<tr><td>(${a.m},${a.n})</td><td>(${a.u.toFixed(4)},${a.v.toFixed(4)})</td><td class="${a.state === "propagating" ? "prop" : "graz"}">${status[a.state]}</td><td>${a.polar.toFixed(2)}°</td><td>${a.azimuth.toFixed(2)}°</td></tr>`,
      )
      .join("");
  }

  const renderers = {
    orders: drawOrders,
    twoD: draw2D,
    phase: drawPhase,
    near: drawNear,
    array: drawArray,
  };
  function refresh() {
    renderers[tab]();
  }
  const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
  function selectTab(selected) {
    tab = selected.dataset.tab;
    for (const button of tabs) {
      const active = selected === button;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
      $(button.getAttribute("aria-controls")).hidden = !active;
    }
    refresh();
  }
  for (const [index, button] of tabs.entries()) {
    button.addEventListener("click", () => selectTab(button));
    button.addEventListener("keydown", (event) => {
      const steps = { ArrowRight: fa ? -1 : 1, ArrowLeft: fa ? 1 : -1 };
      const next =
        event.key === "Home"
          ? tabs[0]
          : event.key === "End"
            ? tabs.at(-1)
            : tabs[(index + steps[event.key] + tabs.length) % tabs.length];
      if (!next) return;
      event.preventDefault();
      selectTab(next);
      next.focus();
    });
  }
  ["pitch", "angle", "ni", "no"].forEach((id) =>
    $(id).addEventListener("input", () => {
      exactPitch = null;
      exactAngle = null;
      refresh();
    }),
  );
  ["u", "N", "ap", "as"].forEach((id) =>
    $(id).addEventListener("input", refresh),
  );
  root.querySelectorAll("[data-preset]").forEach((b) =>
    b.addEventListener("click", () => {
      const presets = {
        chapter: [0.8 / 1.55, 45, 1, 1.5],
        normal: [0.8 / 1.55, 0, 1, 1],
        large: [2 / 1.55, 0, 1, 1],
        glass: [0.8 / 1.55, 0, 1, 1.5],
        cutoff: [0.8 / 1.55, deg(Math.asin(1.55 / 0.8 - 1.5)), 1, 1.5],
      };
      const v = presets[b.dataset.preset];
      exactPitch = v[0];
      exactAngle = v[1];
      ["pitch", "angle", "ni", "no"].forEach((id, i) => ($(id).value = v[i]));
      refresh();
    }),
  );
  const animationButtons = [$("animate"), $("animateNear")];
  function updateAnimationButtons() {
    animationButtons.forEach((button) => {
      button.textContent = playing
        ? t("Pause animation", "مکث پویانمایی")
        : t("Play animation", "پخش پویانمایی");
    });
  }
  for (const button of animationButtons) {
    button.addEventListener("click", () => {
      playing = !playing;
      updateAnimationButtons();
    });
  }
  updateAnimationButtons();
  $("propPreset").onclick = () => {
    $("u").value = 0.65;
    refresh();
  };
  $("evanPreset").onclick = () => {
    $("u").value = 1.4;
    refresh();
  };
  $("grazPreset").onclick = () => {
    $("u").value = 1;
    refresh();
  };
  $("py").addEventListener("input", () => {
    exactPy = null;
    refresh();
  });
  $("phi").addEventListener("input", refresh);
  $("twoDpreset").onclick = () => {
    exactPitch = 0.8 / 1.55;
    exactAngle = 45;
    exactPy = 1.2 / 1.55;
    $("pitch").value = exactPitch;
    $("angle").value = 45;
    $("ni").value = 1;
    $("no").value = 1.5;
    $("py").value = exactPy;
    $("phi").value = 0;
    refresh();
  };
  $("airSide").onclick = () => {
    $("no").value = 1;
    refresh();
  };
  let previous = 0;
  function tick(now) {
    if (playing && visible && !document.hidden && now - previous >= 70) {
      timePhase += 0.12;
      if (tab === "phase" || tab === "near") refresh();
      previous = now;
    }
    requestAnimationFrame(tick);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  }).observe(root);
  new MutationObserver(() => {
    readTheme();
    refresh();
  }).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  exactPitch = 0.8 / 1.55;
  refresh();
  requestAnimationFrame(tick);
})();
