import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./i18n/config";
import { redirectStrayRecoveryLink } from "./utils/recovery";

// A reset link that landed on the wrong page (e.g. the Site URL) is sent on to /reset-password
redirectStrayRecoveryLink();

createRoot(document.getElementById("root")!).render(<App />);
