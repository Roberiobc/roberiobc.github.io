import { createRoot } from "react-dom/client";
import App from "./App";
import "./estilos.css";

// O script de instalação é o mesmo dos outros apps RBC; carrega antes para não perder o aviso do navegador.
const abrir = () => createRoot(document.getElementById("root")!).render(<App />);
const s = document.createElement("script");
s.src = import.meta.env.BASE_URL + "instalar.js"; s.onload = s.onerror = abrir; document.head.appendChild(s);
