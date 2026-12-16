# From first visits to the two maps. Zero is a visit at the start and
# NA is a miss. Keep the nine checks in threshold-major order.
profiles <- function(runs, recovery, families) {
  n <- length(families)
  p <- nrow(runs) / n
  stopifnot(n == 106, p == 47)
  weights <- sqrt(1 / as.numeric(table(families)[families]))
  checks <- function(t) {
    do.call(
      cbind,
      lapply(1:3, function(j) {
        v <- t[, j]
        sapply(c(10, 50, 200), function(b) as.numeric(!is.na(v) & v <= b))
      })
    )
  }
  bits <- checks(runs)
  # Each column of bits has all problems for optimizer 1, then optimizer 2, etc.
  slices <- lapply(seq_len(ncol(bits)), function(j) matrix(bits[, j], nrow = p))
  methods <- do.call(cbind, lapply(slices, t))
  problems <- t(do.call(rbind, lapply(slices, function(x) t(x) * weights)))
  queries <- do.call(
    rbind,
    lapply(recovery, function(x) c(checks(x) * weights))
  )
  list(methods = methods, problems = problems, queries = queries)
}

center <- function(x) sweep(x, 2, colMeans(x))
fit_map <- function(train, queries = NULL) {
  n <- nrow(train)
  k <- 10L
  pc <- prcomp(train, rank. = 2, scale. = FALSE)
  p <- pc$x
  all <- rbind(train, queries)
  scores <- sweep(all, 2, pc$center) %*% pc$rotation
  d <- as.matrix(dist(all))[, seq_len(n)]
  # Exact neighbors including self. Resolve ties by the fixed frame order.
  idx <- t(vapply(
    seq_len(n),
    function(i) {
      order(d[i, ], seq_len(n) != i)[seq_len(k)]
    },
    integer(k)
  ))
  nn <- list(idx = idx, dist = matrix(d[cbind(c(row(idx)), c(idx))], n))
  model <- uwot::umap(
    train,
    nn_method = nn,
    n_neighbors = k,
    init = p,
    init_sdev = NULL,
    min_dist = .1,
    n_epochs = 500,
    ret_model = TRUE,
    n_threads = 1,
    n_sgd_threads = 1,
    seed = 42
  )
  u <- model$embedding
  # Estimate the similarity transform on reference points only.
  sv <- svd(crossprod(center(u), center(p)))
  transform <- tcrossprod(sv$u, sv$v) * sum(sv$d) / sum(center(u)^2)
  placed <- u
  if (!is.null(queries)) {
    for (i in seq_len(nrow(queries))) {
      j <- order(d[n + i, ])[seq_len(k)]
      q <- list(idx = matrix(j, 1), dist = matrix(d[n + i, j], 1))
      point <- uwot::umap_transform(
        queries[i, , drop = FALSE],
        model = model,
        nn_method = q,
        n_threads = 1,
        n_sgd_threads = 1,
        seed = 42
      )
      placed <- rbind(placed, point)
    }
  }
  aligned <- sweep(
    sweep(placed, 2, colMeans(u)) %*% transform,
    2,
    colMeans(p),
    "+"
  )
  unname(round(cbind(scores, aligned), 7))
}

maps <- function(runs, recovery, families) {
  x <- profiles(runs, recovery, families)
  stopifnot(ncol(x$methods) == 423, ncol(x$problems) == 954)
  list(m = fit_map(x$methods), p = fit_map(x$problems, x$queries))
}
