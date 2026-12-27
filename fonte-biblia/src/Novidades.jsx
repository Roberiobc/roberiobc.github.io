import { fecharPainel, ir } from "./nav.js";
export const VERSAO_NOVIDADES = "3.0";
export default function Novidades() {
  const ios = window.RBCInstalar && RBCInstalar.ios && RBCInstalar.instalado();
  return <div className="novidades">
    <p><b>Bíblia e Concordância</b> agora é <b>RBC_Bíblia de Estudo e Harpa Cristã</b>.</p>
    <p className="ok-dados">✓ Seu progresso, plano, medalhas, anotações e preferências continuam aqui.</p>
    <ul>
      <li><b>Harpa Cristã</b><span>Índice dos 640 hinos por número, título e tema, com letras de domínio público.</span></li>
      <li><b>Pesquisa inteligente</b><span>“O Senhor é meu pastor” também acha “Jeová é o meu pastor”, e cada resultado diz se é literal, por equivalência ou aproximado.</span></li>
      <li><b>Favoritos e cores</b><span>Toque no versículo para favoritar, pintar, anotar, comparar ou compartilhar.</span></li>
      <li><b>Versões lado a lado</b><span>Compare o capítulo em até 4 traduções.</span></li>
      <li><b>5 planos novos</b><span>Novo Testamento, Evangelhos, Salmos e Provérbios, Fundamentos da fé e Conhecendo Jesus.</span></li>
    </ul>
    {ios && <p className="suave">No iPhone, o nome embaixo do ícone só muda se você remover o ícone e adicionar de novo. Antes, exporte um backup em Menu → Configurações e importe depois, porque o iPhone apaga os dados junto com o ícone.</p>}
    <div className="acoes"><button className="btn ouro" onClick={() => fecharPainel()}>Começar</button><button className="btn ghost" onClick={() => ir("harpa")}>Abrir a Harpa</button></div>
  </div>;
}
