/** Custom properties for the dark (default) and light themes, spliced into `:host`. */
export const DARK = `
  /* Quicktrace dark: near-black and neutral like Vercel's toolbar, with the mascot's teal signal and brass keys. */
  --bg: #0a0a0a;
  --bg-2: #000000;
  --hover: rgb(255 255 255 / 0.05);
  --active: rgb(255 255 255 / 0.09);
  /* Dividers sit on near-black, so they need more white than the light theme needs black to read. */
  --border: rgb(255 255 255 / 0.13);
  --border-2: rgb(255 255 255 / 0.2);
  /* The lines that split the panel into regions (header, vitals band, list and inspector) read above row borders. */
  --divider: rgb(255 255 255 / 0.2);
  --text: #ededed;
  --text-2: #bdbdbd;
  /* Second lines and labels: bright enough to read at 11px on near-black, still a step under --text-2. */
  --text-3: #a8a8a8;
  --dimmest: #2e2e2e;
  --accent: #3cc5b8;
  --accent-text: #04201d;
  --sel: #ededed;
  --sel-text: #0a0a0a;
  --comp: #5fd4c6;
  --attr: #c8a978;
  --val: #d7dde6;
  --poor: #ff6b6b;
  --on-poor: #2b0707;
  --warn: #f0a93b;
  --good: #46c98a;
  --inverse: #ededed;
  --inverse-text: #0a0a0a;
  --hit: rgb(255 107 107 / 0.12);
  /* Edges are solid: the surface is clipped to the padding box, so a see-through border shows the page behind it. */
  --edge: #262626;
  --shadow: 0 4px 8px -4px rgb(0 0 0 / 0.3), 0 16px 32px -12px rgb(0 0 0 / 0.35);
  --rim: drop-shadow(0 0 1px rgb(255 255 255 / 0.45)) drop-shadow(0 8px 12px rgb(0 0 0 / 0.6));
  /* Bright enough to hold the panel's outline against a dark page and the cards' against the near-black band. */
  --panel-edge: #474747;
  --card-edge: rgb(255 255 255 / 0.15);
  /* A faint top highlight, a tight contact shadow and one soft drop. */
  --panel-shadow: inset 0 1px 0 rgb(255 255 255 / 0.05), 0 1px 2px rgb(0 0 0 / 0.16), 0 16px 40px -16px rgb(0 0 0 / 0.4);
  --float-edge: #2a2a2a;
  --float-shadow: inset 0 1px 0 rgb(255 255 255 / 0.05), 0 1px 2px rgb(0 0 0 / 0.16), 0 10px 28px -10px rgb(0 0 0 / 0.4);
  --tr-ink: #2a2a2a;
  --tr-ink-solid: #0a0a0a;
  --tr-rim: rgb(255 255 255 / 0.26);
  --tr-bone: #ece7de;
  --tr-brass: #c8a978;
  color-scheme: dark;
`

export const LIGHT = `
  /* Quicktrace light: white and neutral like Vercel's, the same teal signal and brass keys, darkened for contrast. */
  --bg: #ffffff;
  --bg-2: #fafafa;
  --hover: rgb(0 0 0 / 0.04);
  --active: rgb(0 0 0 / 0.07);
  --border: rgb(0 0 0 / 0.08);
  --border-2: rgb(0 0 0 / 0.14);
  --divider: rgb(0 0 0 / 0.1);
  --text: #171717;
  --text-2: #666666;
  --text-3: #707070;
  --dimmest: #e0e0e0;
  --accent: #0d8478;
  --accent-text: #ffffff;
  --sel: #171717;
  --sel-text: #ffffff;
  --comp: #0b7a6f;
  --attr: #8a6532;
  --val: #2d3e63;
  --poor: #d93036;
  --on-poor: #ffffff;
  --warn: #b86e00;
  --good: #1f8a56;
  --inverse: #171717;
  --inverse-text: #ffffff;
  --hit: rgb(217 48 54 / 0.07);
  /* Edges are solid for the same reason as in dark: the surface is clipped to the padding box. */
  --edge: #ebebeb;
  --shadow: 0 2px 4px -2px rgb(0 0 0 / 0.06), 0 12px 28px -8px rgb(0 0 0 / 0.12);
  --rim: drop-shadow(0 1px 1px rgb(0 0 0 / 0.08)) drop-shadow(0 6px 10px rgb(0 0 0 / 0.14));
  --panel-edge: #ededed;
  --card-edge: rgb(0 0 0 / 0.08);
  /* No outline in light: on a white page the soft drop shadow alone separates the panel. */
  /* A hairline edge and no contact shadow: the soft drop alone lifts the panel off the page, as Vercel's does. */
  --panel-shadow: 0 4px 12px -4px rgb(0 0 0 / 0.06), 0 20px 48px -16px rgb(0 0 0 / 0.16);
  --float-edge: #ededed;
  --float-shadow: 0 4px 10px -4px rgb(0 0 0 / 0.06), 0 14px 32px -12px rgb(0 0 0 / 0.14);
  --tr-ink: #171717;
  --tr-ink-solid: #171717;
  --tr-rim: transparent;
  --tr-bone: #ece7de;
  --tr-brass: #8a6532;
  color-scheme: light;
`
