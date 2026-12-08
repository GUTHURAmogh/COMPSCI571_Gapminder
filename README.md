# Gapminder Dashboard

COMPSCI 571, Fall 2026, Team 21: Kinjal Pandey, Amogh Guthur, Hritwik Goklaney

**Live dashboard:** https://guthuramogh.github.io/COMPSCI571_Gapminder/

This is our final project. It's an interactive dashboard of life expectancy, GDP per capita and population for 193 countries from 1800 to 2025. We built one view for each of the three users from our Deliverables 1 and 2, kept in the same order:

1. a public health policy analyst
2. an economics student or researcher
3. a geography teacher

## Running it

**Online:** open https://guthuramogh.github.io/COMPSCI571_Gapminder/ in any browser. It's hosted on GitHub Pages, so there's nothing to download.

**Offline:**

1. Unzip the folder.
2. Open `index.html` in Chrome, Firefox, Edge or Safari.
3. On the start page, click a question (or a preview picture) to open that user's view.

You don't need to install anything or run a server. D3 (v7.9.0) and the data are saved as local files, so it works offline too. Each view is designed for a 1280 x 800 screen and scales to fit whatever window you open it in.

## What's in the folder

```
index.html              start page with each user's questions and a preview of their view
README.md               this file
views/analyst/          User 1: public health policy analyst (Amogh)
views/economics/        User 2: economics student or researcher (Hritwik)
views/teacher/          User 3: geography teacher (Kinjal)
```

Each view folder also has a `preview.png`, which is the screenshot shown on the start page.

## The data

We used Gapminder Fast Track (gapminder.org/data), which we downloaded from the open-numbers repository on GitHub (`ddf--gapminder--fasttrack`). It has one value per country per year for:

- life expectancy (years)
- GDP per capita (PPP, constant 2021 international $)
- population

Countries are grouped into Gapminder's four world regions: Africa, the Americas, Asia and Europe. Oceania counts as part of Asia in this grouping.

Gapminder's files go up to 2100, but anything after 2025 is a projection, not measured data, so we cut it off at 2025. We also kept only the 193 countries that have all three measures up to 2025, which meant dropping Hong Kong and Taiwan.

A couple of limits to keep in mind: each value is a single estimate with no error range, and our region averages are a plain mean of the countries in that region, not weighted by population.

## User 1: Public health policy analyst (Amogh Guthur)

Everything for this view is in `views/analyst/`. The D3 code is inside `index.html` and the data is in `data.js`.

The analyst wants to find countries whose health is behind what their income would suggest, see when life expectancy fell, and compare a country with its region. So the view has four linked views on one screen:

- **A. Scatterplot** for one year, one dot per country, with GDP per capita on x (log scale) and life expectancy on y. You can drag across it to pick an income range.
- **B. Sorted bars** for the countries in that range, lowest life expectancy first, so the ones doing worst for their income come out on top.
- **C. Line chart** of the selected country over time, next to its region's average (the dashed line).
- **D. Yearly change**, which we worked out as this year minus last year. Drops go below zero and are shown in orange.

How to use it:

| Do this | What happens |
|---|---|
| Type in the country search box | That country is selected in every view |
| Move the year slider | A and B change to that year (arrow keys work too) |
| Pick a region | A and B only show that region, with a count of how many countries are shown |
| Drag across A | Picks an income range and fills B (Esc clears it) |
| Click a dot or a bar | Selects that country everywhere |
| Hover over anything | Shows the exact values |
| Click an orange drop in D | The year slider jumps to that year, so A and B update |
| Drag on the strip under D | Zooms C and D to a range of years |
| Click one of "Your steps" | Goes back to that earlier step |
| Press Reset | Clears everything and goes back to 2025 |

Something to try: set the year to 2005, drag across A from about $9k to $18k, and click the top bar in B, which is South Africa. D shows it dropped every year from 1993 to 2005, and C shows it going from above the Africa average to below it.

## User 2: Economics student or researcher (Hritwik Goklaney)

[Hritwik: what the view shows, how to use it, and an example to try.]

## User 3: Geography teacher (Kinjal Pandey)

Everything for this view is in `views/teacher/`. Open its `index.html` directly in a browser; no server is needed. The geography teacher wants students to explore changes in global development, compare a country with its region, and understand regional population trends.

- **A. Bubble scatterplot:** GDP per capita (log x-axis), life expectancy (linear y-axis), population (bubble area), and region (color).
- **B. Two coordinated line charts:** selected country's GDP per capita and life expectancy (solid orange) versus its region's unweighted averages (dashed gray).
- **C. Regional population lines:** yearly population totals for the four regions.

| Do this | What happens |
|---|---|
| Search for a country or click a bubble | Selects the country and displays both comparisons in B |
| Move the year slider | Updates A and the year markers in B and C |
| Press Play or Pause | Animates historical changes or pauses at the selected year |
| Toggle region checkboxes | Fades excluded regions in A; C keeps all four regions |
| Hover over a mark | Shows the available underlying values |
| Click a population line or its legend | Highlights that region in A without changing filters |
| Press Reset | Clears selections and restores the 2025 overview |

Something to try: select South Africa, set the year to 2005, and click Africa in C. Compare South Africa's GDP per capita and life expectancy with its regional averages; the scatterplot highlights Africa while keeping the other regions visible.

The teacher view uses 42,268 complete country-year records for 193 countries. Regional means and population totals use the available valid observations for each individual indicator, including observations that lack another indicator. The raw CSVs, data-preparation and validation scripts, and processed data are included in this view. Historical estimates and projections should be interpreted cautiously.


## Built with

D3.js v7 and SVG, with plain HTML, CSS and JavaScript. There's no build step.
