// frontend/src/main.jsx
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App.jsx";
import ConfirmProvider from "./components/common/ConfirmProvider";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          className:
            "bg-white text-stone-800 shadow-md rounded-card border border-stone-200 px-4 py-3 text-sm",
          success: {
            iconTheme: {
              primary: "var(--success)",
              secondary: "var(--text-inverse)",
            },
          },
          error: {
            iconTheme: {
              primary: "var(--danger)",
              secondary: "var(--text-inverse)",
            },
          },
        }}
      />
      <ConfirmProvider>
        <App />
      </ConfirmProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
