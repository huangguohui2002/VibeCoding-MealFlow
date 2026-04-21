# Design System Strategy: The Organic Editorial

## 1. Overview & Creative North Star
**Creative North Star: "The Living Canvas"**

This design system transcends the rigidity of digital grids by embracing the imperfections and fluid logic of the natural world. It is a "High-End Editorial" experience that prioritizes breath over density and tactility over flat pixels. Unlike standard "eco-friendly" templates that rely on clichés, this system utilizes **Organic Brutalism**—a philosophy that combines bold, asymmetric layouts with the soft, rounded forms of river stones.

To break the "template" look, designers must lean into intentional asymmetry. Elements should not always snap to a strict column; instead, allow images and text blocks to overlap slightly, mimicking the way leaves settle on a forest floor. Use the "Full" roundness constraint not just as a styling choice, but as a structural mandate to create a UI that feels "eroded" by water rather than cut by a machine.

---

## 2. Colors & Tactility
The palette is rooted in earth and flora, but its application must be sophisticated.

### Tonal Strategy
*   **Primary (#334537 / #4A5D4E):** Used for moments of grounding and authority.
*   **Secondary (#4A626D / #78909C):** Represents water and air, used for secondary actions and cool-toned accents.
*   **Surface & Neutrals (#FCF9F4 / #F5F2ED):** The "Sand & Paper" foundation.

### The Rules of Engagement
*   **The "No-Line" Rule:** 1px solid borders are strictly prohibited for sectioning. Boundaries are created through background shifts (e.g., a `surface-container-low` section on a `surface` background). This ensures the UI feels like a continuous landscape rather than a series of boxes.
*   **Surface Hierarchy:** Use the `surface-container` tiers (Lowest to Highest) to create depth. Treat the screen as stacked sheets of fine, heavy-weight paper.
*   **Signature Textures:** Every `surface` background must include a subtle, non-tiling texture of paper fiber or stone grain (opacity 3-5%). This "haptic noise" removes the clinical feel of digital screens.
*   **The Glass & Gradient Rule:** For floating elements, use **Glassmorphism**. Apply `surface` colors at 70-80% opacity with a `24px` backdrop blur. For CTAs, use a subtle radial gradient from `primary` to `primary_container` to give the button a 3D, "pebble" roundness.

---

## 3. Typography
The system uses a pairing of **Plus Jakarta Sans** for expressive moments and **Manrope** for functional clarity.

*   **Display & Headline (Plus Jakarta Sans):** These are your "Editorial Voice." Use `display-lg` with tight letter-spacing and generous line-height to create a calm, authoritative presence. 
*   **Body & Labels (Manrope):** Chosen for its soft, humanist terminals. It maintains readability while echoing the organic curves of the UI.
*   **Contrast:** All critical text must use `on-surface` (#1C1C19) or the deep `primary` (#334537) to ensure high-contrast accessibility against the warm sand backgrounds.

---

## 4. Elevation & Depth: Tonal Layering
Traditional shadows are too "tech." We achieve depth through environmental light and material stacking.

*   **The Layering Principle:** Instead of a shadow, place a `surface-container-lowest` card (Pure White/Paper) on a `surface-container-low` background. The slight shift in "brightness" creates a natural lift.
*   **Ambient Shadows:** When an element must float (e.g., a bottom sheet), use a "Toned Shadow." Use the `on-surface` color at 5% opacity with a `64px` blur and `12px` Y-offset. It should look like a soft glow of occlusion, not a drop shadow.
*   **The "Ghost Border" Fallback:** If a border is required for accessibility, use `outline-variant` at 15% opacity. It should be felt, not seen.
*   **Organic Motion:** Any element that enters the screen should use a "Slight Overshoot" easing (Cubic Bezier: 0.34, 1.56, 0.64, 1) to mimic the bounce of a branch.

---

## 5. Components

### Buttons & Chips
*   **Primary Button:** Uses `primary` background with `on-primary` text. Shape is `Roundness: FULL`. The "Pebble" effect: A subtle inner-shadow (top-left) can be used to give it a soft, tactile volume.
*   **Chips:** Used for filtering and tags. These should use `surface-container-high` as a base. When selected, transition to `secondary_container`.

### Cards & Content Blocks
*   **Card Styling:** No borders. Use `surface-container` shifts.
*   **The Divider Rule:** Forbid 1px lines. Separate list items or sections using `32px` or `48px` of vertical white space from the spacing scale. If separation is desperate, use a wide, 2px "track" in `surface-variant` color with `FULL` roundness.

### Input Fields
*   **Styling:** Pill-shaped (`Roundness: FULL`). Background should be `surface-container-highest` to create an "inset" look.
*   **Focus State:** The border transitions to a 2px `primary` stroke, but with a soft ambient glow of the same color (10% opacity).

### Signature Component: The "Leaf" Navigation
*   A bottom navigation bar or floating menu that uses a soft, organic asymmetric shape (rounded on three corners, slightly elongated on one) to break the symmetry of the handheld device.

---

## 6. Do’s and Don'ts

### Do:
*   **Do** use extreme white space. If a layout feels "full," it is wrong.
*   **Do** overlap imagery with typography. A `display-md` headline should "bite" into the edge of a `Roundness: LG` image container.
*   **Do** use `primary_fixed_dim` for subtle backgrounds in wellness-focused sections.

### Don’t:
*   **Don't** use pure black (#000000). Always use `on-surface` (#1C1C19).
*   **Don't** use sharp corners. Even the smallest icon must have a `0.125rem` corner radius at minimum; ideally, everything is a "squircle" or pill.
*   **Don't** use standard "Material Design" ripples for touch feedback. Instead, use a soft "Scale Down" (0.98x) and "Color Fade" to mimic physical compression.
*   **Don't** use rigid grids for galleries. Use a staggered "Masonry" layout to keep the flow feeling organic and unpredictable.