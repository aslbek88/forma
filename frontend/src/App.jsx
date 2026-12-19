import React from "react";
import { createRoot } from "react-dom/client";

const root = createRoot(document.getElementById("root"));
const server = import.meta.env.MODE === "production";
if (server && location.pathname.replace(/\/+$/, "") === "/admin") {
  document.title = "Заявки · FORMA";
  import("./Admin.jsx").then(({ default: Admin }) => root.render(<Admin />));
} else {
  import("./Studio.jsx").then(({ default: Studio }) =>
    root.render(<Studio server={server} />),
  );
}
