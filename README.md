# GadgetBoX — Homepage

HTML/CSS/JS build of the GadgetBox homepage from the Figma file "Claude design" (Page 3 › Home, 1440px).

## Run it
Open `index.html` in a browser. No build step and no dependencies.

## Structure
```
index.html          Page markup (semantic sections, in Figma order)
css/fonts.css       Self-hosted Jost, Open Sans, Roboto, Inter (latin)
css/style.css       Design tokens (CSS variables) → components → responsive rules
js/main.js          All interactions (vanilla JS, no libraries)
assets/images/      Product and banner images exported from Figma
assets/icons/       SVG icons exported from Figma (+ cart and filled-heart state icons)
assets/fonts/       woff2 font files
```

## Interactions
- Hero slider: autoplay every 5s, clickable dots, swipe on touch, arrow keys; pauses on hover
- Hot Deals: arrows scroll one card and wrap at the ends
- Category: arrows rotate the cards
- Deal countdowns tick live; the end time is saved in localStorage so it survives reloads
- Add to cart / Buy Now update the cart count in the nav (saved in localStorage)
- Heart toggles the wishlist (saved in localStorage)
- Search box and the category strip filter Featured Products; category cards filter too; "All Product" clears the filter
- "Get the coupon code" copies a demo code (BEAT20)

## Breakpoints
- > 1100px: desktop layout as designed
- ≤ 1100px: nav collapses into a menu; 3-column products; Latest Deal sits above Category
- ≤ 900px: hero stacks; 2-column products; footer stacks
- ≤ 640px: deal cards stack image over text; carousels show one card
- ≤ 520px: 1-column products

## Design tokens
Colors and type styles use the Figma style names as CSS variables in `:root` (e.g. `--primary` #A4303F, `--font-primary` #1F1F1F, `--surface-1` #F5F5F5).
