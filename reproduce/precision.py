"""Recheck historical endpoints and the two close SINQUAD objective values."""

import csv
from fractions import Fraction
from pathlib import Path

import mpmath as mp


def rows(name):
    with (Path("build") / name).open(newline="") as stream:
        return list(csv.DictReader(stream))


def rank_one_hit(point, zeros):
    # Exact binary64 coordinates. The active residuals are i * z - 1.
    x = [Fraction(float.fromhex(v)) for v in point.split()]
    assert len(x) == 45
    js = range(2, 45) if zeros else range(1, 46)
    m = 98 if zeros else 100
    z = sum(j * x[j - 1] for j in js)
    gradient = 2 * max(js) * abs(sum(i * (i * z - 1) for i in range(1, m + 1)))
    return gradient <= Fraction(1, 10**6)


endpoints = rows("endpoints.csv")
assert len(endpoints) == 92
for problem, reported, rescored in (("linfun_r1", 21, 0), ("linfun_r1z", 17, 17)):
    pairs = {}
    for row in endpoints:
        if row["id"] != problem:
            continue
        _, update, search, *preconditioner = row["method"].split()
        key = (update, tuple(preconditioner))
        pairs.setdefault(key, {})[search] = row
    assert len(pairs) == 23
    if problem == "linfun_r1":
        assert {p["HZ"]["attempt"] for p in pairs.values()} == {"1"}
        assert len({p["HZ"]["par"] for p in pairs.values()}) == 1
    for exact, count in ((False, reported), (True, rescored)):
        def hit(row):
            if exact:
                return rank_one_hit(row["par"], problem.endswith("z"))
            return float(row["g"]) <= 1e-6

        wins = sum(hit(p["HZ"]) and not hit(p["MT"]) for p in pairs.values())
        assert wins == count, (problem, exact, wins)
        print(problem, "rescored" if exact else "reported", wins)


def loss(row):
    # These particular iterates have 98 identical interior coordinates.
    a, mid, b = (mp.mpf(float.fromhex(row[k])) for k in ("a", "mid", "b"))
    return (a - 1) ** 4 + (b**2 - a**2) ** 2 + 98 * (mid**2 - a**2 + mp.sin(mid - b))


x, y = rows("sinquad.csv")
assert (x["iter"], y["iter"]) == ("122", "123")
rounded = float.fromhex(y["f"]) - float.fromhex(x["f"])
assert 4.99e-12 < rounded < 5.01e-12
for precision in (50, 100):
    with mp.workdps(precision):
        delta = loss(y) - loss(x)
        assert mp.nstr(delta, 3) == "-7.41e-13"
        print(f"SINQUAD at {precision} digits", mp.nstr(delta, 18))
