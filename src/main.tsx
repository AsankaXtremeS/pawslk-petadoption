import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { i18nReady } from "./i18n/config";
import { redirectStrayRecoveryLink } from "./utils/recovery";

// A reset link that landed on the wrong page (e.g. the Site URL) is sent on to /reset-password
redirectStrayRecoveryLink();

// Sinhala/Tamil load on demand: wait for them so the first render isn't a flash of English.
// English is bundled, so for most visitors this resolves immediately.
const render = () => createRoot(document.getElementById("root")!).render(<App />);
i18nReady.then(render, render);
