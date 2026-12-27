/* The floating stars behind "Call me" on the project pages */
import { floatStars } from "./stars.js";

// Across (0 to 1), pixels from the top, size in pixels
floatStars(document.getElementById("callStars"), [
  { wide: [0.14, 190, 120], small: [0.16, 82, 46] },
  { wide: [0.87, 150, 76], small: [0.84, 100, 62] },
  { wide: [0.8, 440, 104], small: [0.86, 500, 40] },
  { wide: [0.24, 470, 52] },
]);
