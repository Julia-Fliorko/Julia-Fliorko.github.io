/* Small glowing charts, one per project, floating in the hero.

   Weather, churn and movie rentals use the real numbers from those projects.
   The other three are sketches of the kind of chart in the project. */
(function () {
  const HOT = "#ff5fb8", WARM = "#ffdb74", COOL = "#4fe3ff", LINE = "rgba(215,210,255,.3)";
  const STOPS = [[0, [70, 80, 255]], [0.4, [79, 227, 255]], [0.7, [255, 219, 116]], [1, [255, 95, 184]]];

  function ramp(t) {
    t = Math.min(1, Math.max(0, t));
    let i = 1;
    while (i < STOPS.length - 1 && t > STOPS[i][0]) i++;
    const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], k = (t - a) / (b - a);
    return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * k)).join(",")})`;
  }

  // Same "random" numbers on every load, so charts never jump between visits
  function seeded(seed) {
    return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  }

  const glow = (c, color, blur) => { c.shadowColor = color; c.shadowBlur = blur; };

  function axes(c, w, h) {
    c.shadowBlur = 0;
    c.strokeStyle = LINE;
    c.lineWidth = Math.max(1, w / 260);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, h); c.lineTo(w, h); c.stroke();
  }

  function curve(c, pts) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  }

  const CHARTS = {
    // Confusion matrix of the weather image classifier (rows: true label)
    pleasant_weather_prediction(c, w, h, u) {
      const m = [[43, 2, 15, 0], [4, 38, 1, 0], [3, 1, 46, 0], [0, 0, 3, 68]];
      const s = Math.min(w, h) / 4, x0 = (w - s * 4) / 2;
      c.textAlign = "center"; c.textBaseline = "middle";
      c.font = `600 ${s * 0.34}px "Funnel Sans", sans-serif`;
      m.forEach((row, i) => row.forEach((v, j) => {
        const t = v / 68, col = ramp(0.2 + t * 0.8);
        c.globalAlpha = 0.14 + Math.sqrt(t) * 0.8;
        glow(c, col, t > 0.4 ? 14 * u : 0);
        c.fillStyle = col;
        c.fillRect(x0 + j * s + 2 * u, i * s + 2 * u, s - 4 * u, s - 4 * u);
        c.shadowBlur = 0; c.globalAlpha = 1;
        c.fillStyle = t > 0.4 ? "#0d0a1f" : "#dcd8ff";
        c.fillText(v, x0 + (j + 0.5) * s, (i + 0.52) * s);
      }));
    },

    // Price against size, three affordability tiers
    us_housing_market(c, w, h, u) {
      axes(c, w, h);
      const r = seeded(41);
      [[COOL, 0.14], [WARM, 0.42], [HOT, 0.74]].forEach(([col, mid]) => {
        glow(c, col, 9 * u); c.fillStyle = col;
        for (let i = 0; i < 26; i++) {
          const x = 0.06 + r() * 0.9, y = mid + (r() - 0.5) * 0.24 + (x - 0.5) * 0.12;
          c.globalAlpha = 0.55 + r() * 0.45;
          c.beginPath(); c.arc(x * w, h - y * h, (1.8 + r() * 1.6) * u, 0, 7); c.fill();
        }
      });
      c.globalAlpha = 1;
    },

    // Instacart orders by hour of day, in millions
    customer_churn_pipeline(c, w, h, u) {
      axes(c, w, h);
      const v = [0.22, 0.12, 0.07, 0.05, 0.05, 0.09, 0.29, 0.89, 1.72, 2.45, 2.76, 2.74, 2.62, 2.66, 2.69, 2.66, 2.53, 2.09, 1.64, 1.26, 0.98, 0.8, 0.63, 0.4];
      const s = w / v.length;
      v.forEach((n, i) => {
        const t = n / 2.76, bh = t * h * 0.94;
        c.fillStyle = ramp(0.15 + t * 0.85);
        glow(c, c.fillStyle, 10 * u);
        c.fillRect(i * s + s * 0.18, h - bh, s * 0.64, bh);
      });
    },

    // Customers by country: India, China, United States, Japan, Mexico, Brazil, Russia
    movie_rentals_sql(c, w, h, u) {
      const v = [60, 53, 36, 31, 30, 28, 28].map((n) => n / 60), s = h / v.length;
      v.forEach((t, i) => {
        c.fillStyle = ramp(t); glow(c, c.fillStyle, 10 * u);
        c.beginPath(); c.roundRect(0, i * s + s * 0.2, w * t, s * 0.56, s * 0.12); c.fill();
      });
    },

    // Flu seasons with a dashed forecast
    influenza_staffing(c, w, h, u) {
      axes(c, w, h);
      const f = (x) => 0.12 + 0.68 * Math.pow(0.5 + 0.5 * Math.cos((x * 4 - 0.55) * 2 * Math.PI), 3) * (0.72 + 0.28 * Math.sin(x * 9 + 1));
      const pts = (a, b) => Array.from({ length: 90 }, (_, i) => { const x = a + (b - a) * i / 89; return [x * w, h - f(x) * h]; });
      const past = pts(0, 0.72), next = pts(0.72, 1);
      const fill = c.createLinearGradient(0, 0, 0, h);
      fill.addColorStop(0, "rgba(79,227,255,.35)"); fill.addColorStop(1, "rgba(79,227,255,0)");
      curve(c, past); c.lineTo(0.72 * w, h); c.lineTo(0, h); c.fillStyle = fill; c.shadowBlur = 0; c.fill();
      c.lineWidth = 3 * u; c.lineJoin = "round";
      glow(c, COOL, 12 * u); c.strokeStyle = COOL; curve(c, past); c.stroke();
      glow(c, HOT, 12 * u); c.strokeStyle = HOT; c.setLineDash([7 * u, 6 * u]); curve(c, next); c.stroke(); c.setLineDash([]);
    },

    // Sales by region over the years: up to a peak, then down
    game_sales(c, w, h, u) {
      axes(c, w, h);
      const n = 40, up = (x) => Math.exp(-Math.pow((x - 0.66) / 0.24, 2)) * 0.86 + 0.05;
      const layers = [[1, WARM], [0.52, HOT], [0.2, COOL]];
      layers.forEach(([share, col]) => {
        const pts = Array.from({ length: n }, (_, i) => { const x = i / (n - 1); return [x * w, h - up(x) * h * share]; });
        c.shadowBlur = 0; c.fillStyle = "#12102a";
        curve(c, pts); c.lineTo(w, h); c.lineTo(0, h); c.closePath(); c.fill();
        c.globalAlpha = 0.3; c.fillStyle = col; c.fill(); c.globalAlpha = 1;
        glow(c, col, 9 * u); c.strokeStyle = col; c.lineWidth = 2.4 * u; curve(c, pts); c.stroke();
      });
    },
  };

  /* Draw a project's chart into the box x, y, w, h of a 2D context. */
  function draw(ctx, id, x, y, w, h) {
    if (!CHARTS[id]) return;
    ctx.save();
    ctx.translate(x, y);
    CHARTS[id](ctx, w, h, h / 130);
    ctx.restore();
  }

  window.ProjectCharts = { draw };
})();
