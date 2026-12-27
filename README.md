# The Optimizer Atlas

[Explore the current Atlas](https://jlmelville.github.io/optimizer-atlas/) ·
[Get the data and rebuild the maps](https://github.com/jlmelville/jlmelville.github.io/tree/main/study/optimizer-atlas)

The Optimizer Atlas now lives in the website repository. The current maps
compare optimizer performance over runs of up to 5,000 iterations.

## Archived edition

This repository preserves the earlier maps and dashboard. The instructions
below describe that edition, which used a limit of 200 iterations.

Which optimizers behave alike? Which problems tell them apart? Explore the
same 106 optimizer configurations and 47 problems from both directions.

Clone this repository and open [index.html](index.html) directly in a browser.
The Atlas works offline. You only need R and Python to regenerate the data.

**Maps** shows the same runs from two sides. One map puts optimizer settings
with similar results near each other. The other does the same for problems.
Both maps use principal component analysis (PCA). Each percentage gives the
share of profile variance explained by the first two components. Neither
axis ranks performance.

Both maps use the same color scale. Darker dots mean a larger share of runs
reached a gradient infinity norm of 10⁻⁶ or less by attempt 200. The first
map counts problems per optimizer and uses shapes to show optimizer families.
The second counts optimizers per problem. Each run counts equally for color.

Hover or tap a dot to see its name and exact count. Click or tap again
to cycle through overlapping dots. With a keyboard, tab to a map, use the
arrow keys to browse the dots and press Escape to close the tooltip.

Open [the full dashboard](index.html#optimizers) locally by appending
`#optimizers` to the address. Switch projections, search by name, compare two
settings or two problems, and inspect recorded runs. Choose **Maps** to return
to the overview.

GitHub Pages is off. From disk, **Copy link** in the dashboard produces a
proposed site path. To try a case locally, append the fragment to your copy of
`index.html`. For example, `#optimizers/l-bfgs-5-hz/l-bfgs-20-hz/osborne_2`
compares two memory settings on Osborne 2.

## Three discoveries in the dashboard

- `#restart/freud_roth` shows how rolling back to the same point fooled a
  quadratic step estimate. Compare work on the next search and the whole run.
- `#momentum/sinquad` shows where a fixed blend reached a target that both
  endpoints missed. Check which attempt the solver returned.
- `#recovery/newton` shows point 13 moving across a planted layout even though
  the gradient test passed. Change optimizer to inspect the other 105 pairs.

Try `#optimizers/newton/l-bfgs-5/wood?map=umap`. The closest configuration on
screen can differ from the closest one in the full profile. Change the
projection, search by name or select A and B to inspect a particular pair.

## Refit both maps

Use R with [uwot](https://cran.r-project.org/package=uwot) and
[jsonlite](https://cran.r-project.org/package=jsonlite). Run commands from the
repository root. The original build used R 4.6.2, uwot 0.2.5 and jsonlite 2.0.0
on Apple silicon with OpenBLAS.

```sh
Rscript --vanilla -e 'install.packages(c("uwot", "jsonlite"), repos="https://cloud.r-project.org")'
Rscript --vanilla reproduce/refit.R
```

[refit.R](reproduce/refit.R) uses the recorded first visits in [data.js](data.js).
It fits PCA and UMAP without using the stored map coordinates, then reports the
largest absolute difference from each original map. The resulting
`build/optimizers.csv` and `build/problems.csv` contain both projections. The
last two problem rows are held-out examples projected onto the 47 originals.

## Regenerate the whole dashboard dataset

Use the R packages above plus Python 3 with mpmath (tested with 1.3.0). On
macOS or Linux, the following commands create a local Python environment,
install the five pinned R package revisions into separate directories under
`build/`, and run all panels. Only the installation steps require a network.

```sh
python3 -m venv build/venv
. build/venv/bin/activate
python3 -m pip install mpmath==1.3.0
Rscript --vanilla reproduce/install.R
Rscript --vanilla reproduce/build.R
cmp build/data.js data.js
```

The default is one worker. On macOS or Linux you can prefix the build command
with `ATLAS_WORKERS=3` to distribute independent solves. The projections use
one thread. The full run includes 4,982 reference solves and a separate
9,870-run momentum grid, plus controls and the planted examples.

[build.R](reproduce/build.R) writes `build/data.js` from scratch. It reads the
released file only at the end if present, to compare the result. It never
overwrites that file. The numerical checks describe this edition. R versions,
math libraries and floating-point behavior can affect line searches and
projection coordinates. Investigate differences before replacing the reference.
To repeat only the final assembly after a complete run, use
`Rscript --vanilla reproduce/assemble.R`.

## How the comparison works

Each run supplies nine checks. For each gradient infinity norm threshold
(10⁻², 10⁻⁴, 10⁻⁶), did the run reach it within 10, 50 or 200 outer attempts?
A recorded start is attempt zero. Early stops stay in the comparison.
Function and gradient evaluations are separate costs. The solver can return
an earlier point. A small gradient does not guarantee a good solution.

- [Design](reproduce/design.R) fixes the configurations, supplied starts,
  families and momentum settings. [Runs](reproduce/runs.R) checks callback
  counts and saves first visits, final scores and returned scores.
- [Maps](reproduce/maps.R) constructs 423 checks per optimizer and 954 per
  problem. On the problem map each of five optimizer families contributes
  equally to squared distance. PCA centers the columns. UMAP starts from PCA
  with ten exact neighbors including self, seed 42, 500 epochs and minimum
  distance 0.1. A similarity transform aligns the reference points.
- [Discovery replays](reproduce/discoveries.R) and [precision checks](reproduce/precision.py)
  check where the two memory settings first diverge and distinguish
  historical results, exact rescoring and fresh runs.
  [Recovery](reproduce/recovery.R) creates the target, common start and
  derivatives for metric MDS and planted t-SNE. [Assembly](reproduce/assemble.R)
  checks the comparisons and draws the aligned layouts at a shared scale.

[install.R](reproduce/install.R) pins the exact sources. The primary solver is
[mize 7dc5b2a](https://github.com/jlmelville/mize/commit/7dc5b2addd02b2f51bff051750f8121d1ec7ad69).
The restart replay compares [before](https://github.com/jlmelville/mize/commit/c1e2ef35b3d9b238380feed20c88e3b2e7d1c9e8)
and [after](https://github.com/jlmelville/mize/commit/77d188925dc56ded48baede39dc3dd598acab6d7).
The full rebuild uses [funconstrain 080a85a](https://github.com/jlmelville/funconstrain/commit/080a85aba99d419def8f641d59f2cfb198ac5e01).
It changes only the two rank-one implementations relative to
[e0bbdaf](https://github.com/jlmelville/funconstrain/commit/e0bbdaf73c8467fc4020c3ad35aa96bd117c4822),
which is retained for the historical endpoint audit.

## License

The Atlas code and generated display data are available under the
[Zero-Clause BSD license](LICENSE) (`0BSD`). External packages retain their
own licenses.
