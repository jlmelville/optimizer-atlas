# Run from the repository root after install.R. Each panel has a fresh
# package namespace. No generated file is written outside build/.
Sys.setenv(
  OMP_NUM_THREADS = 1,
  OPENBLAS_NUM_THREADS = 1,
  VECLIB_MAXIMUM_THREADS = 1
)
for (dependency in c("uwot", "jsonlite")) {
  if (!requireNamespace(dependency, quietly = TRUE)) {
    stop("Please install ", dependency)
  }
}
if (!nzchar(Sys.which("python3"))) {
  stop("Python 3 with mpmath is needed for the precision checks.")
}
if (system2("python3", c("-c", shQuote("import mpmath"))) != 0) {
  stop("Please install mpmath.")
}
run <- function(script, ...) {
  args <- c("--vanilla", file.path("reproduce", script), ...)
  if (system2(file.path(R.home("bin"), "Rscript"), args) != 0L) {
    stop("Failed in ", script)
  }
}
for (panel in c(
  "original",
  "before",
  "after",
  "recovery",
  "reference",
  "momentum"
)) {
  message("Running ", panel)
  run("runs.R", panel)
}
if (system2("python3", c("-B", "reproduce/precision.py")) != 0L) {
  stop("Precision checks failed")
}
run("assemble.R")
if (file.exists("data.js")) {
  if (identical(readLines("data.js"), readLines("build/data.js"))) {
    message("The regenerated payload matches data.js.")
  } else {
    stop(
      "Numerical checks passed but the payload differs. Inspect build/data.js before replacing the reference."
    )
  }
}
