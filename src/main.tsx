import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { BackendGate } from "./components/BackendGate";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BackendGate>
      <App />
    </BackendGate>
  </StrictMode>
);
