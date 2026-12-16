# Read generated panels only. The released data.js is never an input here.
.libPaths(c("build/funconstrain", .libPaths()))
library(funconstrain)
source("reproduce/design.R")
source("reproduce/maps.R")
panel <- function(name) readRDS(file.path("build", paste0(name, ".rds")))
reference <- panel("reference")
grid <- panel("momentum")
before <- panel("before")
after <- panel("after")
geometry <- panel("recovery")

# The first nine fields are the three first visits, total attempts, four
# evaluation counts and the returned iteration. Keep the two scores separate.
pack <- function(d) {
  stopifnot(
    all(is.finite(d$f)),
    all(is.finite(d$returned)),
    all((d$g <= 1e-6) == !is.na(d$t6)),
    all(d$it <= 200),
    all(d$selected <= d$it)
  )
  d$stop <- match(d$stop, c("ginf_tol", "max_iter", "line_search_failed"))
  stopifnot(!anyNA(d$stop))
  columns <- c(
    "t2",
    "t4",
    "t6",
    "it",
    "nf",
    "ng",
    "nh",
    "hvp",
    "selected",
    "f",
    "g",
    "returned",
    "ret_g",
    "stop"
  )
  if ("dist_err" %in% names(d)) {
    columns <- c(columns, "dist_err", "best_dist_err")
  }
  unname(signif(as.matrix(d[columns]), 8))
}
stopifnot(
  identical(reference$k, rep(names(methods), each = 47)),
  identical(reference$id, rep(ids, 106)),
  sum(!is.na(reference$t6)) == 3319,
  identical(grid$k, rep(names(momentum), each = 47)),
  identical(grid$id, rep(ids, 210))
)

# Exclusive hits after rerunning the 23 matched CG pairs with the revised sum.
for (id in c("linfun_r1", "linfun_r1z")) {
  cg <- reference[reference$id == id & startsWith(reference$k, "CG "), ]
  hz <- cg[grepl("^CG [^ ]+ HZ", cg$k), ]
  mt <- cg[match(sub("^(CG [^ ]+) HZ", "\\1 MT", hz$k), cg$k), ]
  stopifnot(
    nrow(hz) == 23,
    !anyNA(mt$k),
    sum(is.na(mt$t6) & !is.na(hz$t6)) == 20
  )
  if (id == "linfun_r1") stopifnot(all(hz$it > 1))
}

# First possible change after rollback and effects over the whole panel.
z <- before$progress
u <- after$progress
stopifnot(
  identical(before$runs[48:141, ], after$runs[48:141, ]),
  identical(before$origin, after$origin),
  identical(z[1:3, ], u[1:3, ]),
  z$alpha_init[4] == .Machine$double.eps,
  round(u$alpha_init[4], 6) == .000631,
  z$ls_nf[4] + z$ls_ng[4] == 40,
  u$ls_nf[4] + u$ls_ng[4] == 2
)
old <- before$runs[1:47, ]
fixed <- after$runs[1:47, ]
stopifnot(
  sum(old$stop == "line_search_failed") == 27,
  sum(fixed$stop == "line_search_failed") == 5,
  old$it[2] == 18,
  fixed$it[2] == 145,
  old$nf[2] + old$ng[2] == 239,
  fixed$nf[2] + fixed$ng[2] == 866,
  identical(old$id, ids),
  identical(fixed$id, ids),
  sum(!is.na(old$t6)) == 3,
  sum(!is.na(fixed$t6)) == 18,
  !any(!is.na(old$t6) & is.na(fixed$t6))
)

# Keep matched runs distinct from retrospective coverage over all 210 settings.
weights <- c("0", "0.5", "1")
matched <- lapply(weights, function(w) {
  grid[grid$k == paste0("0.9/Hager-Zhang/fn1/", w), ]
})
hits <- do.call(cbind, lapply(matched, function(d) !is.na(d$t6)))
stopifnot(
  all(colSums(hits) == c(21, 24, 16)),
  sum(apply(hits, 1, any)) == 25,
  identical(
    ids[hits[, 2] & !hits[, 1] & !hits[, 3]],
    c("penalty_1", "brown_al", "sinquad")
  ),
  all(hits[ids == "box_3d", ] == c(TRUE, FALSE, FALSE))
)
w <- sub(".*/", "", grid$k)
coverage <- sapply(weights, function(v) {
  ids %in% grid$id[w == v & !is.na(grid$t6)]
})
ends <- coverage[, 1] | coverage[, 3]
all5 <- ids %in% grid$id[!is.na(grid$t6)]
stopifnot(
  sum(ends) == 32,
  identical(ids[all5 & !ends], "powell_bs"),
  all(all5 == apply(coverage, 1, any))
)

recover <- lapply(1:2, function(j) {
  rows <- lapply(geometry$rows, function(x) x[[j]]$row)
  pack(do.call(rbind, rows))
})
md <- recover[[1]]
ts <- recover[[2]]
runs <- pack(reference)
xy <- maps(runs, recover, family)
queries <- profiles(runs, recover, family)$queries
stopifnot(
  abs(sum((queries[1, ] - queries[2, ])^2) / 45 - .0442259029215551) < 1e-10,
  abs(
    weighted.mean(
      (md[, 15] <= .01) != (ts[, 15] <= .01),
      1 / as.numeric(table(family)[family])
    ) -
      .392587991718426
  ) <
    1e-12,
  sum(!is.na(md[, 3])) == 99,
  sum(!is.na(ts[, 3])) == 95,
  sum(md[, 15] <= .01) == 99,
  sum(ts[, 15] <= .01) == 64,
  sum(ts[, 15] > .01 & !is.na(ts[, 3])) == 32,
  sum(ts[, 15] <= .01 & is.na(ts[, 3])) == 1
)

# Align to the target by rigid motion allowing reflection, without scaling.
target <- center(geometry$target)
layout <- function(fit) {
  x <- center(fit$xy)
  s <- svd(crossprod(x, target))
  aligned <- x %*% tcrossprod(s$u, s$v)
  err <- (dist(aligned) - dist(target))^2
  stopifnot(abs(sqrt(sum(err) / sum(dist(target)^2)) - fit$row$dist_err) < 1e-9)
  aligned
}
dots <- lapply(geometry$rows, function(pair) {
  points <- rbind(target, layout(pair[[1]]), layout(pair[[2]]))
  bounds <- apply(points, 2, range)
  points <- sweep(points, 2, colMeans(bounds))
  # Send only tenths of a pixel. One common scale per comparison.
  screen <- sweep(
    points,
    2,
    c(1, -1) * 1360 / max(bounds[2, ] - bounds[1, ]),
    "*"
  )
  screen <- round(sweep(screen, 2, c(840, 900), "+"))
  unname(cbind(screen[1:36, ], screen[37:72, ], screen[73:108, ]))
})
newton <- geometry$rows[[match("Newton", names(methods))]][[2]]
err <- as.matrix(dist(newton$xy) - dist(target))^2
stopifnot(abs(2 * sum(err[13, ]) / sum(err) - .7375591) < 1e-7)
out <- list(
  methods = names(methods),
  families = family,
  problems = labels,
  m = xy$m,
  p = xy$p,
  runs = runs,
  restart = list(pack(old), pack(fixed)),
  momentum = lapply(matched, pack),
  coverage = unname(coverage),
  recovery = recover,
  points = dots
)
writeLines(
  paste0(
    "const atlasData=",
    jsonlite::toJSON(out, digits = NA, na = "null"),
    ";"
  ),
  "build/data.js"
)
message("Wrote build/data.js")
