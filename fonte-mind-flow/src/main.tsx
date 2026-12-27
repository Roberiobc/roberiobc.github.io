import { Component, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/bricolage-grotesque";
import "@xyflow/react/dist/style.css";
import "./estilos.css";
import App from "./App";
import { prepararInstalacao } from "./instalar";

class Protecao extends Component<{ children: ReactNode }, { erro: boolean }> {
  state = { erro: false };
  static getDerivedStateFromError() { return { erro: true }; }
  render() {
    return this.state.erro ? <main className="grid h-dvh place-content-center gap-4 p-6 text-center"><h1 className="font-titulo text-2xl font-bold">O app encontrou um problema</h1><p>Seus mapas continuam salvos neste aparelho.</p><button className="min-h-11 rounded-xl bg-[#2563EB] px-5 font-bold text-white" onClick={() => { location.hash = "#/"; location.reload(); }}>Voltar aos meus mapas</button></main> : this.props.children;
  }
}
prepararInstalacao();
createRoot(document.getElementById("root")!).render(<Protecao><App /></Protecao>);
