# Geography Teacher Dashboard

COMPSCI 571: Data Visualization & Exploration
Fall 2026 | Team 21

Component contributor: Kinjal Pandey

## Overview

The geography teacher dashboard supports classroom
exploration of global wealth, health and population
from 1800 to 2025.

Teachers and students can explore changes over time,
compare countries with their regional averages, and
investigate historical regional population trends.

## Dataset

Source: Gapminder Fast Track
https://www.gapminder.org/data/

Original data repository:
https://github.com/open-numbers/ddf--gapminder--fasttrack

The processed dataset contains:

- 193 countries
- 42,268 complete country-year records
- Years 1800 through 2025
- Four geographical regions
- 904 regional-year records

Country eligibility follows the is--country and
un_state indicators in the Gapminder metadata.

## Analytical Tasks

1. Explore changes in the relationship between
   wealth, health and population over time.

2. Compare an individual country's GDP per capita
   and life expectancy against its regional averages.

3. Compare population growth across world regions.

## Visualization Design

### View A: Wealth, Health and Population

A bubble scatterplot represents individual countries.

- Horizontal position: GDP per capita on a log scale.
- Vertical position: life expectancy.
- Bubble area: population.
- Color: geographical region.

### View B: Country versus Region

Two line charts compare the selected country against
its regional average for GDP per capita and life
expectancy.

The selected country uses a solid orange line.
Regional averages use dashed gray lines.

GDP per capita uses a logarithmic vertical scale.
Life expectancy uses a linear scale.

### View C: Regional Population Trends

Four lines show historical population totals for
Africa, Asia, Europe and the Americas.

Clicking a regional line or its legend highlights
the corresponding countries in View A.

## Interactions

1. Country search.
2. Historical year slider.
3. Play/pause animation.
4. Multi-region filtering.
5. Linked country selection.
6. Details on demand through hover tooltips.
7. Linked regional highlighting.
8. Dashboard reset.

Year markers coordinate the selected year across
the applicable views.

## Data Processing

Individual country records are joined using country
identifiers and years.

The scatterplot and country-level comparison series
use complete country-year observations.

Regional GDP and life expectancy averages are
calculated separately from all valid observations
available for the respective indicator.

These averages are unweighted country means.

Regional population totals sum all available valid
population observations for each region and year.

Regional aggregates are not restricted to countries
with complete observations for every indicator.

Missing observations are not replaced with
fabricated values.

## Technologies

- HTML5
- CSS3
- JavaScript
- D3.js 7.9.0
- Python
- pandas

## Running the Dashboard

Open `index.html` directly in a modern browser, or open the team landing page and select the geography teacher view. The included `data.js` and D3 library work offline. No HTTP server is required.

## Reproducing the Data

The original Gapminder CSV files are included under
data/raw.

Install pandas:

    python -m pip install pandas

Regenerate the processed data:

    python prepare_data.py

Validate the processed dataset:

    python validate_data.py
    python make_offline_data.py

## Files

- index.html: Dashboard interface.
- style.css: Visual styling.
- dashboard.js: D3 visualizations and interactions.
- d3.min.js: Local D3 library.
- prepare_data.py: Data preparation.
- validate_data.py: Data validation.
- data.js: Offline JavaScript data.
- make_offline_data.py: Regenerate offline JavaScript data.
- data/gapminder.json: Processed data.
- data/raw/: Original input CSV files.
- data_checksums.txt: Data file checksums.

## Demonstration Scenario

1. Open the dashboard in the default 2025 overview.
2. Use the year slider to explore historical changes.
3. Select South Africa and move to 2005.
4. Compare South Africa with its regional averages.
5. Select Africa's population trend line.
6. Observe the linked highlighting in the scatterplot.
7. Reset the dashboard.

## Limitations

Historical values may include estimates and recent
values may include projections.

Data availability varies across countries and years.
Regional statistics reflect available observations.

Regional GDP and life expectancy averages are
unweighted, not population-weighted.

The dashboard supports exploratory comparison,
not causal inference.
