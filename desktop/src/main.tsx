import React from "react";
import { createRoot } from "react-dom/client";
import Companion from "./ui/Companion";
import "./style.css";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Companion />
  </React.StrictMode>,
);
