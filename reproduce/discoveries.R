# These L-BFGS settings differ only in how many curvature pairs they store.
check_memory <- function(reference) {
  keys <- c("L-BFGS 5 HZ", "L-BFGS 20 HZ")
  settings <- methods[keys]
  stopifnot(identical(
    modifyList(settings[[1]], list(memory = 20)),
    settings[[2]]
  ))
  short <- reference[reference$k == keys[1], ]
  long <- reference[reference$k == keys[2], ]
  a <- !is.na(short$t6)
  b <- !is.na(long$t6)
  stopifnot(
    identical(short$id, ids),
    identical(long$id, ids),
    sum(a) == 37,
    sum(b) == 37,
    identical(ids[a & !b], "jenn_samp"),
    identical(ids[b & !a], "osborne_2"),
    long$stop[a & !b] == "line_search_failed",
    short$stop[b & !a] == "max_iter",
    all((short$ret_g <= 1e-6) == a),
    all((long$ret_g <= 1e-6) == b)
  )
  # Six accepted updates must precede the first possible eviction.
  for (id in ids[a != b]) {
    p <- problems[[id]]
    fg <- as_mize_fg(p)
    paths <- lapply(settings, function(setting) {
      x <- p$x0
      opt <- do.call(make_mize, c(list(par = x, fg = fg), setting))
      path <- list()
      for (i in 1:7) {
        step <- mize_step(opt, x, fg)
        opt <- step$opt
        x <- path[[i]] <- step$par
      }
      path
    })
    stopifnot(
      identical(paths[[1]][1:6], paths[[2]][1:6]),
      !identical(paths[[1]][[7]], paths[[2]][[7]])
    )
  }
}

# Run before and after the quadratic step initializer fix. Leave two controls
# in the experiment to detect changes unrelated to the rollback.
restart <- function() {
  settings <- list(
    focus = list(
      method = "Momentum",
      line_search = "More-Thuente",
      restart = "fn",
      restart_wait = 1,
      mom_linear_weight = FALSE,
      mom_schedule = .9
    )
  )
  settings$none <- modifyList(
    settings$focus,
    list(restart = "none", restart_wait = 10)
  )
  settings$hz <- modifyList(settings$focus, list(line_search = "Hager-Zhang"))
  runs <- panel_runs(settings)
  p <- problems$freud_roth
  fg <- as_mize_fg(p)
  opt <- do.call(make_mize, c(list(par = p$x0, fg = fg), settings$focus))
  first <- mize_step(opt, p$x0, fg)
  second <- mize_step(first$opt, first$par, fg)
  third <- mize_step(second$opt, second$par, fg)
  progress <- solve_one(p, settings$focus)$progress
  stopifnot(
    second$opt$last_step$state == "restarted",
    identical(second$par, first$par),
    third$opt$last_step$alpha_init == progress$alpha_init[4]
  )
  list(runs = runs, origin = second$par, progress = progress[1:4, ])
}

# For the historical evaluator we need the stored binary64 endpoints.
# Exact rescoring and the corrected rerun answer different questions.
rank_one <- function() {
  cg <- methods[startsWith(names(methods), "CG ")]
  keys <- names(cg)
  rows <- lapply(c("linfun_r1", "linfun_r1z"), function(id) {
    p <- problems[[id]]
    do.call(
      rbind,
      lapply(keys, function(k) {
        f <- solve_one(p, cg[[k]])
        data.frame(
          id = id,
          method = k,
          attempt = f$iter,
          g = max(abs(p$gr(f$last_par))),
          par = paste(sprintf("%a", f$last_par), collapse = " ")
        )
      })
    )
  })
  old <- do.call(rbind, rows)
  write.csv(old, "build/endpoints.csv", row.names = FALSE)
  old
}

# Objective ranking selects a different visit on this trajectory.
sinquad <- function() {
  p <- problems$sinquad
  setting <- momentum[["0.9/Hager-Zhang/fn1/0.5"]]
  g <- solve_one(p, setting)
  f <- solve_one(p, setting, objective = TRUE)
  stopifnot(
    identical(g$last_par, f$last_par),
    identical(g$par, g$last_par),
    f$iter == 123,
    f$best_iter == 122,
    g$best_iter == 123,
    max(abs(p$gr(f$par))) > 1e-6,
    max(abs(p$gr(f$last_par))) <= 1e-6,
    g$nf == 433,
    g$ng == 291,
    f$nf == g$nf,
    f$ng == g$ng
  )
  points <- rbind(f$par, f$last_par)
  stopifnot(all(points[, 2:99] == points[, 2]))
  out <- data.frame(
    iter = 122:123,
    a = sprintf("%a", points[, 1]),
    mid = sprintf("%a", points[, 2]),
    b = sprintf("%a", points[, 100]),
    f = sprintf("%a", apply(points, 1, p$fn))
  )
  write.csv(out, "build/sinquad.csv", row.names = FALSE)
}
