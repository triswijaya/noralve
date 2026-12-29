# Noralve

An online store for a fictional audio brand with three speakers: Ledge, Fold and Span.

- Product pages with finish and view switching, and photo zoom
- Search, model comparison, materials and product guides
- A bag saved in the browser, guest checkout and an order page with a secret link
- Orders that hold stock for 30 minutes and are paid with a simulated payment
- Listening Room, which suggests a speaker and its position from your room size, seat and budget
- An admin for orders, prices and stock, with owner and staff accounts, a read-only visitor mode and an activity log
- An API that keeps products, prices, stock and orders in PostgreSQL

The storefront is Next.js, React and plain CSS. The API is Express with Drizzle. Both are TypeScript.
The storefront passes `/api` requests on to the API and reads prices and availability from it. Product texts and photos are part of the storefront.

## Run it

You need Docker.

```sh
docker compose up --build
```

Open http://localhost:3000. The API is on http://localhost:4000/api/products.
The database is created and filled with the starting products on the first run.

The admin is on http://localhost:3000/admin. Create an account first. The command prints its password once:

```sh
docker compose exec api node dist/create-admin.js owner@example.com owner
```

The login page also has a button to look around as a visitor, who sees no buyer details and cannot change anything. Set `VISITOR_LOGIN` to `false` to remove it.

Use `staff` instead of `owner` for an account that can only handle orders. Run the command again to get a new password.

## Work on it

You need Node.js 22 or newer. Docker only runs the database:

```sh
docker compose up -d --wait db
```

API:

```sh
cd backend
npm install
cp .env.example .env
npm run db:migrate
npm run db:seed
npm run dev
```

Storefront, in a second terminal:

```sh
cd frontend
npm install
npm run dev
```

Without the API container, create admin accounts with `npm run admin:create -- owner@example.com owner` in `backend/`.

Run `npm test` in `backend/` to test the API. The tests start their own database in Docker.
GitHub runs the same tests on every push to main and every pull request. It also builds everything and checks for vulnerable packages and leaked keys.

## Where things are

- `frontend/app/(store)/` store pages
- `frontend/app/admin/` admin pages
- `frontend/components/` interface parts
- `frontend/components/checkout-form.tsx` checkout
- `frontend/lib/offers.ts` prices and availability from the API
- `frontend/lib/room.ts` Listening Room calculation
- `backend/src/products.ts` product endpoints
- `backend/src/orders.ts` orders, simulated payment and the 30 minute limit
- `backend/src/admin-session.ts` admin login and roles
- `backend/src/admin.ts` admin endpoints
- `backend/src/db/` tables and starting data
- `backend/drizzle/` database migrations

The brand, products and prices are invented. No real payment is taken and nothing is shipped.
The typeface is Instrument Sans, under the SIL Open Font License.
