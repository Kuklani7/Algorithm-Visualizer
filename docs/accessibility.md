# Accessibility

The interface follows the practices of WCAG 2.2, level AA. This is not a claim of conformance: nobody
outside the project has audited it, and it has not been tested with a screen reader.

## What is there

- **Keyboard:** everything works without a mouse, including editing graphs. Dialogs keep the focus and give
  it back. Shortcuts can be turned off in the settings, and do nothing while you type.
- **Skip link and landmarks** on every page, and one main heading.
- **Text for drawings:** every step has an explanation as a sentence. Vertices, edges and cells have names
  with their state. Charts have a table.
- **Status without color:** rings, badges, dashes and thickness repeat what the color says. There is a
  second palette for color vision deficiencies, and high contrast in presentation mode.
- **Movement** follows the system setting and can be turned off.
- **Text size** has three levels, and pages work from 320 pixels width.

## Checks

`tests/e2e/accessibility.spec.ts` runs axe on 25 pages, six visualizations, the dialogs and presentation
mode, in both themes where that matters, with the rules for WCAG 2.0 to 2.2 A and AA and the best
practices. It finds no problems. One rule is turned off, `label-content-name-mismatch`: the names of drawn
vertices are sentences and do not repeat labels such as `d=0` word by word.

`journeys.spec.ts` contains a journey with the keyboard alone. Lighthouse gives 100 for accessibility on
the pages in [performance.md](performance.md).

Automatic checks find only a part of all problems.

## Known limits

- Following a fast playback with a screen reader is not practical. Step through it, or read the execution
  history.
- Drawing in presentation mode needs a pointer. The annotations are decoration on top of the explanation.
- The image of a large graph can be hard to take in at 200% zoom. Use the representations in the input panel.
