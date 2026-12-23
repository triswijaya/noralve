# Noralve

An online store for a fictional audio brand with three speakers: Ledge, Fold and Span.

- Product pages with finish and view switching, and photo zoom
- Search, model comparison, materials and product guides
- A bag saved in the browser and a simulated checkout
- Listening Room, which suggests a speaker and its position from your room size, seat and budget
- An API that serves products, prices and availability from PostgreSQL

The storefront is Next.js, React and plain CSS. The API is Express with Drizzle. Both are TypeScript.
The storefront does not use the API yet. It still reads its own catalog file.

## Run it

You need Node.js 22 or newer, and Docker for the database.

Storefront, on http://localhost:3000:

```sh
cd frontend
npm install
npm run dev
```

API, on http://localhost:4000/api/products:

```sh
docker compose up -d --wait
cd backend
npm install
cp .env.example .env
npm run db:migrate
npm run db:seed
npm run dev
```

Run `npm test` in `backend/` to test the API. The tests start their own database in Docker.

## Where things are

- `frontend/app/` pages
- `frontend/components/` interface parts
- `frontend/lib/room.ts` Listening Room calculation
- `backend/src/products.ts` product endpoints
- `backend/src/db/` tables and starting data
- `backend/drizzle/` database migrations

The brand, products and prices are invented. Checkout takes no payment.
The typeface is Instrument Sans, under the SIL Open Font License.
