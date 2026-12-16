# Order is part of the fitted frame. New catalog entries must not move it.
catalog <- rbind(funconstrain_catalog(), funconstrain_catalog("cutest"))
labels <- catalog[seq_len(47), c("name", "title", "n_default")]
ids <- labels$name
stopifnot(length(ids) == 47, !anyDuplicated(ids), ids[47] == "qing")

methods <- list(
  "L-BFGS 5" = list(method = "L-BFGS"),
  BFGS = list(method = "BFGS"),
  SR1 = list(method = "SR1"),
  Newton = list(method = "NEWTON"),
  TN = list(method = "TN"),
  "TN + L-BFGS" = list(method = "TN", preconditioner = "L-BFGS"),
  SD = list(method = "SD"),
  AdGD = list(method = "SD", line_search = "adgd", step0 = 1e-6)
)
memory <- c(1, 5, 11, 20)
for (m in memory) {
  if (m != 5) {
    methods[[paste("L-BFGS", m)]] <- list(method = "L-BFGS", memory = m)
  }
  methods[[paste("L-BFGS", m, "HZ")]] <- list(
    method = "L-BFGS",
    memory = m,
    step0 = "hz",
    step_next_init = "hz"
  )
}
for (rule in c("BB1", "BB2", "BB-alt")) {
  for (w in c(1, 10)) {
    key <- paste0(rule, if (w == 10) " GLL" else "")
    methods[[key]] <- list(
      method = "SD",
      line_search = "backtracking",
      step0 = "hz",
      step_next_init = rule,
      step_down = .5,
      nonmonotone_window = w
    )
  }
}

updates <- c(
  "FR",
  "CD",
  "DY",
  "HS",
  "HS+",
  "PR",
  "PR+",
  "LS",
  "HZ",
  "HZ+",
  "HZ2013",
  "PRFR"
)
searches <- c(MT = "More-Thuente", HZ = "Hager-Zhang")
for (update in updates) {
  for (tag in names(searches)) {
    for (pc in c(FALSE, TRUE)) {
      if (update == "HZ2013" && pc) {
        next
      }
      key <- paste0("CG ", update, " ", tag, if (pc) " + L-BFGS" else "")
      methods[[key]] <- list(
        method = "CG",
        cg_update = update,
        line_search = searches[[tag]],
        preconditioner = if (pc) "L-BFGS" else NULL
      )
    }
  }
}
add <- function(name, method, search, ...) {
  methods[[paste(name, search, sep = " / ")]] <<- list(
    method = method,
    line_search = search,
    ...
  )
}
for (search in c("Hager-Zhang", "Rasmussen", "Schmidt")) {
  add("SD", "SD", search)
  for (m in memory) {
    add(paste("L-BFGS", m), "L-BFGS", search, memory = m)
  }
  for (name in c("BFGS", "SR1", "Newton", "TN")) {
    add(name, name, search)
  }
  add("TN + L-BFGS", "TN", search, preconditioner = "L-BFGS")
}
for (search in c("More-Thuente", "Hager-Zhang", "Schmidt")) {
  for (name in c("BFGS", "SR1")) {
    add(paste(name, "unscaled"), name, search, scale_hess = FALSE)
  }
}
add("SD", "SD", "Backtracking")
add("TN previous", "TN", "More-Thuente", tn_init = "previous")
add(
  "TN previous strong",
  "TN",
  "More-Thuente",
  tn_init = "previous",
  tn_exit = "strong"
)
family <- unname(vapply(
  methods,
  function(x) {
    switch(
      toupper(x$method),
      SD = "Gradient descent",
      BFGS = ,
      SR1 = "BFGS / SR1",
      NEWTON = ,
      TN = "Newton / TN",
      CG = "CG",
      "L-BFGS" = "L-BFGS"
    )
  },
  character(1)
))
stopifnot(length(methods) == 106, length(unique(family)) == 5)

# Momentum settings are probes. None of them trains either projection.
momentum <- list()
for (search in c("Hager-Zhang", "More-Thuente")) {
  for (mu in c("0.9", "0.5", "q0")) {
    for (policy in c(
      "none",
      "fn1",
      "gr1",
      "speed1",
      "fn10",
      "gr10",
      "speed10"
    )) {
      for (lambda in c(0, .25, .5, .75, 1)) {
        key <- paste(mu, search, policy, lambda, sep = "/")
        momentum[[key]] <- list(
          method = "Momentum",
          mom_type = "unified",
          mom_lambda = lambda,
          mom_schedule = if (mu == "q0") "nsconvex" else as.numeric(mu),
          line_search = search,
          restart = sub("[0-9]+$", "", policy),
          restart_wait = if (endsWith(policy, "1")) 1 else 10
        )
      }
    }
  }
}
stopifnot(length(momentum) == 210)
