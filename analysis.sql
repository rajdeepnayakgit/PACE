-- PACE | SQLite queries for the two dashboard exports.
-- Import order lines as order_lines and the cart file as carts, using their header rows.
-- Choose the same filters for both exports. Values are whole rupees.

-- 1. Revenue and order size. A bag with two shoe styles is still one order.
SELECT SUM(revenue_inr) AS sales_inr,
       COUNT(DISTINCT order_id) AS orders,
       SUM(quantity) AS units,
       ROUND(SUM(revenue_inr) * 1.0 / NULLIF(COUNT(DISTINCT order_id), 0), 2) AS avg_order_inr
FROM order_lines;

-- 2. A cart starts on the first add. Open or abandoned carts stay in the denominator.
SELECT COUNT(*) AS started,
       SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS converted,
       ROUND(100.0 * AVG(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END), 1) AS conversion_pct
FROM carts;

-- 3. Where does revenue come from?
SELECT category, SUM(revenue_inr) AS sales_inr,
       ROUND(100.0 * SUM(revenue_inr) / NULLIF(SUM(SUM(revenue_inr)) OVER (), 0), 1) AS share_pct
FROM order_lines
GROUP BY category
ORDER BY sales_inr DESC;

-- 4. Keep dates with sales. The interactive chart also fills zero-sales days.
SELECT checkout_date, SUM(revenue_inr) AS sales_inr, COUNT(DISTINCT order_id) AS orders
FROM order_lines
GROUP BY checkout_date
ORDER BY checkout_date;

-- 5. Product ranking by sales, alongside unit volume.
SELECT product, category, SUM(quantity) AS pairs, SUM(revenue_inr) AS sales_inr,
       DENSE_RANK() OVER (ORDER BY SUM(revenue_inr) DESC) AS revenue_rank
FROM order_lines
GROUP BY product, category
ORDER BY revenue_rank, product;

-- 6. Data quality check. Expect zero rows.
SELECT order_id, product, size_uk
FROM order_lines
WHERE CAST(revenue_inr AS INTEGER) <> quantity * unit_price_inr OR CAST(quantity AS INTEGER) <= 0;

