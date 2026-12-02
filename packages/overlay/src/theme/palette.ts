/** Custom properties for the dark (default) and light themes, spliced into `:host`. */
export const DARK = `
  /* Quicktrace: warm graphite, bone text, a teal signal (the mascot's antenna) and brass keys (its goggle). */
  --bg: #1d1c1a;
  --bg-2: #181715;
  --hover: rgb(255 248 235 / 0.05);
  --active: rgb(255 248 235 / 0.09);
  --border: #2f2d2a;
  --border-2: #403d38;
  --text: #f1ede6;
  --text-2: #b3ada3;
  --text-3: #858077;
  --dimmest: #4a4640;
  --accent: #3cc5b8;
  --accent-text: #0f1a19;
  --sel: #ece7de;
  --sel-text: #1b1a18;
  --comp: #5fd4c6;
  --attr: #c8a978;
  --val: #d7dde6;
  --poor: #ff6b6b;
  --warn: #f0a93b;
  --good: #46c98a;
  --inverse: #ece7de;
  --inverse-text: #1b1a18;
  --hit: rgb(255 107 107 / 0.12);
  --edge: #34322e;
  --shadow: 0 2px 4px rgb(0 0 0 / 0.3), 0 18px 44px -10px rgb(0 0 0 / 0.6);
  --rim: drop-shadow(0 0 1px rgb(255 240 220 / 0.5)) drop-shadow(0 8px 12px rgb(0 0 0 / 0.45));
  --panel-edge: rgb(255 248 235 / 0.1);
  --panel-shadow: 0 1px 2px rgb(0 0 0 / 0.3), 0 18px 44px -16px rgb(0 0 0 / 0.6);
  --float-edge: rgb(255 248 235 / 0.09);
  --float-shadow: 0 1px 2px rgb(0 0 0 / 0.25), 0 10px 24px -10px rgb(0 0 0 / 0.5);
  --tr-ink: #3a3834;
  --tr-ink-solid: #1d1c1a;
  --tr-rim: rgb(255 248 235 / 0.26);
  --tr-bone: #ece7de;
  --tr-brass: #c8a978;
  color-scheme: dark;
`

export const LIGHT = `
  --bg: #ffffff;
  --bg-2: #f8f7f4;
  --hover: rgb(40 30 10 / 0.035);
  --active: rgb(40 30 10 / 0.07);
  --border: #ebe8e2;
  --border-2: #dcd8d0;
  --text: #1b1a18;
  --text-2: #5f5a52;
  --text-3: #959087;
  --dimmest: #d6d2ca;
  --accent: #0d8478;
  --accent-text: #ffffff;
  --sel: #1d1c1a;
  --sel-text: #f6f3ee;
  --comp: #0b7a6f;
  --attr: #94703c;
  --val: #2d3e63;
  --poor: #d93f3f;
  --warn: #c2770a;
  --good: #22855a;
  --inverse: #1d1c1a;
  --inverse-text: #ffffff;
  --hit: rgb(217 63 63 / 0.07);
  --edge: #dedad2;
  --shadow: 0 1px 2px rgb(30 20 0 / 0.05), 0 14px 36px -10px rgb(30 20 0 / 0.2);
  --rim: drop-shadow(0 6px 10px rgb(0 0 0 / 0.18));
  --panel-edge: rgb(30 20 0 / 0.08);
  --panel-shadow: 0 1px 2px rgb(30 20 0 / 0.04), 0 14px 36px -14px rgb(30 20 0 / 0.16);
  --float-edge: rgb(30 20 0 / 0.07);
  --float-shadow: 0 1px 2px rgb(30 20 0 / 0.04), 0 8px 22px -8px rgb(30 20 0 / 0.12);
  --tr-ink: #1d1c1a;
  --tr-ink-solid: #1d1c1a;
  --tr-rim: transparent;
  --tr-bone: #ece7de;
  --tr-brass: #94703c;
  color-scheme: light;
`
