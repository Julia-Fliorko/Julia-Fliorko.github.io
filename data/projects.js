/* Everything the homepage shows about projects lives here.

   PROJECTS  one entry per project. The poster picture is assets/images/posters/<slug>.webp
             and "poster" describes it for people who can't see it. "filters" decides which skill chips match it.
   VIDEOS    your recordings, by project slug. "intro" sits at the top of the project page and
             "how" in the Approach row. Use a YouTube link, or a file such as assets/videos/flu.mp4.
             Until "intro" has one, a slideshow made from the page takes its place.
   ROLES     one entry per link you send out, e.g. ?role=data-analyst
             "filters" are the chips switched on, "order" puts the best projects first. */

window.PROJECTS = [
  {
    id: "pleasant_weather_prediction",
    slug: "pleasant-weather-prediction",
    name: "Pleasant Weather Prediction",
    kind: "Machine learning",
    question: "Will tomorrow feel pleasant, and how sure are we?",
    did: "Cleaned years of daily readings from 15 European stations, built time-aware features, then compared nearest neighbors, decision trees, random forests and neural networks.",
    found: "The random forest called 94% of held-out samples correctly. Temperature was the strongest signal.",
    poster: "Poster: 94 of every 100 days called correctly. Average accuracy across 15 stations is 90% for nearest neighbors, 95% for a decision tree and 96% for a neural network.",
    filters: ["Python", "Machine learning", "Forecasting", "APIs", "Data pipelines"],
  },
  {
    id: "us_housing_market",
    slug: "us-housing-market-analysis",
    name: "U.S. Housing Market Analysis",
    kind: "Analysis and modeling",
    question: "What drives home prices across the U.S.?",
    did: "Cleaned 2.2M+ listings, joined population data from the BEA API, then ran regression and clustering and told the story in Tableau.",
    found: "House size is the best single clue to price but explains only about 20% of it nationwide, and the market splits into three price tiers.",
    poster: "Poster: house size explains 20% of price variation. Three tiers: average prices of about $237K for budget, $462K for mid-range and $803K for premium.",
    filters: ["Python", "Machine learning", "Tableau", "APIs", "Data pipelines", "Geospatial"],
  },
  {
    id: "customer_churn_pipeline",
    slug: "customer-churn-pipeline",
    name: "Customer Churn Pipeline for Instacart",
    kind: "Data preparation",
    question: "Is this customer data ready for a churn model?",
    did: "Removed personal data, fixed types and gaps, checked consistency and engineered tenure, frequency and spend features in pandas.",
    found: "A clean, documented dataset. Orders peak at 10 am, and produce is the top department.",
    poster: "Poster: Instacart orders by hour of day, peaking at 10 am. Produce leads with 9.5M product orders, then dairy and eggs with 5.4M and snacks with 2.9M.",
    filters: ["Python", "Data pipelines", "Excel"],
  },
  {
    id: "movie_rentals_sql",
    slug: "movie-rentals-sql-analysis",
    name: "Movie Rentals SQL Analysis",
    kind: "SQL and dashboards",
    question: "Where does the revenue come from, and is stock working hard enough?",
    did: "Queried a relational rental database in PostgreSQL with joins and CTEs, then built a Tableau dashboard.",
    found: "599 customers averaged 27 rentals each, yet only about 5% of stock was out at a time.",
    poster: "Poster: only 5% of stock was rented out on average. 599 customers made 27 rentals each. India has the most customers with 60, then China 53 and the United States 36.",
    filters: ["SQL", "Tableau", "Excel"],
  },
  {
    id: "influenza_staffing",
    slug: "influenza-staffing-forecast",
    name: "Influenza Staffing Forecast",
    kind: "Forecasting and dashboards",
    question: "When and where will hospitals need more staff for flu?",
    did: "Profiled mortality trends by state and month in Excel, found peak months, ranked need and packaged it as a Tableau story.",
    found: "January is the deadliest month and people aged 85 and over make up 51% of deaths. In any single year the peak can land from December to March, so staffing needs a window, not a date.",
    poster: "Poster: U.S. flu deaths by month, 2009 to 2017, highest in January with 56 thousand and lowest in August with 25 thousand. 51% of deaths are people aged 85 and over. 43% of yearly state peaks fall in January, 21% in March, 15% in December and 10% in February.",
    filters: ["Forecasting", "Tableau", "Excel", "Geospatial"],
  },
  {
    id: "game_sales",
    slug: "game-sales-analysis",
    name: "Game Sales Analysis",
    kind: "Market analysis",
    question: "Where do games sell, and what does that mean for budget?",
    did: "Cleaned sales records in Excel and used pivot tables to compare regions, platforms, genres and publishers. Visualized in Tableau.",
    found: "Europe passed North America for the first time in 2016, with 38% of sales against 32%. Japan holds 15% across all years and prefers different genres.",
    poster: "Poster: share of global game sales from 1983 to 2016. In 2016 Europe reaches 38% and passes North America at 32% for the first time. Over all years North America has 49%, Europe 28% and Japan 15%.",
    filters: ["Excel", "Tableau"],
  },
];

/* Order of the chips on the page. */
window.SKILLS = [
  "Python", "SQL", "Machine learning", "Forecasting", "Tableau",
  "Excel", "APIs", "Data pipelines", "Geospatial",
];

window.ROLES = {
  "data-scientist": {
    label: "Data Scientist",
    filters: ["Python", "Machine learning", "Forecasting"],
    order: ["pleasant_weather_prediction", "us_housing_market", "customer_churn_pipeline", "influenza_staffing"],
  },
  "data-analyst": {
    label: "Data Analyst",
    filters: ["SQL", "Excel", "Tableau"],
    order: ["movie_rentals_sql", "us_housing_market", "influenza_staffing", "customer_churn_pipeline", "game_sales"],
  },
  "bi-analyst": {
    label: "BI / Tableau Analyst",
    filters: ["Tableau"],
    order: ["influenza_staffing", "movie_rentals_sql", "us_housing_market"],
  },
  "data-engineer": {
    label: "Data Engineer",
    filters: ["Data pipelines", "SQL", "APIs"],
    order: ["customer_churn_pipeline", "us_housing_market", "movie_rentals_sql", "pleasant_weather_prediction"],
  },
};

window.VIDEOS = {
  "pleasant-weather-prediction": { intro: "", how: "" },
  "us-housing-market-analysis": { intro: "", how: "" },
  "customer-churn-pipeline": { intro: "", how: "" },
  "movie-rentals-sql-analysis": { intro: "", how: "" },
  "influenza-staffing-forecast": { intro: "", how: "" },
  "game-sales-analysis": { intro: "", how: "" },
};
