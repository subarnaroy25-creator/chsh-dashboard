import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";

function renderStartupError(error) {
  const root = document.getElementById("root");
  if (!root) {
    return;
  }

  root.innerHTML = `
    <main style="font-family: Arial, sans-serif; padding: 24px; color: #111827; background: #f8fafc; min-height: 100vh;">
      <h1 style="margin: 0 0 12px;">Dashboard failed to start</h1>
      <p style="margin: 0 0 12px;">A browser-side error stopped React before it could render.</p>
      <pre style="white-space: pre-wrap; background: white; border: 1px solid #cbd5e1; padding: 12px; border-radius: 8px;">${String(error?.stack || error)}</pre>
    </main>
  `;
}

window.addEventListener("error", (event) => {
  renderStartupError(event.error || event.message);
});

try {
  ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
} catch (error) {
  renderStartupError(error);
}
