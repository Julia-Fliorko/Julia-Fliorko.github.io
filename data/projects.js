/* Everything the homepage shows about projects lives here.

   PROJECTS  one entry per card. "filters" decides which skill chips match it.
   ROLES     one entry per link you send out, e.g. ?role=data-analyst
             "filters" are the chips switched on, "order" puts the best projects first. */

window.PROJECTS = [
  {
    id: "pleasant_weather_prediction",
    slug: "pleasant-weather-prediction",
    name: "Pleasant Weather Prediction",
    kind: "Machine learning",
    summary: "Predict ‘pleasant weather’ and compare supervised and unsupervised approaches with model tuning.",
    filters: ["Python", "Machine learning", "Forecasting", "APIs", "Data pipelines"],
  },
  {
    id: "us_housing_market",
    slug: "us-housing-market-analysis",
    name: "U.S. Housing Market Analysis",
    kind: "Analysis and modeling",
    summary: "Find what drives home prices across 2.2M+ listings, joined with population data from an API.",
    filters: ["Python", "Machine learning", "Tableau", "APIs", "Data pipelines", "Geospatial"],
  },
  {
    id: "customer_churn_pipeline",
    slug: "customer-churn-pipeline",
    name: "Customer Churn Pipeline for Instacart",
    kind: "Data preparation",
    summary: "Build a reusable pipeline that cleans and prepares customer data for churn modeling.",
    filters: ["Python", "Data pipelines", "Excel"],
  },
  {
    id: "movie_rentals_sql",
    slug: "movie-rentals-sql-analysis",
    name: "Movie Rentals SQL Analysis",
    kind: "SQL and dashboards",
    summary: "Identify revenue drivers and inventory utilization with SQL customer and rental analytics.",
    filters: ["SQL", "Tableau", "Excel"],
  },
  {
    id: "influenza_staffing",
    slug: "influenza-staffing-forecast",
    name: "Influenza Staffing Forecast",
    kind: "Forecasting and dashboards",
    summary: "Plan seasonal medical staffing from historical flu mortality data.",
    filters: ["Forecasting", "Tableau", "Excel", "Geospatial"],
  },
  {
    id: "game_sales",
    slug: "game-sales-analysis",
    name: "Game Sales Analysis",
    kind: "Market analysis",
    summary: "Compare regional game sales over time and recommend where marketing budget should go.",
    filters: ["Excel"],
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
