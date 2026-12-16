# The Optimizer Atlas

An internal dashboard for exploring how 106 optimizer configurations behave
on 47 problems. Open `index.html` directly in a browser. The maps and run
comparisons work offline without a build or a solver.

## Exploring the maps

Start with **Optimizers** to see which configurations reach similar gradient
targets under the same budgets. Switch to **Problems** to ask which problems
distinguish those configurations. Compare the nearest point on screen with
the nearest match across all the checks. They can differ.

Use the three discoveries to trace a restart bug, compare unified momentum
with both endpoints, and see how a small gradient can coexist with a misplaced
point. The run tables separate first hits, evaluation counts and returned points.

## Maintaining this edition

Keep `index.html`, `atlas.css`, `atlas.js` and `data.js` together. The last file
contains the generated display data for Edition 1, including the corrected
rank-one reruns. The source ledgers, compiler and browser checks live with
the private research records. Regenerate the data there when the evidence
changes. Avoid hand-editing it.

After an interface change, open both maps, switch between PCA and UMAP,
try keyboard selection and check the three discoveries. Reload a comparison
to verify its fragment. When opened from disk, Copy link produces a proposed
site path. There is no public Atlas page.

## A future web edition

Keep the full controls here for investigation. A separate illustrated essay
can introduce the two maps and follow one or two discoveries they inspired.
Revisit that design after the other pages reflect the refreshed homepage.
