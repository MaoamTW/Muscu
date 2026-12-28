/**
 * bodyZones.js — Zones musculaires à toucher sur les corps (images/corps/*.webp, 800 × 1400).
 * -----------------------------------------------------------------------
 * Points dessinés sur la moitié gauche de l'image ; l'autre côté est obtenu par
 * symétrie. "center" : demi-contour à cheval sur l'axe du corps.
 */
export const ZONES = {
  pectoraux: { label: "Pectoraux", group: "Pectoraux" },
  epaules: { label: "Épaules", group: "Épaules" },
  trapezes: { label: "Trapèzes", group: "Dos" },
  biceps: { label: "Biceps", group: "Bras" },
  triceps: { label: "Triceps", group: "Bras" },
  avantbras: { label: "Avant-bras", group: "Bras" },
  abdominaux: { label: "Abdominaux", group: "Abdominaux" },
  obliques: { label: "Obliques", group: "Abdominaux" },
  dos: { label: "Dos", group: "Dos" },
  lombaires: { label: "Bas du dos", group: "Dos" },
  fessiers: { label: "Fessiers", group: "Fessiers" },
  quadriceps: { label: "Quadriceps", group: "Jambes" },
  ischios: { label: "Ischio-jambiers", group: "Jambes" },
  mollets: { label: "Mollets", group: "Jambes" },
};

const SHAPES = {
  male: {
    face: {
      trapezes: "350,214 338,230 298,248 330,260 366,258 362,236",
      epaules: "300,260 268,260 232,272 205,305 194,350 214,366 244,352 262,334 282,298",
      pectoraux: "394,300 396,350 396,386 370,416 325,436 290,426 268,396 262,350 288,308 330,286 374,284",
      biceps: "246,362 216,372 186,396 166,445 160,488 186,504 215,480 240,430 252,390",
      avantbras: "154,500 126,520 96,580 78,660 104,672 140,625 175,565 198,512",
      abdominaux: { center: "400,430 352,442 344,500 347,560 360,596 400,602" },
      obliques: "284,440 312,446 336,460 336,520 339,570 350,598 280,598 278,560 282,500 274,460",
      quadriceps: "300,640 344,684 376,764 382,840 360,910 343,965 318,976 284,962 262,938 250,880 246,800 262,716",
      mollets: "252,1040 232,1088 226,1130 236,1190 250,1250 284,1250 300,1190 315,1130 312,1080 286,1050",
    },
    dos: {
      trapezes: { center: "400,186 364,206 340,232 290,256 322,286 356,332 380,390 400,450" },
      epaules: "286,264 242,270 210,300 195,350 222,354 246,336 270,302",
      dos: "316,294 350,346 378,406 390,462 384,518 354,540 312,522 284,490 267,440 254,392 260,346 284,308",
      lombaires: { center: "400,474 390,522 358,550 332,576 326,600 400,603" },
      triceps: "226,362 196,384 170,434 158,480 184,498 212,480 240,430 251,388 246,366",
      avantbras: "154,500 126,520 96,580 78,660 104,672 140,625 175,565 198,512",
      fessiers: "394,662 360,640 310,646 276,690 254,750 268,790 320,806 370,792 392,764",
      ischios: "384,812 330,822 262,806 247,830 249,900 261,960 290,986 325,986 345,945 365,890 381,842",
      mollets: "270,1030 240,1065 226,1120 234,1175 255,1216 285,1206 310,1160 318,1105 312,1055 292,1030",
    },
  },
  female: {
    face: {
      trapezes: "354,214 342,230 304,246 332,258 366,256 362,236",
      epaules: "302,254 264,256 236,270 222,305 216,346 236,358 258,345 278,308",
      pectoraux: "394,322 396,370 394,412 364,442 326,448 296,430 285,386 286,340 312,312 356,302",
      biceps: "262,356 232,362 212,396 200,440 188,480 212,500 238,470 258,425 268,386",
      avantbras: "180,502 154,542 124,606 98,664 124,668 165,625 204,570 226,524",
      abdominaux: { center: "400,474 356,480 350,530 349,580 364,610 400,618" },
      obliques: "302,478 342,482 340,530 339,580 352,612 276,612 284,580 301,536 304,506",
      quadriceps: "290,650 340,692 376,764 377,840 362,900 352,960 325,972 295,965 275,930 258,850 248,780 262,700",
      mollets: "286,1040 262,1085 256,1130 264,1200 275,1255 312,1255 325,1200 341,1130 338,1080 315,1050",
    },
    dos: {
      trapezes: { center: "400,190 366,210 342,232 298,250 326,286 360,332 382,386 400,440" },
      epaules: "302,254 260,257 233,274 220,310 215,346 240,354 262,336 282,300",
      dos: "322,294 355,346 382,402 391,456 384,514 350,524 318,506 303,460 286,410 281,370 287,330 300,305",
      lombaires: { center: "400,472 390,516 352,540 324,570 318,606 400,610" },
      triceps: "256,358 230,365 212,400 198,445 188,480 215,496 240,468 262,420 271,386",
      avantbras: "180,502 154,542 124,606 98,664 124,668 165,625 204,570 226,524",
      fessiers: "394,662 360,640 310,650 276,690 251,745 262,776 310,790 365,780 390,756",
      ischios: "384,792 330,802 262,786 249,802 255,870 269,940 285,976 325,980 350,945 362,880 378,830",
      mollets: "295,1030 270,1060 256,1115 264,1175 285,1216 312,1206 332,1160 344,1105 338,1055 315,1030",
    },
  },
};

const AXIS = 800;
const parse = (text) => text.split(" ").map((pair) => pair.split(",").map(Number));
const mirror = (points) => points.map(([x, y]) => [AXIS - x, y]);

/** Contour fermé et lissé (Catmull-Rom converti en courbes de Bézier). */
function smoothPath(points) {
  const at = (i) => points[(i + points.length) % points.length];
  let d = `M${points[0].join(" ")}`;
  points.forEach((p1, i) => {
    const [p0, p2, p3] = [at(i - 1), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${[...c1, ...c2, ...p2].map((n) => Math.round(n)).join(" ")}`;
  });
  return `${d}Z`;
}

/** Zones d'une vue : [{ id, label, d }], les deux côtés réunis dans un seul tracé. */
export function zonesFor(model, view) {
  return Object.entries(SHAPES[model][view]).map(([id, shape]) => {
    if (shape.center) {
      const half = parse(shape.center);
      const other = mirror(half).reverse().slice(1, -1);
      return { id, label: ZONES[id].label, d: smoothPath([...half, ...other]) };
    }
    const side = parse(shape);
    return { id, label: ZONES[id].label, d: smoothPath(side) + smoothPath(mirror(side)) };
  });
}

/** Vue où la zone se voit le mieux, et cadrage pour l'afficher en gros. */
export function bestView(id, model) {
  const view = ["triceps", "dos", "lombaires", "fessiers", "ischios", "mollets", "trapezes"].includes(id) ? "dos" : "face";
  const shape = SHAPES[model][view][id];
  const ys = parse(shape.center ?? shape).map(([, y]) => y);
  return { view, centerY: (Math.min(...ys) + Math.max(...ys)) / 2 };
}
