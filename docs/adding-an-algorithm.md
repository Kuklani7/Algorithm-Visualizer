# Adding an algorithm

The type checker leads through most of this: after step 1, `npm run typecheck` lists what is missing.

1. **Metadata.** Add an entry to `CATALOG` in `src/algorithms/catalog.ts`. The key becomes the address.
2. **Implementation.** Create a file in the directory of its category and export it from `index.ts`:

   ```ts
   export const countEven = defineAlgorithm({
     pseudocode: ["COUNT-EVEN(A)", "  for each x in A: if x is even, count ← count + 1"],
     legend: [
       ["current", "Being checked"],
       ["done", "Even"],
     ],
     fields: { values: arrayField([4, 7, 2]) },
     run({ values }, recorder) {
       const count = values.filter((x) => x % 2 === 0).length;
       recorder.step(() => ({
         op: "Count",
         lines: [2],
         text: `${count} values are even.`,
         result: String(count),
         views: [
           {
             kind: "array",
             title: "Array",
             slot: "stage",
             cells: values.map((value) => ({ value, tone: value % 2 === 0 ? "done" : "idle" })),
           },
         ],
       }));
       return count;
     },
   });
   ```

   Use the helpers in `src/algorithms/shared/` where they fit. For a data structure, use
   `defineStructure`.

3. **Loader.** Add one line to `src/algorithms/loaders.ts`.
4. **Article.** Add the text to the matching file in `src/content/`. Compare the worked example with
   what the visualization really does on the default input.
5. **Reference code.** Add `src/content/code/<id>` as `.java`, `.py`, `.cpp` and `.ts`, and test all four in
   `tests/reference/`. The Python test fails if a file is never used.
6. **Tests.** Compare the answer with an independent solution. `tests/registry.test.ts` and
   `tests/e2e/catalog.spec.ts` pick up the new entry by themselves.
7. **Progress.** Add a row to `PROGRESS.md` once everything passes, and run `node scripts/make-images.mjs` against the
   running site for its link preview.

## Rules

- Be deterministic. Process neighbors in alphabetical order, and take randomness from a seed.
- Explain each step in full sentences with the actual values.
- Refuse unsuitable input in `check()`, and offer a fix or another algorithm if there is one.
- Do not import React, the DOM or the store.

## A new kind of view

Add its type to `src/types/view.ts`, a renderer in `src/components/visualization/`, a case in
`view-renderer.tsx`, and a drawing for exports in `src/export/svg.ts`. The compiler reports a missing case.
