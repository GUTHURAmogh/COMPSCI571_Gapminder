"use strict";

const REGIONS = ["Africa", "Asia", "Europe", "Americas"];

const COLORS = {
  Africa: "#447DC4",
  Asia: "#39A66D",
  Europe: "#855DBD",
  Americas: "#C84797"
};

const ORANGE = "#F0A030";
const GREY = "#7A8490";

const START = 1800;
const END = 2025;
const YEARS = d3.range(START, END + 1);

const state = {
  year: END,
  country: null,
  regions: new Set(REGIONS),
  highlightedRegion: null,
  timer: null
};

let records, regional;
let byYear, byCountry, byRegion, countries;
let gdpDomain, lifeDomain, maxPop, maxRegionPop;

const tooltip = d3.select("#tooltip");

const number = v => Number.isFinite(v)
  ? d3.format(",.2~f")(v)
  : "Unavailable";

const compact = v => Number.isFinite(v)
  ? d3.format(".3~s")(v).replace("G", "B")
  : "Unavailable";

const money = v => Number.isFinite(v)
  ? "$" + d3.format(",.2~f")(v)
  : "Unavailable";

function showTooltip(event, lines) {
  tooltip.property("hidden", false)
    .text(lines.join("\n"));

  const rect = tooltip.node().getBoundingClientRect();

  tooltip
    .style("left", Math.max(4, Math.min(
      event.clientX + 14,
      window.innerWidth - rect.width - 8
    )) + "px")
    .style("top", Math.max(4, Math.min(
      event.clientY + 14,
      window.innerHeight - rect.height - 8
    )) + "px");
}

function hideTooltip() {
  tooltip.property("hidden", true);
}

function setupChart(selector, width, height, margin) {
  const svg = d3.select(selector)
    .attr("viewBox", `0 0 ${width} ${height}`);

  svg.selectAll("*").remove();

  const g = svg.append("g")
    .attr("transform",
      `translate(${margin.left},${margin.top})`);

  return {
    svg,
    g,
    w: width - margin.left - margin.right,
    h: height - margin.top - margin.bottom
  };
}

function axes(g, xAxis, yAxis, y, w, h) {
  g.append("g")
    .attr("class", "grid")
    .call(d3.axisLeft(y).ticks(5)
      .tickSize(-w).tickFormat(""));

  g.append("g")
    .attr("class", "axis")
    .attr("transform", `translate(0,${h})`)
    .call(xAxis);

  g.append("g")
    .attr("class", "axis")
    .call(yAxis);
}

function yearAxis(x) {
  return d3.axisBottom(x)
    .tickValues([1800, 1850, 1900, 1950, 2000, 2025])
    .tickFormat(d3.format("d"));
}

function yearScale(w) {
  return d3.scaleLinear()
    .domain([START, END])
    .range([0, w]);
}

function gdpTicks() {
  return [100, 300, 500, 1000, 3000, 10000,
          30000, 100000, 300000, 1000000]
    .filter(v => v >= gdpDomain[0]
              && v <= gdpDomain[1]);
}

function populationScale() {
  return d3.scaleSqrt()
    .domain([0, maxPop])
    .range([0, 29]);
}

function timeline(rows) {
  const lookup = new Map(
    (rows || []).map(d => [d.year, d])
  );

  return YEARS.map(year =>
    lookup.get(year) || {year}
  );
}

function marker(g, x, h) {
  g.append("line")
    .attr("class", "year-marker")
    .attr("x1", x(state.year))
    .attr("x2", x(state.year))
    .attr("y1", 0)
    .attr("y2", h);
}

function keyboardActivate(event, action) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    action();
  }
}

function chooseCountry(id) {
  if (!countries.has(id)) return;

  state.country = id;

  d3.select("#countrySearch")
    .property("value", countries.get(id).name);

  render();
}

function chooseRegion(region) {
  state.highlightedRegion =
    state.highlightedRegion === region ? null : region;

  render();
}

// ================================================
// VIEW A: Bubble scatterplot
// ================================================

function drawBubbleChart() {
  const {g, w, h} = setupChart(
    "#bubbleChart", 720, 390,
    {top: 33, right: 36, bottom: 65, left: 67}
  );

  const x = d3.scaleLog()
    .domain(gdpDomain)
    .range([0, w]);

  const y = d3.scaleLinear()
    .domain(lifeDomain)
    .range([h, 0]);

  const r = populationScale();

  axes(
    g,
    d3.axisBottom(x)
      .tickValues(gdpTicks())
      .tickFormat(v => "$" + compact(v)),
    d3.axisLeft(y).ticks(6),
    y, w, h
  );

  g.append("text")
    .attr("class", "axis-label")
    .attr("x", w / 2)
    .attr("y", h + 48)
    .attr("text-anchor", "middle")
    .text("GDP per capita (PPP dollars, log scale)");

  g.append("text")
    .attr("class", "axis-label")
    .attr("transform", "rotate(-90)")
    .attr("x", -h / 2)
    .attr("y", -48)
    .attr("text-anchor", "middle")
    .text("Life expectancy (years)");

  const data = (byYear.get(state.year) || [])
    .slice()
    .sort((a, b) => b.pop - a.pop);

  g.append("text")
    .attr("x", w - 5)
    .attr("y", h - 15)
    .attr("text-anchor", "end")
    .attr("font-size", 30)
    .attr("fill", GREY)
    .attr("opacity", .3)
    .style("pointer-events", "none")
    .text(state.year);

  const bubbles = g.append("g")
    .selectAll("circle")
    .data(data, d => d.country)
    .join("circle")
    .attr("class", "bubble")
    .attr("cx", d => x(d.gdp))
    .attr("cy", d => y(d.life))
    .attr("r", d => r(d.pop))
    .attr("fill", d => COLORS[d.region])
    .attr("opacity", d => {
      if (d.country === state.country) return 1;
      return state.regions.has(d.region) ? .78 : .12;
    })
    .attr("stroke", d => {
      if (d.country === state.country) return ORANGE;
      if (d.region === state.highlightedRegion)
        return COLORS[d.region];
      return "white";
    })
    .attr("stroke-width", d =>
      d.country === state.country ? 3 :
      d.region === state.highlightedRegion ? 2 : .5
    )
    .attr("tabindex", 0)
    .attr("role", "button")
    .attr("aria-label", d =>
      `${d.name}, ${d.year}, GDP ${money(d.gdp)}, ` +
      `life expectancy ${number(d.life)} years, ` +
      `population ${number(d.pop)}`
    )
    .on("click", (event, d) => chooseCountry(d.country))
    .on("keydown", (event, d) =>
      keyboardActivate(event,
        () => chooseCountry(d.country)))
    .on("pointermove", (event, d) =>
      showTooltip(event, [
        `${d.name} · ${d.year}`,
        `Region: ${d.region}`,
        `GDP per capita: ${money(d.gdp)}`,
        `Life expectancy: ${number(d.life)} years`,
        `Population: ${number(d.pop)}`,
        "Historical estimates/projections may apply."
      ]))
    .on("pointerleave", hideTooltip);

  bubbles.filter(d => d.country === state.country)
    .raise();

  const selected = data.find(
    d => d.country === state.country
  );

  if (selected) {
    const anchor = x(selected.gdp) > w * .72
      ? "end" : "start";

    g.append("text")
      .attr("x", x(selected.gdp) +
        (anchor === "end" ? -1 : 1) *
        (r(selected.pop) + 5))
      .attr("y", y(selected.life) - 7)
      .attr("text-anchor", anchor)
      .attr("fill", "#263444")
      .attr("font-size", 12)
      .attr("font-weight", 600)
      .attr("stroke", "white")
      .attr("stroke-width", 3)
      .attr("paint-order", "stroke")
      .style("pointer-events", "none")
      .text(selected.name);

    d3.select("#selectedSummary").text(
      `${selected.name}: GDP ${money(selected.gdp)} · ` +
      `Life ${number(selected.life)} years · ` +
      `Population ${number(selected.pop)}`
    );
  } else {
    d3.select("#selectedSummary").text(
      state.country
        ? "No complete country record for this year."
        : "Select a country to examine its development."
    );
  }
}

function drawPopulationLegend() {
  const root = d3.select("#populationLegend");
  root.selectAll("*").remove();

  const svg = root.append("svg")
    .attr("viewBox", "0 0 580 75");

  svg.append("text")
    .attr("x", 8)
    .attr("y", 25)
    .attr("font-size", 12)
    .attr("fill", GREY)
    .text("Bubble area = population");

  const r = populationScale();

  [1e7, 1e8, 1e9]
    .filter(v => v <= maxPop)
    .forEach((v, i) => {
      const cx = 245 + i * 115;

      svg.append("circle")
        .attr("cx", cx)
        .attr("cy", 50 - r(v))
        .attr("r", r(v))
        .attr("fill", "#d9e2ec")
        .attr("stroke", GREY);

      svg.append("text")
        .attr("x", cx)
        .attr("y", 68)
        .attr("text-anchor", "middle")
        .attr("font-size", 11)
        .attr("fill", GREY)
        .text(compact(v));
    });
}

// ================================================
// VIEW B: Country and regional comparison
// ================================================

function drawComparisonChart(selector, metric, country) {
  const {g, w, h} = setupChart(
    selector, 490, 175,
    {top: 10, right: 16, bottom: 30, left: 60}
  );

  const countryData = timeline(
    byCountry.get(country.country)
  );

  const regionData = timeline(
    byRegion.get(country.region)
  );

  const x = yearScale(w);

  const y = metric === "gdp"
    ? d3.scaleLog().domain(gdpDomain).range([h, 0])
    : d3.scaleLinear().domain(lifeDomain).range([h, 0]);

  const yAxis = metric === "gdp"
    ? d3.axisLeft(y)
        .tickValues(gdpTicks().filter(v =>
          [100, 1000, 10000, 100000, 1000000].includes(v)))
        .tickFormat(v => "$" + compact(v))
    : d3.axisLeft(y).ticks(4);

  axes(g, yearAxis(x), yAxis, y, w, h);

  const line = d3.line()
    .defined(d => Number.isFinite(d[metric])
              && d[metric] > 0)
    .x(d => x(d.year))
    .y(d => y(d[metric]));

  g.append("path")
    .datum(regionData)
    .attr("d", line)
    .attr("fill", "none")
    .attr("stroke", GREY)
    .attr("stroke-width", 2)
    .attr("stroke-dasharray", "5 4");

  g.append("path")
    .datum(countryData)
    .attr("d", line)
    .attr("fill", "none")
    .attr("stroke", ORANGE)
    .attr("stroke-width", 2.4);

  marker(g, x, h);

  const countryMap = new Map(
    countryData.map(d => [d.year, d])
  );

  const regionMap = new Map(
    regionData.map(d => [d.year, d])
  );

  [
    [countryMap, ORANGE],
    [regionMap, GREY]
  ].forEach(([map, color]) => {
    const v = map.get(state.year)?.[metric];

    if (Number.isFinite(v) && v > 0) {
      g.append("circle")
        .attr("cx", x(state.year))
        .attr("cy", y(v))
        .attr("r", 4)
        .attr("fill", color)
        .attr("stroke", "white");
    }
  });

  g.append("rect")
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "transparent")
    .on("pointermove", event => {
      const year = Math.max(START, Math.min(END,
        Math.round(x.invert(
          d3.pointer(event, g.node())[0]
        ))
      ));

      const format = metric === "gdp"
        ? money
        : v => Number.isFinite(v)
          ? number(v) + " years" : "Unavailable";

      showTooltip(event, [
        `${year} · ${metric === "gdp"
          ? "GDP per capita" : "Life expectancy"}`,
        `${country.name}: ${
          format(countryMap.get(year)?.[metric])}`,
        `${country.region} average: ${
          format(regionMap.get(year)?.[metric])}`,
        "Historical estimates/projections may apply."
      ]);
    })
    .on("pointerleave", hideTooltip);
}

function drawComparison() {
  const country = countries.get(state.country);

  d3.select("#comparisonEmpty")
    .property("hidden", !!country);

  d3.select("#comparisonCharts")
    .property("hidden", !country);

  if (!country) {
    d3.select("#comparisonSubtitle")
      .text("Select a country to compare its historical development.");
    return;
  }

  d3.select("#comparisonSubtitle").text(
    `${country.name} compared with ${country.region}`
  );

  drawComparisonChart("#gdpChart", "gdp", country);
  drawComparisonChart("#lifeChart", "life", country);
}

// ================================================
// VIEW C: Regional population trends
// ================================================

function drawRegionalPopulation() {
  const {g, w, h} = setupChart(
    "#populationChart", 1100, 270,
    {top: 35, right: 30, bottom: 46, left: 70}
  );

  const x = yearScale(w);

  const y = d3.scaleLinear()
    .domain([0, maxRegionPop])
    .nice()
    .range([h, 0]);

  axes(
    g, yearAxis(x),
    d3.axisLeft(y).ticks(5).tickFormat(compact),
    y, w, h
  );

  g.append("text")
    .attr("class", "axis-label")
    .attr("x", w / 2)
    .attr("y", h + 36)
    .attr("text-anchor", "middle")
    .text("Year");

  g.append("text")
    .attr("class", "axis-label")
    .attr("transform", "rotate(-90)")
    .attr("x", -h / 2)
    .attr("y", -51)
    .attr("text-anchor", "middle")
    .text("Population");

  const line = d3.line()
    .defined(d => Number.isFinite(d.pop))
    .x(d => x(d.year))
    .y(d => y(d.pop));

  REGIONS.forEach((region, i) => {
    const values = timeline(byRegion.get(region));

    const lookup = new Map(
      values.map(d => [d.year, d])
    );

    const active =
      !state.highlightedRegion ||
      state.highlightedRegion === region;

    g.append("path")
      .datum(values)
      .attr("d", line)
      .attr("fill", "none")
      .attr("stroke", COLORS[region])
      .attr("stroke-width",
        state.highlightedRegion === region ? 3.5 : 2.2)
      .attr("opacity", active ? 1 : .28);

    // Invisible wider line makes clicking easier.
    g.append("path")
      .datum(values)
      .attr("d", line)
      .attr("fill", "none")
      .attr("stroke", "transparent")
      .attr("stroke-width", 14)
      .style("pointer-events", "stroke")
      .style("cursor", "pointer")
      .on("click", () => chooseRegion(region))
      .on("pointermove", event => {
        const year = Math.max(START, Math.min(END,
          Math.round(x.invert(
            d3.pointer(event, g.node())[0]
          ))
        ));

        const d = lookup.get(year);

        showTooltip(event, [
          `${region} · ${year}`,
          `Population: ${number(d?.pop)}`,
          `Countries with data: ${number(d?.country_count)}`,
          "Click to highlight this region."
        ]);
      })
      .on("pointerleave", hideTooltip);

    // Clickable regional legend.
    const legend = g.append("g")
      .attr("transform", `translate(${i * 140},-20)`)
      .attr("role", "button")
      .attr("tabindex", 0)
      .attr("aria-label", `Highlight ${region}`)
      .attr("aria-pressed",
        state.highlightedRegion === region)
      .style("cursor", "pointer")
      .on("click", () => chooseRegion(region))
      .on("keydown", event =>
        keyboardActivate(event,
          () => chooseRegion(region)));

    legend.append("rect")
      .attr("width", 120)
      .attr("height", 20)
      .attr("y", -9)
      .attr("fill", "transparent");

    legend.append("line")
      .attr("x1", 0)
      .attr("x2", 24)
      .attr("stroke", COLORS[region])
      .attr("stroke-width", 3);

    legend.append("text")
      .attr("x", 30)
      .attr("y", 4)
      .attr("font-size", 12)
      .attr("font-weight",
        state.highlightedRegion === region ? 700 : 400)
      .attr("fill", "#263444")
      .text(region);

    const d = lookup.get(state.year);

    if (Number.isFinite(d?.pop)) {
      g.append("circle")
        .attr("cx", x(state.year))
        .attr("cy", y(d.pop))
        .attr("r", 4)
        .attr("fill", COLORS[region])
        .attr("stroke", "white")
        .style("pointer-events", "none");
    }
  });

  marker(g, x, h);
}

// ================================================
// Playback, search, filters and reset
// ================================================

function stopPlayback() {
  if (state.timer !== null) {
    clearInterval(state.timer);
    state.timer = null;
  }

  d3.select("#playButton")
    .text("Play")
    .attr("aria-pressed", false);
}

function togglePlayback() {
  if (state.timer !== null) {
    stopPlayback();
    return;
  }

  if (state.year >= END) state.year = START;

  d3.select("#playButton")
    .text("Pause")
    .attr("aria-pressed", true);

  render();

  state.timer = setInterval(() => {
    state.year += 1;

    if (state.year >= END) {
      state.year = END;
      stopPlayback();
    }

    render();
  }, 160);
}

function resetDashboard() {
  stopPlayback();

  state.year = END;
  state.country = null;
  state.regions = new Set(REGIONS);
  state.highlightedRegion = null;

  d3.select("#countrySearch").property("value", "");

  d3.selectAll("#regionFilters input")
    .property("checked", true);

  render();
}

function render() {
  hideTooltip();

  d3.select("#yearValue").text(state.year);
  d3.select("#yearSlider").property("value", state.year);

  const data = byYear.get(state.year) || [];

  const active = data.filter(
    d => state.regions.has(d.region)
  ).length;

  const selected = countries.get(state.country);

  let message =
    `${state.year} | ${active} of ${data.length} ` +
    "countries in active regions";

  if (selected)
    message += ` | ${selected.name} selected`;

  if (state.highlightedRegion)
    message += ` | ${state.highlightedRegion} highlighted`;

  if (selected && !data.some(d =>
        d.country === state.country))
    message += " | No complete record for selected year";

  d3.select("#status").text(message);

  drawBubbleChart();
  drawComparison();
  drawRegionalPopulation();
}

function initializeControls() {
  const list = [...countries.values()]
    .sort((a,b) => a.name.localeCompare(b.name));

  d3.select("#countryList")
    .selectAll("option")
    .data(list)
    .join("option")
    .attr("value", d => d.name);

  function searchCountry() {
    const value = d3.select("#countrySearch")
      .property("value").trim().toLowerCase();

    if (!value) {
      state.country = null;
      render();
      return;
    }

    let match = list.find(d =>
      d.name.toLowerCase() === value ||
      d.country.toLowerCase() === value
    );

    if (!match) {
      const partial = list.filter(d =>
        d.name.toLowerCase().startsWith(value)
      );

      if (partial.length === 1) match = partial[0];
    }

    if (match) {
      chooseCountry(match.country);
    } else {
      d3.select("#status")
        .text("Choose a matching country from the search list.");
    }
  }

  d3.select("#countrySearch")
    .on("change", searchCountry)
    .on("keydown", event => {
      if (event.key === "Enter") searchCountry();
    });

  d3.select("#yearSlider")
    .on("input", function() {
      stopPlayback();
      state.year = Number(this.value);
      render();
    });

  d3.select("#playButton")
    .on("click", togglePlayback);

  d3.select("#resetButton")
    .on("click", resetDashboard);

  const options = d3.select("#regionFilters")
    .selectAll("label")
    .data(REGIONS)
    .join("label")
    .attr("class", "region-option");

  options.append("input")
    .attr("type", "checkbox")
    .attr("aria-label", d => `Show ${d}`)
    .property("checked", true)
    .on("change", function(event, region) {
      if (this.checked)
        state.regions.add(region);
      else
        state.regions.delete(region);

      render();
    });

  options.append("span")
    .attr("class", "region-swatch")
    .style("background", d => COLORS[d]);

  options.append("span").text(d => d);

  d3.selectAll(
    "#countrySearch,#yearSlider,#playButton,#resetButton"
  ).property("disabled", false);
}

// ================================================
// Load the verified dataset
// ================================================

Promise.resolve(TEACHER_DATA)
  .then(data => {
    records = data.records;
    regional = data.regional;

    if (!records?.length || !regional?.length)
      throw new Error("Dataset is empty.");

    byYear = d3.group(records, d => d.year);
    byCountry = d3.group(records, d => d.country);
    byRegion = d3.group(regional, d => d.region);

    countries = new Map(records.map(d => [
      d.country,
      {
        country: d.country,
        name: d.name,
        region: d.region
      }
    ]));

    const gdpValues = [
      ...records.map(d => d.gdp),
      ...regional.map(d => d.gdp)
    ].filter(v => Number.isFinite(v) && v > 0);

    gdpDomain = [
      Math.min(300, d3.min(gdpValues)) * .95,
      Math.max(200000, d3.max(gdpValues)) * 1.05
    ];

    lifeDomain = [
      0,
      Math.ceil(d3.max([
        ...records.map(d => d.life),
        ...regional.map(d => d.life)
      ].filter(Number.isFinite)) / 10) * 10
    ];

    maxPop = d3.max(records, d => d.pop);
    maxRegionPop = d3.max(regional, d => d.pop);

    initializeControls();
    drawPopulationLegend();
    render();

    console.log("Dashboard initialized", {
      records: records.length,
      countries: countries.size,
      regionalRecords: regional.length
    });
  })
  .catch(error => {
    console.error(error);

    d3.select("#status")
      .text("Unable to load dashboard: " + error.message);
  });
