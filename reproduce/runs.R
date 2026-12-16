# Each panel runs in a new session so we can compare pinned package versions.
panel <- match.arg(
  commandArgs(TRUE)[1],
  c("reference", "momentum", "before", "after", "original", "recovery")
)
solver <- if (panel %in% c("before", "after")) panel else "mize"
evaluator <- if (panel == "original") "original" else "funconstrain"
libs <- file.path("build", c(solver, evaluator))
.libPaths(c(libs, .libPaths()))
library(mize)
library(funconstrain)
stopifnot(identical(
  normalizePath(libs),
  unname(dirname(c(find.package("mize"), find.package("funconstrain"))))
))
source(system.file(
  "examples",
  "mize-harness.R",
  package = "funconstrain",
  mustWork = TRUE
))
source("reproduce/design.R")
problems <- setNames(lapply(ids, funconstrain_problem), ids)
workers <- as.integer(Sys.getenv("ATLAS_WORKERS", "1"))
stopifnot(workers >= 1)
map <- function(x, fun) {
  result <- parallel::mclapply(x, fun, mc.cores = workers, mc.set.seed = FALSE)
  if (any(vapply(result, inherits, logical(1), "try-error"))) {
    stop("A worker failed")
  }
  result
}
solve_one <- function(p, setting, objective = FALSE) {
  ct <- count_mize_callbacks(as_mize_fg(p))
  fit <- do.call(
    mize::mize,
    c(
      list(
        par = p$x0,
        fg = ct$fg,
        max_iter = 200,
        abs_tol = if (objective) 0 else NULL,
        rel_tol = NULL,
        step_tol = NULL,
        ginf_tol = 1e-6,
        store_progress = TRUE
      ),
      setting
    )
  )
  calls <- ct$counts()
  stopifnot(
    fit$nf == calls["fn"] + calls["fg"],
    fit$ng == calls["gr"] + calls["fg"],
    fit$nh == calls["hs"],
    fit$nhvp == calls["hvp"],
    fit$iter <= 200
  )
  fit
}
# Trial points inside the line search do not count. Include the start at 0.
record <- function(p, fit) {
  z <- fit$progress
  first <- vapply(
    c(.01, 1e-4, 1e-6),
    function(t) match(TRUE, z$ginfn <= t),
    integer(1)
  )
  at <- as.integer(rownames(z))[first]
  g <- max(abs(p$gr(fit$last_par)))
  stopifnot(
    (is.finite(g) && g <= 1e-6) == !is.na(at[3]),
    fit$best_criterion == "gr"
  )
  data.frame(
    t2 = at[1],
    t4 = at[2],
    t6 = at[3],
    it = fit$iter,
    nf = fit$nf,
    ng = fit$ng,
    nh = fit$nh,
    hvp = fit$nhvp,
    selected = fit$best_iter,
    f = p$fn(fit$last_par),
    g = g,
    returned = p$fn(fit$par),
    ret_g = max(abs(p$gr(fit$par))),
    stop = fit$terminate$what
  )
}
panel_runs <- function(settings) {
  blocks <- map(names(settings), function(k) {
    rows <- lapply(ids, function(id) {
      p <- problems[[id]]
      fit <- solve_one(p, settings[[k]])
      record(p, fit)
    })
    data.frame(k = k, id = ids, do.call(rbind, rows))
  })
  do.call(rbind, blocks)
}
if (panel == "reference") {
  source("reproduce/discoveries.R")
  result <- panel_runs(methods)
  check_memory(result)
} else if (panel == "momentum") {
  source("reproduce/discoveries.R")
  sinquad()
  result <- panel_runs(momentum)
} else {
  source(
    if (panel == "recovery") {
      "reproduce/recovery.R"
    } else {
      "reproduce/discoveries.R"
    }
  )
  result <- switch(
    panel,
    before = restart(),
    after = restart(),
    original = rank_one(),
    recovery = recovery()
  )
}
saveRDS(result, file.path("build", paste0(panel, ".rds")))
message("Finished ", panel)
