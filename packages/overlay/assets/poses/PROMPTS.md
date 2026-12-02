# Mascot poses

Quicktrace shows a different pose for each mood. Any pose missing from this
folder falls back to the base illustration (`../mascot-original.webp`) with
motion and effects on top, so you can add poses one at a time.

## How to generate them

Use an image model that accepts a **reference image** (character reference /
image prompt). Attach `../mascot-original.webp` every time, so the character
stays on-model, and generate at about 1300 × 1200.

Start every prompt with this block, then add the pose line from the table:

> Same character as the reference image: a small, round, fluffy charcoal-black
> creature with felt-like fur and spiky tufts, one brass steampunk goggle with
> a glowing amber lens over its right eye, a curved black antenna ending in a
> glowing teal bulb, a dark navy knitted scarf with teal dashed stitching, a
> brown leather satchel on a strap across the body, holding a brass magnifying
> glass. Soft 3D render, plush toy materials, warm studio lighting from the top
> left, same proportions and colours as the reference. Full body, centred, the
> antenna bulb fully visible. **Transparent background**, no shadow on the
> ground, no text.

| File               | Mood                                   | Pose line to append                                                                                                                      |
| ------------------ | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `idle.webp`        | Nothing to report                      | Standing relaxed, magnifying glass lowered at its side, calm content smile, both eyes open, looking slightly towards the viewer.         |
| `scanning.webp`    | Measuring after a click or page change | Leaning forward, holding the magnifying glass up to its goggle eye, peering intently through it, focused expression, scarf tail swaying. |
| `alert.webp`       | New issues to look at                  | Pointing excitedly up and to the side with its free paw, magnifying glass raised, eyebrows up, mouth open in an "aha!" expression.       |
| `worried.webp`     | Something is poor                      | Hunched slightly, both paws clutching the magnifying glass to its chest, worried brows, small frown, fur a little frazzled.              |
| `celebrating.webp` | A page just came up clean              | Jumping with both arms raised in triumph, magnifying glass held high, big open smile, eyes squeezed happily shut, scarf flying.          |
| `inspecting.webp`  | Cursor/inspect mode                    | Crouched low and sneaking, holding the magnifying glass out in front at arm's length, one eye squinting, curious grin.                   |
| `sleeping.webp`    | Idle for a minute                      | Sitting down, curled up and dozing, eyes closed, head tilted, magnifying glass resting in its lap, antenna drooping slightly.            |

Tips:

- Generate a few candidates per pose and keep the one whose fur, goggle and
  scarf match the reference most closely. Consistency matters more than drama.
- If the model adds a background, remove it (any background-removal tool) and
  export a WebP with transparency.

## Adding a pose

1. Save it here as `<name>.webp` (names from the table above).
2. In `poses.json`, add where the **antenna bulb** and **lens** are in the
   trimmed image, as `[left %, top %, width %]`. This keeps the status light
   and lens glint lined up. For example:

   ```json
   "celebrating": { "antenna": [58, 2, 9], "lens": [70, 4, 22] }
   ```

   (A quick way to find them is to open the trimmed image in any editor and
   read the bulb's left/top/width as a percentage of the image size.)
3. Run `node assets/embed.mjs` from `packages/overlay`. It trims and resizes
   each pose (with ImageMagick installed) and embeds it.
