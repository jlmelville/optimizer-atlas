# One known two-dimensional geometry, two losses and a common start.
# Parameter vectors contain all x coordinates followed by all y coordinates.
rng_matrix <- function(n, d, seed) {
  set.seed(
    seed,
    kind = "Mersenne-Twister",
    normal.kind = "Inversion",
    sample.kind = "Rejection"
  )
  matrix(rnorm(n * d), n, d)
}
centered <- function(x) sweep(x, 2, colMeans(x))
initial_y <- function(n, seed, rms = .01) {
  y <- centered(rng_matrix(n, 2, seed))
  y * (rms / sqrt(mean(y^2)))
}
student_joint <- function(y) {
  w <- 1 / (1 + as.matrix(dist(y))^2)
  diag(w) <- 0
  w / sum(w)
}

n <- 36L
t <- seq(-2 * pi, 2 * pi, length.out = n)
plant <- centered(
  cbind(1.9 * cos(t) + .36 * t, 1.4 * sin(t)) + .12 * rng_matrix(n, 2, 43)
)
prob <- student_joint(plant)
initial <- initial_y(n, 606L, 1)
target <- centered(plant)
Tdist <- as.matrix(dist(target))
gram <- tcrossprod(target)
lap <- function(w) diag(rowSums(w)) - w

# Exact t-SNE using all ordered off-diagonal pairs.
student <- function(p, init) {
  c0 <- sum(p[p > 0] * log(p[p > 0]))
  uniform <- c0 + log(n * (n - 1))
  ij <- n + seq_len(n)
  lap <- function(w) diag(rowSums(w)) - w
  eval_at <- function(par, what, vec = NULL) {
    dx <- outer(par[seq_len(n)], par[seq_len(n)], "-")
    dy <- outer(par[ij], par[ij], "-")
    d2 <- dx * dx + dy * dy
    w <- 1 / (1 + d2)
    diag(w) <- 0
    z <- sum(w)
    if (what == "fn" || what == "fg") {
      f <- c0 + sum(p * log1p(d2)) + log(z)
      if (what == "fn") return(f)
    }
    q <- w / z
    s <- (p - q) * w
    if (what == "gr" || what == "fg") {
      g <- 4 * c(rowSums(s * dx), rowSums(s * dy))
      if (what == "gr") {
        return(g)
      }
      return(list(fn = f, gr = g))
    }
    # Hessian has a rank-one term from differentiating the shared normalizer.
    u <- c(rowSums(q * w * dx), rowSums(q * w * dy))
    b <- (2 * q - p) * w * w
    if (what == "hvp") {
      vx <- outer(vec[seq_len(n)], vec[seq_len(n)], "-")
      vy <- outer(vec[ij], vec[ij], "-")
      ab <- 2 * b * (dx * vx + dy * vy)
      return(
        4 *
          c(rowSums(s * vx + ab * dx), rowSums(s * vy + ab * dy)) -
          16 * u * sum(u * vec)
      )
    }
    xx <- lap(s + 2 * b * dx^2)
    xy <- lap(2 * b * dx * dy)
    yy <- lap(s + 2 * b * dy^2)
    4 * rbind(cbind(xx, xy), cbind(xy, yy)) - 16 * tcrossprod(u)
  }
  list(
    fn = function(par) eval_at(par, "fn"),
    gr = function(par) eval_at(par, "gr"),
    fg = function(par) eval_at(par, "fg"),
    he = function(par) eval_at(par, "he"),
    hvp = function(par, v) eval_at(par, "hvp", v),
    x0 = as.vector(init),
    uniform = uniform
  )
}

# Metric MDS (s-stress). Normalize so collapse has the same loss as
# the uniform prediction in t-SNE. All 36 points are free to move.
squared <- function(b) outer(diag(b), diag(b), "+") - 2 * b
mds <- function(init, scale0) {
  scale <- scale0 / sum(Tdist^4)
  eval_at <- function(x, what, v = NULL) {
    y <- centered(matrix(x, n, 2))
    e <- tcrossprod(y) - gram
    r <- squared(e)
    if (what == "fn" || what == "fg") {
      f <- scale * sum(r * r)
      if (what == "fn") return(f)
    }
    l <- lap(r)
    k <- 8 * scale
    if (what == "gr" || what == "fg") {
      g <- k * c(l %*% y)
      if (what == "gr") {
        return(g)
      }
      return(list(fn = f, gr = g))
    }
    if (what == "hvp") {
      u <- centered(matrix(v, n, 2))
      du <- tcrossprod(u, y)
      de <- du + t(du)
      dl <- lap(squared(de))
      return(k * c(l %*% u + dl %*% y))
    }
    block <- function(i, j) {
      a <- y[, i]
      b <- y[, j]
      h <- 2 * lap(outer(a, a, "-") * outer(b, b, "-"))
      if (i == j) h + l else h
    }
    xy <- block(1, 2)
    k * rbind(cbind(block(1, 1), xy), cbind(t(xy), block(2, 2)))
  }
  list(
    fn = function(x) eval_at(x, "fn"),
    gr = function(x) eval_at(x, "gr"),
    fg = function(x) eval_at(x, "fg"),
    he = function(x) eval_at(x, "he"),
    hvp = function(x, v) eval_at(x, "hvp", v),
    x0 = c(init),
    scale = scale
  )
}

# Score independently using unsquared distances. For KL, count each
# unordered pair once and double the result.
measure <- function(x, loss, scale) {
  d <- as.matrix(dist(matrix(x, ncol = 2)))
  if (loss == "mds") {
    value <- scale * sum((d^2 - Tdist^2)^2)
  } else {
    q <- student_joint(matrix(x, ncol = 2))
    ij <- lower.tri(q)
    value <- 2 * sum(prob[ij] * log(prob[ij] / q[ij]))
  }
  c(value, sqrt(sum((d - Tdist)^2) / sum(Tdist^2)))
}

recovery <- function() {
  ts <- student(prob, initial)
  problems <- list(mds = mds(initial, ts$uniform), student = ts)
  stopifnot(identical(problems$mds$x0, ts$x0))
  rows <- map(names(methods), function(k) {
    lapply(names(problems), function(loss) {
      p <- problems[[loss]]
      fit <- solve_one(p, methods[[k]])
      row <- record(p, fit)
      last <- measure(fit$last_par, loss, p$scale)
      returned <- measure(fit$par, loss, p$scale)
      stopifnot(
        abs(last[1] - row$f) < 1e-10,
        abs(returned[1] - row$returned) < 1e-10
      )
      row$f <- last[1]
      row$returned <- returned[1]
      row$dist_err <- last[2]
      row$best_dist_err <- returned[2]
      list(row = row, xy = matrix(fit$last_par, ncol = 2))
    })
  })
  list(target = target, rows = rows)
}
