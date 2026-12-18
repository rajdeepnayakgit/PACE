# PACE · Sneaker store and sales analytics

A portfolio project by Rajdeep Nayak. PACE connects a shopping journey to a browser-based sales dashboard and a set of reproducible SQLite queries.

## Explore the demo

1. Open `index.html` in a browser, or run `python -m http.server 8000` in the folder and open [the local store](http://localhost:8000/).
2. Search for AeroFlow, choose UK 8, add it to the bag and increase the quantity to two.
3. Select **Demo checkout**, then **Place demo order**. This adds ₹8,998 to demo sales without processing a payment.
4. Open **View my analytics** to see the order. In a new browser profile, this gives one order and two pairs sold.
5. Switch **Data source** to **Sample data** to explore a larger dataset. Adjust the period or category. Hover, focus or tap a daily bar to see exact values.

The catalog and sales are fictional. All scripts, fonts and images are local. There are no customer accounts, payments, addresses or shipment integrations. This is a static portfolio demo. Each browser stores its own wishlist, bag and order history using localStorage. Clearing site data removes that history.

## Analysis question

Which category drives sales, and how much of that result comes from individual products?

In the 30-day **Sample data** view ending 18 December 2026, Running generated ₹6,33,870 of ₹11,21,128 in revenue (56.5%). AeroFlow 01 contributed ₹2,65,441, about 42% of Running sales. Before expanding that range, compare its performance over 90 days and check how sensitive the category total is to its leading shoe. These are simulated results, so they cannot establish actual demand or profitability.

The generator uses the previous 89 calendar days. Today is reserved for interactive orders. Sample data is deterministic for each date, but the dashboard moves with the current date in India.

## Reproduce the metrics

In **Analytics**, choose a single set of filters and download both files using **Export CSV**. Import the order file as `order_lines` and the cart file as `carts` using the first row for column names. Run [analysis.sql](analysis.sql) in SQLite. The queries show sales, average order value, conversion, category share, daily totals, product rank and a line-value consistency check.

| Metric | Definition |
| --- | --- |
| Sales | Sum of quantity times unit price on completed order lines in INR |
| Orders | Distinct order IDs by checkout date |
| Average order value | Sales divided by distinct orders |
| Cart conversion | Completed carts divided by carts started during the period |
| Sales share | Selected product or category sales divided by total filtered sales |

An order with multiple products has multiple lines. Joining the two raw exports directly can double-count carts. Aggregate lines per order first. For a category filter, sales include only matching items and each matching order counts once. Abandoning the final item preserves the last selection for the conversion analysis. No denominator is displayed as a dash.

## Implementation

- `index.html` and `style.css` provide the responsive storefront.
- `shop.js` handles search, price filters, sorting, saved items, order history and checkout.
- `model.js` defines the catalog, sample generator, metric calculations and CSV serialization.
- `dashboard.js` renders the filters, sales charts and product leaderboard.
- `node model.test.cjs` checks the catalog, mixed-category carts, date boundaries, exports and 36 dashboard filter combinations. No package installation is required.

Product and campaign imagery was generated for this fictional brand. DM Sans and Barlow Condensed are distributed with their OFL licenses in the fonts folder.

