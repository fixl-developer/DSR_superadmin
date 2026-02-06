import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";

const rootEl = document.getElementById("root");

if (!rootEl) {
  const msg = "Fatal: #root element not found in index.html";
  document.body.innerHTML = `<pre style="padding:16px;font-family:ui-monospace,Menlo,Consolas,monospace;color:#b91c1c;">${msg}</pre>`;
  throw new Error(msg);
}

// Boot marker: if you still see a blank page, the JS bundle is not loading at all.
rootEl.innerHTML =
  '<div style="padding:16px;font-family:ui-sans-serif,system-ui;color:rgba(0,0,0,0.7);">Loading…</div>';

try {
  createRoot(rootEl).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  rootEl.innerHTML = `<pre style="padding:16px;font-family:ui-monospace,Menlo,Consolas,monospace;color:#b91c1c;white-space:pre-wrap;">${message}</pre>`;
  throw err;
}
