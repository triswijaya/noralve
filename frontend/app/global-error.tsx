"use client";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: "20vh auto", padding: 24, maxWidth: 480, fontFamily: "sans-serif" }}>
        <title>Store unavailable | Noralve</title>
        <h1>The store is not available right now.</h1>
        <p>Your bag is still saved in this browser. Please try again in a moment.</p>
        <button onClick={retry}>Try again</button>
      </body>
    </html>
  );
}
