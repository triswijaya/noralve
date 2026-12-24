# Noralve

An online store for a fictional audio brand with three speakers: Ledge, Fold and Span.

- Product pages with finish and view switching, and photo zoom
- Search, model comparison, materials and product guides
- A bag saved in the browser and a simulated checkout
- Listening Room, which suggests a speaker and its position from your room size, seat and budget
- An API that serves products, prices and availability from PostgreSQL

The storefront is Next.js, React and plain CSS. The API is Express with Drizzle. Both are TypeScript.
The storefront reads prices and availability from the API. Product texts and photos are part of the storefront.

## Run it

You need Docker.

```sh
docker compose up --build
```

Open http://localhost:3000. The API is on http://localhost:4000/api/products.
The database is created and filled with the starting products on the first run.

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

Run `npm test` in `backend/` to test the API. The tests start their own database in Docker.
GitHub runs the same tests on every push to main and every pull request. It also builds everything and checks for vulnerable packages and leaked keys.

## Where things are

- `frontend/app/` pages
- `frontend/components/` interface parts
- `frontend/lib/offers.ts` prices and availability from the API
- `frontend/lib/room.ts` Listening Room calculation
- `backend/src/products.ts` product endpoints
- `backend/src/orders.ts` order endpoints, not used by the storefront yet
- `backend/src/db/` tables and starting data
- `backend/drizzle/` database migrations

The brand, products and prices are invented. Checkout takes no payment.
The typeface is Instrument Sans, under the SIL Open Font License.
