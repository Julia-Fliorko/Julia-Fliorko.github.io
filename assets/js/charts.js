/* Small glowing charts, one per project, floating in the hero.

   All but housing use the real numbers from those projects.
   Housing is a sketch of its three price tiers. */
(function () {
  const DARK = {
    HOT: "#f5628c", WARM: "#f3dc97", COOL: "#8fe0c9", LINE: "rgba(240,215,222,.3)",
    STOPS: [[0, [106, 62, 80]], [0.4, [214, 78, 108]], [0.7, [244, 150, 118]], [1, [243, 220, 151]]],
    onLow: "#f0dfe3", onHigh: "#1b1014", glow: 1,
  };
  const LIGHT = {
    HOT: "#e23f70", WARM: "#d9930f", COOL: "#1d9c80", LINE: "rgba(27,16,20,.28)",
    STOPS: [[0, [250, 214, 200]], [0.4, [247, 160, 150]], [0.7, [240, 104, 136]], [1, [230, 72, 116]]],
    onLow: "#1b1014", onHigh: "#1b1014", glow: 0,
  };
  let HOT, WARM, COOL, LINE, STOPS, look;
  function pickTheme() {
    look = document.documentElement.dataset.theme === "light" ? LIGHT : DARK;
    ({ HOT, WARM, COOL, LINE, STOPS } = look);
  }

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

  const glow = (c, color, blur) => { c.shadowColor = color; c.shadowBlur = blur * look.glow; };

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
        c.fillStyle = t > 0.4 ? look.onHigh : look.onLow;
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

    // U.S. flu deaths per month, 2009 to 2017, in hundreds
    influenza_staffing(c, w, h, u) {
      axes(c, w, h);
      const v = [46, 42, 44, 37, 33, 32, 30, 28, 30, 44, 43, 42, 46, 39, 44, 37, 33, 30, 30, 27, 28, 33, 36, 43, 54, 51, 52, 39, 36, 32, 31, 29, 28, 32, 34, 38, 46, 40, 46, 36, 32, 28, 28, 28, 29, 32, 34, 54, 90, 55, 50, 40, 33, 29, 29, 29, 27, 31, 33, 47, 73, 48, 45, 39, 35, 30, 30, 27, 28, 32, 32, 58, 94, 58, 50, 42, 35, 31, 29, 28, 28, 33, 32, 38, 47, 45, 55, 44, 34, 28, 28, 26, 27, 30, 32, 44, 63, 60, 59, 41, 32, 28, 27, 26, 27, 31, 33, 55];
      const pts = v.map((n, i) => [(i / (v.length - 1)) * w, h - ((n - 15) / 82) * h]);
      const fill = c.createLinearGradient(0, 0, 0, h);
      fill.addColorStop(0, "rgba(245,98,140,.45)"); fill.addColorStop(1, "rgba(245,98,140,0)");
      curve(c, pts); c.lineTo(w, h); c.lineTo(0, h); c.fillStyle = fill; c.shadowBlur = 0; c.fill();
      const heat = c.createLinearGradient(0, 0, 0, h);
      heat.addColorStop(0, HOT); heat.addColorStop(0.5, WARM); heat.addColorStop(0.8, COOL);
      c.lineWidth = 2.6 * u; c.lineJoin = "round"; glow(c, HOT, 10 * u); c.strokeStyle = heat; curve(c, pts); c.stroke();
    },

    // Share of global game sales, 1983 to 2016: North America, Europe, Japan
    game_sales(c, w, h, u) {
      axes(c, w, h);
      const shares = [
        [[48.2, 28.3, 27.0, 53.4, 53.5, 33.4, 25.0, 30.1, 45.9, 38.0, 55.1, 42.9, 51.9, 28.8, 24.3, 19.5, 20.8, 21.2, 12.0, 10.6, 9.6, 9.9, 11.8, 14.2, 9.9, 8.9, 9.3, 9.9, 10.3, 14.2, 12.9, 11.7, 12.8, 19.3], HOT],
        [[46.2, 66.1, 62.5, 33.7, 38.9, 50.6, 61.5, 51.5, 39.6, 44.5, 32.9, 35.6, 28.2, 43.6, 47.1, 50.0, 50.2, 46.9, 52.5, 54.7, 54.1, 53.1, 52.7, 50.5, 51.1, 51.8, 50.8, 50.7, 46.7, 42.6, 42.0, 39.2, 38.9, 31.9], WARM],
        [[4.8, 4.2, 8.8, 7.7, 6.5, 14.0, 11.5, 15.4, 12.3, 15.4, 10.1, 18.8, 16.9, 23.7, 24.0, 26.1, 24.9, 26.2, 28.6, 27.7, 29.0, 25.6, 26.5, 24.8, 26.3, 27.2, 28.7, 29.4, 32.5, 32.7, 34.2, 37.3, 36.9, 37.7], COOL],
      ];
      shares.forEach(([v, col]) => {
        glow(c, col, 9 * u); c.strokeStyle = col; c.lineWidth = 2.8 * u; c.lineJoin = "round";
        curve(c, v.map((n, i) => [(i / 33) * w, h - (n / 70) * h])); c.stroke();
      });
    },
  };

  /* Draw a project's chart into the box x, y, w, h of a 2D context. */
  function draw(ctx, id, x, y, w, h) {
    if (!CHARTS[id]) return;
    pickTheme();
    ctx.save();
    ctx.translate(x, y);
    CHARTS[id](ctx, w, h, h / 130);
    ctx.restore();
  }

  window.ProjectCharts = { draw };
})();
