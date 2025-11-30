import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import NQueensApp from "./Nqueens";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <NQueensApp />
  </React.StrictMode>
);
