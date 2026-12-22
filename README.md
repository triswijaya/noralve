# Noralve

A storefront for a fictional audio brand with three speakers: Ledge, Fold and Span.

- Product pages with finish and view switching, and photo zoom
- Search, model comparison, materials and product guides
- A bag saved in the browser and a simulated checkout
- Listening Room, which suggests a speaker and its position from your room size, seat and budget

Built with Next.js, React, TypeScript and plain CSS.

## Run it

```sh
npm install
npm run dev
```

Then open http://localhost:3000.

## Where things are

- `app/` pages
- `components/` interface parts
- `styles/` CSS
- `lib/catalog.json` products, prices (in cents) and stock
- `lib/room.ts` Listening Room calculation
- `public/images/` product and room images

The brand, products and prices are invented. Checkout takes no payment.
The typeface is Instrument Sans, under the SIL Open Font License.
