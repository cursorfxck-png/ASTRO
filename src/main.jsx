import React from "react"
import { createRoot } from "react-dom/client"

import "./styles/theme.css"
import "./styles/app.css"
import "./styles/liquid.css"
import "./styles/polish.css"

import { AstroProvider } from "./store/AstroProvider.jsx"
import App from "./App.jsx"

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AstroProvider>
      <App />
    </AstroProvider>
  </React.StrictMode>,
)
