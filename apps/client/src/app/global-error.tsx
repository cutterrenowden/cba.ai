"use client";

/**
 * Last-resort boundary: replaces the root layout when the layout itself
 * fails, so the app's stylesheet may not be applied. Styling is inline on
 * purpose rather than Tailwind, so this screen still renders correctly.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#000",
          color: "#e7e7e7",
          fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
          padding: "1rem",
        }}
      >
        <div style={{ maxWidth: "28rem", textAlign: "center" }}>
          <p
            style={{
              letterSpacing: "0.12em",
              fontSize: "1.5rem",
              color: "#fff",
              margin: 0,
            }}
          >
            ARCHITECT
          </p>
          <h1 style={{ fontSize: "1.25rem", color: "#fff", marginTop: "1.5rem" }}>
            The application failed to load
          </h1>
          <p style={{ fontSize: "0.875rem", color: "#cfcfcf", lineHeight: 1.6 }}>
            This is unexpected. Reloading usually resolves it. Your data has not
            been changed.
          </p>
          <button
            onClick={reset}
            type="button"
            style={{
              marginTop: "1.5rem",
              padding: "0.5rem 1.5rem",
              backgroundColor: "#d4af37",
              color: "#000",
              border: "none",
              borderRadius: "0.25rem",
              fontWeight: 700,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              fontSize: "0.75rem",
              cursor: "pointer",
            }}
          >
            Reload
          </button>
          {error.digest ? (
            <p style={{ marginTop: "1rem", fontSize: "0.75rem", color: "#7a7a7a" }}>
              Reference <span style={{ fontFamily: "monospace" }}>{error.digest}</span>
            </p>
          ) : null}
        </div>
      </body>
    </html>
  );
}
