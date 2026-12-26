# AFIELD design direction

**Thesis:** Black space, one source of heat, and people cut out so they stand between the words. Everything else stays quiet.

**Colour:** Black `#000`, branding orange `#e85002`, white `#f9f9f9`, light gray `#a7a7a7`, gray `#646464`, dark gray `#333`. The brand gradient (black, `#c10801`, `#f16001`, `#d9c3ab`) appears only as light: the glow behind figures and the grade on the hero photo. Text on orange is black. `#646464` is too dark for text on black.

**Type:** Archivo, one variable font, with its width (62 to 125) and weight (100 to 900) axes. Headlines are tight (-.045em). Prices use tabular figures.

**Imagery:** Two kinds. Editorial people are black and white, halftone or lit by the gradient. Product photography is used whole, on the dark background it was shot against, filling its tile under a scrim — no cut-outs, which crop badly on wide garments. The HUKUM photographs are the exception: those are cut out so the colourway panel behind them can carry the colour.

## Techniques, and what each is for

| Technique | Where |
|---|---|
| Kinetic type, variable font, stagger | Hero lines enter in sequence and gain weight; manifesto weight follows scroll |
| The weight wave | Pointer-driven. The hero headline is split per letter and the ones under the cursor widen on Archivo's `wdth` axis and brighten, while the rest hold the fitted base and dim — a swell of mass that follows your hand. `fit()` has already pinned the big line to 62, the narrowest the font goes, so there is nothing to borrow and the wave can only widen; each line is therefore measured after it is painted and governed down until it fits, rather than having its cost predicted. The axis is not linear in pixels and a predicted budget was out by a factor of two. Inert until the entrance ends, because `rise` animates `font-weight` and `font-variation-settings` would silently outrank it |
| The loud layer | `extra.css` + `extra.js`, on top of everything. An arrival curtain (once a session), a labelled cursor, a fixed left rail carrying progress, section index and the time in London, two counter-running marquee bands, a numbered index, a count strip, a spec sheet, a pull quote and a sideways archive. It is deliberately a lot — density is the point. It is also strictly additive: delete both files and the site is exactly what it was |
| Nothing load-bearing | Every number, word and link the loud layer touches is correct before it runs and correct if it never runs. The count strip holds its real figures in the HTML and is zeroed only at the instant it animates; the scramble rewrites a heading for a moment and restores it exactly; the archive moves sideways inside its own section so the document never gains a horizontal scrollbar |
| Pointer parallax | The same `data-depth` values that drive the scroll parallax also answer the mouse, lerped toward it so the stack glides. Mouse only (`hover: hover and pointer: fine`): driven off a tap, the hero would jump sideways under the thumb |
| Mesh gradient, noise grain | Glow behind the hero and closing figures; grain prevents banding |
| Colour-reactive light | The drop banner's room takes the colourway it is showing, eased through `@property` custom properties |
| A film with no frame | The clip fades out over black and nothing else. Its own four edges are nearly black, so there is nothing for the feather to reveal; the drop's colour lives over behind the headline, cut off well before the figure. Anything lit behind the clip hands the rectangle straight back |
| One pool of light | Under his feet, a single blurred ellipse. No straight edge anywhere in it, which is why it can carry past where the clip stops |
| Spiralling garment | On every colourway change the tee **spirals in from one side** — one and a half tightening laps around the model, radius decaying 92 → 66 → 40 → 22 → 10 → 0, each front pass closer and larger than the last — resolves dead centre facing the viewer, and **stops**, held above the colour's own name with a halo in that colourway behind it. When the next colour is due it leaves by the **far side**, so the garment travels through the frame rather than arriving and leaving by the same door. The direction alternates, so two colours running never sweep the same way. Three states, not a loop; the ease decelerates hard, so the laps are quick and the arrival is slow. Depth is size, brightness, blur and a little `rotateY` banking, never true edge-on rotation: a flat cut-out turned side on has no width left |
| Brushed-metal sheen | The sign-off mark is filled with a chrome gradient that travels across it |

**Wordmark:** one word in two inks — `af` in branding orange, `ield` in white, closed by an
orange full stop. The full stop is the one the headlines already end on (`HUKUM.`, `Go a
little further.`), so the mark reads as part of the type system rather than a badge set
beside it. Nothing is boxed: a solid orange panel holding two black letters is a lockup
with a very specific association already attached to it, and kerning does not argue a
viewer out of that. On hover the stop springs up and the `af` goes white. It stands alone
in the header: no pill, no menu icon attached. The sign-off mark at the foot of the home
page is the same word at scale, `ield` filled in brushed metal, with one highlight
travelling across all three parts.

Orange on black clears the 3:1 that large bold text needs, but only at display weight and
size. The mark must not be set below 26px at 900, and the orange is never used for body
copy on black.

**Money:** the catalog prices in pence sterling and nothing else. `money()` is the only
place a price becomes a currency a person reads, and the country picker in the footer is
the only thing that changes it. Every price in the markup carries `data-price` so a change
of country repaints the page without a reload.
| Duotone / gradient map | Hero photo |
| Halftone | Manifesto portrait only |
| Bento, squircle | Collection (squircle where the browser supports it, rounded elsewhere) |
| Parallax | Figure and glow move at different depths |
| Masked reveal | Section headings |
| Rubber banding | Ring resists vertical tilt and springs back; horizontal spin has inertia |
| Overshoot | Arrow buttons and the size marker |
| Scrim | Foot of the hero |
| Glassmorphism | Navigation only |
| Optical alignment, negative tracking | Large headings pulled to the margin |

## Store pages

Same system, no new devices. The listing is a flat-colour squircle grid, one tile colour
per product, chosen so the garment reads against it: a black tee needs a light tile, a
bone tee needs a dark one. The drop banner repeats the home page's layering — big type
behind, cut-out figure, bigger type in front — at a smaller scale, so it reads as a
section rather than a second hero.

The print artwork is black, red and bone on paper, which already sits inside the brand
gradient. It is shown on a sand panel with `mix-blend-mode: multiply`, so the paper takes
the panel colour instead of punching a white rectangle into the page.

The size picker's viewfinder marker is reused from the quick view. Prices use tabular
figures everywhere, including the bag totals.

**Left out:** skeuomorphism (fights the flat graphic look) and chromatic aberration (adds a second colour story beside the orange).

**Motion:** All of it stops under reduced motion, and content is visible without JavaScript.
