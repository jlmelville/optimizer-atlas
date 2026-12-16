# Run from the repository root. Keep different versions out of the user library.
versions <- c(
  mize = "7dc5b2addd02b2f51bff051750f8121d1ec7ad69",
  funconstrain = "080a85aba99d419def8f641d59f2cfb198ac5e01",
  before = "c1e2ef35b3d9b238380feed20c88e3b2e7d1c9e8",
  after = "77d188925dc56ded48baede39dc3dd598acab6d7",
  original = "e0bbdaf73c8467fc4020c3ad35aa96bd117c4822"
)

for (id in names(versions)) {
  pkg <- if (id %in% c("funconstrain", "original")) "funconstrain" else "mize"
  ref <- versions[[id]]
  lib <- file.path("build", id)
  dir.create(lib, showWarnings = FALSE, recursive = TRUE)
  archive <- file.path("build", paste0(pkg, "-", ref, ".tar.gz"))
  url <- sprintf(
    "https://codeload.github.com/jlmelville/%s/tar.gz/%s",
    pkg,
    ref
  )
  download.file(url, archive, mode = "wb", quiet = TRUE)
  status <- system2(
    file.path(R.home("bin"), "R"),
    c(
      "CMD",
      "INSTALL",
      "--no-docs",
      "--no-html",
      "--no-multiarch",
      "-l",
      lib,
      archive
    )
  )
  if (status != 0L) stop("Could not install ", pkg, " at ", ref)
}
