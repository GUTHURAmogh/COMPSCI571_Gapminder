from pathlib import Path
import json
import pandas as pd

SOURCE = Path("data/raw") if Path("data/raw").exists() else Path("../data")
OUTPUT = Path("data/gapminder.json")

REGIONS = ["Africa", "Asia", "Europe", "Americas"]

# Load the original Gapminder datasets.
gdp = pd.read_csv(SOURCE / "gdp.csv", low_memory=False)
life = pd.read_csv(SOURCE / "life.csv", low_memory=False)
pop = pd.read_csv(SOURCE / "pop.csv", low_memory=False)
meta = pd.read_csv(SOURCE / "countries.csv", low_memory=False)

# Convert quantitative attributes to numeric values.
for df, col in [
    (gdp, "gdp_pcap"),
    (life, "lex"),
    (pop, "pop")
]:
    df["time"] = pd.to_numeric(
        df["time"], errors="coerce"
    )
    df[col] = pd.to_numeric(
        df[col], errors="coerce"
    )

# Preserve the exact country eligibility criteria
# used in the Deliverable 2 prototype.
meta = meta[
    ["country", "name", "world_4region",
     "is--country", "un_state"]
].copy()

for col in ["is--country", "un_state"]:
    meta[col] = (
        meta[col].astype(str).str.lower().eq("true")
    )

meta = meta[
    meta["is--country"] & meta["un_state"]
].copy()

meta = meta[
    ["country", "name", "world_4region"]
].rename(columns={"world_4region": "region"})

region_map = {
    "africa": "Africa",
    "asia": "Asia",
    "europe": "Europe",
    "americas": "Americas"
}

meta["region"] = (
    meta["region"].str.lower().map(region_map)
)

meta = meta[
    meta["region"].isin(REGIONS)
].copy()

assert not meta.duplicated("country").any()

# Valid observations for each individual indicator.
def valid(df, column):
    result = df.merge(
        meta, on="country", how="inner"
    )

    result = result[
        result["time"].between(1800, 2025)
        & (result[column] > 0)
    ].copy()

    assert not result.duplicated(
        ["country", "time"]
    ).any(), f"Duplicate observations: {column}"

    return result

pg = valid(gdp, "gdp_pcap")
pl = valid(life, "lex")
pp = valid(pop, "pop")

# Regional aggregates use all available valid
# observations for each individual indicator.
totals = (
    pp.groupby(["region", "time"], as_index=False)
    .agg(
        pop=("pop", "sum"),
        country_count=("country", "nunique")
    )
)

avg_gdp = (
    pg.groupby(["region", "time"], as_index=False)
    .agg(
        gdp=("gdp_pcap", "mean"),
        gdp_country_count=("country", "nunique")
    )
)

avg_life = (
    pl.groupby(["region", "time"], as_index=False)
    .agg(
        life=("lex", "mean"),
        life_country_count=("country", "nunique")
    )
)

regional = (
    totals.merge(
        avg_gdp,
        on=["region", "time"],
        how="outer"
    )
    .merge(
        avg_life,
        on=["region", "time"],
        how="outer"
    )
    .rename(columns={"time": "year"})
    .sort_values(["region", "year"])
)

regional["year"] = regional["year"].astype(int)

# Complete country-year observations for the
# coordinated bubble scatterplot.
full = (
    gdp.merge(life, on=["country", "time"])
    .merge(pop, on=["country", "time"])
    .merge(meta, on="country")
)

full = full[
    full["time"].between(1800, 2025)
].copy()

full = full.dropna(
    subset=["gdp_pcap", "lex", "pop"]
)

full = full[
    (full["gdp_pcap"] > 0)
    & (full["lex"] > 0)
    & (full["pop"] > 0)
].copy()

full["time"] = full["time"].astype(int)

full = full.drop_duplicates(
    ["country", "time"]
)

full = full.rename(columns={
    "time": "year",
    "gdp_pcap": "gdp",
    "lex": "life"
})

full = full[
    ["country", "name", "region",
     "year", "gdp", "life", "pop"]
].sort_values(["year", "country"])

# Validate the data.
assert not full.empty

assert not full.duplicated(
    ["country", "year"]
).any()

assert full[
    full["year"] == 2025
]["country"].nunique() >= 120

assert not full[
    (full["name"] == "South Africa")
    & (full["year"] == 2005)
].empty

# Convert missing regional values to JSON null.
regional_records = (
    regional.astype(object)
    .where(pd.notna(regional), None)
    .to_dict(orient="records")
)

result = {
    "records": full.to_dict(orient="records"),
    "regional": regional_records,
    "metadata": {
        "source": "Gapminder Fast Track",
        "country_filter": "UN member states",
        "countries": int(full["country"].nunique()),
        "records": len(full),
        "min_year": int(full["year"].min()),
        "max_year": int(full["year"].max()),
        "regional_aggregation":
            "All valid observations per indicator"
    }
}

OUTPUT.parent.mkdir(
    parents=True, exist_ok=True
)

with OUTPUT.open("w") as f:
    json.dump(
        result,
        f,
        allow_nan=False,
        separators=(",", ":")
    )

print("\n" + "=" * 50)
print("DATA PREPARATION COMPLETE")
print("=" * 50)

print("Countries:", full["country"].nunique())
print("Records:", len(full))
print("Years:", full["year"].min(), "-", full["year"].max())
print("Regions:", sorted(full["region"].unique()))
print("Regional records:", len(regional))

print("\nVALID INDICATOR OBSERVATIONS")
print("GDP:", len(pg))
print("Life expectancy:", len(pl))
print("Population:", len(pp))

print("\nCOUNTRIES PER REGION")
print(
    full.groupby("region")["country"]
    .nunique().to_string()
)

print("\nSouth Africa in 2005:")
print(
    full[
        (full["name"] == "South Africa")
        & (full["year"] == 2005)
    ].to_string(index=False)
)

print("\nOutput:", OUTPUT)
print("File size:", round(OUTPUT.stat().st_size / 1e6, 2), "MB")

if (
    len(full) == 42268
    and full["country"].nunique() == 193
):
    print("\nPASS: Matches Deliverable 2 dataset.")
else:
    print("\nWARNING: Dataset counts still differ.")
