# Fast path. Reconstruct both feature matrices from recorded visits.
# Leave all stored coordinates out of the fitting step.
source("reproduce/maps.R")
text <- readLines("data.js")
d <- jsonlite::fromJSON(sub(";$", "", sub("^const atlasData=", "", text)))
recovery <- list(d$recovery[1, , ], d$recovery[2, , ])
xy <- maps(d$runs, recovery, d$families)
dir.create("build", showWarnings = FALSE)
for (key in c("m", "p")) {
  title <- if (key == "m") "optimizers" else "problems"
  names <- if (key == "m") d$methods else c(d$problems$name, "mds", "tsne")
  points <- data.frame(name = names, xy[[key]])
  colnames(points) <- c("name", "PCA_x", "PCA_y", "UMAP_x", "UMAP_y")
  write.csv(
    points,
    file.path("build", paste0(title, ".csv")),
    row.names = FALSE
  )
  difference <- max(abs(xy[[key]] - d[[key]]))
  message(
    title,
    " — ",
    nrow(points),
    " rows, largest absolute coordinate difference ",
    difference
  )
}
