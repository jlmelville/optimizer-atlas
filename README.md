# The Optimizer Atlas

Which optimizers behave alike? Which problems tell them apart? Explore the
same 106 optimizer configurations and 47 problems from both directions.

Clone this repository and open [index.html](index.html) directly in a browser.
The Atlas works offline. You only need R and Python to regenerate the data.

**Story** opens with two versions of L-BFGS that hit the same number of
targets. Follow them from the optimizer map to the problem map, switch
between the two exceptions and inspect the runs. Finish with a point that
landed on the wrong branch of a known drawing.

**Explore** carries the selected pair into the full dashboard with filters,
paired comparisons, projection controls and the recorded runs. Choose
**Compare the runs** in Story to open the table for that pair and problem.
Browser Back takes you to the same example.

GitHub Pages is off. From disk, **Copy link** produces a proposed site path.
To try a case locally, append the fragment to your own copy of `index.html`.
Use `#story/osborne_2` for the longer memory's win or `#optimizers` to open
the dashboard directly.

## Three discoveries in Explore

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
