# ShopDesk – Small Business Manager

A lightweight, no-install web app that helps a small enterprise (shop, café, boutique, kiosk…) manage its **products, customers and sales** from any browser.

It is plain HTML, CSS and JavaScript: no frameworks, no build step, no server. Data is saved in the browser's `localStorage`, and you can export or import it as a JSON backup.

## Features

- **Dashboard**: total revenue, number of sales, products and customers, low-stock alerts and recent sales.
- **Products / inventory**: add, edit, delete and search products with SKU, price, stock level and a custom low-stock threshold.
- **Customers**: keep a customer list with phone and email, and see how much each customer has spent.
- **Sales**: record a sale in a few clicks; stock goes down automatically. Void a sale to return the items to stock. Print a receipt for any sale.
- **Settings**: set your business name and currency symbol.
- **Backup**: export all data to a JSON file and restore it later, or load demo data to try the app.
- Responsive layout that works on phones and tablets.

## Getting started

### Run it locally

Clone the repository and open `index.html` in your browser:

```bash
git clone https://github.com/elkap22/shopdesk.git
cd shopdesk
```

Some browsers restrict `localStorage` for files opened straight from disk. If data doesn't save, serve the folder with any static server, for example:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

### Try it with sample data

Go to **Settings → Load demo data** to fill the app with example products, customers and sales.

### Publish it with GitHub Pages

1. Push the repository to GitHub.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, pick **Deploy from a branch**, choose `main` and `/ (root)`, then **Save**.
4. After a minute your app is live at `https://elkap22.github.io/shopdesk/`.

## Project structure

```
shopdesk/
├── index.html      # Page layout and all views
├── css/
│   └── style.css   # Styles, responsive layout and print (receipt) styles
├── js/
│   ├── store.js    # Data layer: CRUD for products, customers, sales; localStorage persistence
│   └── app.js      # UI: rendering, navigation, forms and event handling
├── LICENSE
└── README.md
```

## How it works

- `Store` (in `js/store.js`) keeps one JSON object with `settings`, `products`, `customers` and `sales`, and saves it to `localStorage` after every change.
- Recording a sale checks that enough stock is available, lowers the product's stock and gives the sale a receipt number. Voiding a sale reverses this.
- Each sale keeps a copy of the product and customer names, so the sales history stays correct even if a product or customer is later deleted.
- All user input is HTML-escaped before it is shown on the page.

## Ideas for future work

- Sales with several products per receipt
- Supplier and purchase-order tracking
- Charts of revenue over time
- A backend (e.g. Node.js or Python with a database) for multi-user access

## Author

**Eliezer Kapanga** – [@elkap22](https://github.com/elkap22)

## License

Released under the [MIT License](LICENSE).
