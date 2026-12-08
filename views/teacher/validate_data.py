from pathlib import Path
import json
import math
import pandas as pd

SOURCE = Path("data/raw")

with open("data/gapminder.json") as f:
    dataset = json.load(f)

records = pd.DataFrame(dataset["records"])
regional = pd.DataFrame(dataset["regional"])

assert len(records) == 42268, "Incorrect record count"
assert records["country"].nunique() == 193
assert records["year"].min() == 1800
assert records["year"].max() == 2025
assert len(regional) == 904

assert not records.duplicated(
    ["country", "year"]
).any()

assert not regional.duplicated(
    ["region", "year"]
).any()

assert set(records["region"]) == {
    "Africa", "Asia", "Europe", "Americas"
}

assert (records[["gdp", "life", "pop"]] > 0).all().all()

print("PASS: Dataset dimensions")
print("PASS: Country and year coverage")
print("PASS: Unique records")
print("PASS: Positive quantitative values")

meta = pd.read_csv(
    SOURCE / "countries.csv",
    low_memory=False
)

for col in ["is--country", "un_state"]:
    meta[col] = (
        meta[col].astype(str).str.lower().eq("true")
    )

meta = meta[
    meta["is--country"] & meta["un_state"]
][["country", "world_4region"]].copy()

meta["region"] = (
    meta["world_4region"].str.lower().map({
        "africa": "Africa",
        "asia": "Asia",
        "europe": "Europe",
        "americas": "Americas"
    })
)

meta = meta.dropna(subset=["region"])

assert set(records["country"]).issubset(
    set(meta["country"])
)

print("PASS: Country eligibility filters")

source_tables = {}

for filename, column, output_column, agg, count_column in [
    ("gdp.csv", "gdp_pcap", "gdp", "mean", "gdp_country_count"),
    ("life.csv", "lex", "life", "mean", "life_country_count"),
    ("pop.csv", "pop", "pop", "sum", "country_count")
]:
    raw = pd.read_csv(
        SOURCE / filename,
        low_memory=False
    )

    raw["time"] = pd.to_numeric(
        raw["time"], errors="coerce"
    )

    raw[column] = pd.to_numeric(
        raw[column], errors="coerce"
    )

    raw = raw.merge(
        meta[["country", "region"]],
        on="country",
        how="inner"
    )

    raw = raw[
        raw["time"].between(1800, 2025)
        & (raw[column] > 0)
    ].copy()

    raw["time"] = raw["time"].astype(int)

    assert not raw.duplicated(
        ["country", "time"]
    ).any()

    source_tables[output_column] = raw[
        ["country", "time", column]
    ].rename(columns={column: output_column})

    grouped = raw.groupby(["region", "time"])

    expected = grouped[column].agg(agg)
    expected_counts = grouped["country"].nunique()

    actual = regional.set_index(["region", "year"])

    actual_valid = actual[output_column].dropna()

    assert set(actual_valid.index) == set(expected.index)

    for key, value in expected.items():
        result = actual.loc[key, output_column]

        assert math.isclose(
            result, value,
            rel_tol=1e-9,
            abs_tol=1e-9
        ), f"{output_column} mismatch at {key}"

        assert actual.loc[key, count_column] == (
            expected_counts.loc[key]
        )

    print(f"PASS: Regional {output_column} calculations")

expected_full = (
    source_tables["gdp"]
    .merge(
        source_tables["life"],
        on=["country", "time"]
    )
    .merge(
        source_tables["pop"],
        on=["country", "time"]
    )
    .rename(columns={"time": "year"})
)

columns = ["country", "year", "gdp", "life", "pop"]

pd.testing.assert_frame_equal(
    expected_full[columns]
        .sort_values(["country", "year"])
        .reset_index(drop=True),
    records[columns]
        .sort_values(["country", "year"])
        .reset_index(drop=True),
    check_dtype=False,
    check_exact=False,
    rtol=1e-9,
    atol=1e-9
)

print("PASS: All complete country-year values match source CSVs")

south_africa = records[
    (records["name"] == "South Africa")
    & (records["year"] == 2005)
]

assert len(south_africa) == 1

assert math.isclose(
    south_africa.iloc[0]["gdp"],
    12853.29549,
    rel_tol=1e-9
)

assert math.isclose(
    south_africa.iloc[0]["life"], 54.4
)

assert south_africa.iloc[0]["pop"] == 49490033

print("PASS: South Africa 2005 demonstration values")

print("\nALL VALIDATION CHECKS PASSED")
