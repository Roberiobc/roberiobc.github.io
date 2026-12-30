import { fecharPainel, ir } from "./nav.js";
export const VERSAO_NOVIDADES = "3.4";
export default function Novidades() {
  return <div className="novidades">
    <p className="ok-dados">✓ Seu progresso, planos, medalhas, cores, anotações e preferências continuam aqui.</p>
    <ul>
      <li><b>Versículo em cartão para as redes</b><span>Toque no versículo e em Compartilhar. Escolha a cor e envie a imagem para WhatsApp, Instagram, Facebook ou TikTok. Todo compartilhamento leva o link para baixar o app.</span></li>
      <li><b>Notas de rodapé de mestres da Palavra</b><span>Gaebelein, William Kelly, Mackintosh, Robert Anderson e Scofield explicam mais de 60 versículos. Toque no número ao lado do versículo ou abra o estudo.</span></li>
      <li><b>Cinco versões novas: ARC, ARA, NAA, NTLH e NVT</b><span>Na Bíblia, toque na sigla da versão. Precisam de internet e são usadas com autorização das editoras.</span></li>
      <li><b>Estudos bíblicos</b><span>Assuntos, dicionário, personagens, mapas, cronologia e costumes.</span></li>
      <li><b>Estudo do versículo mais completo</b><span>Referências cruzadas, contexto histórico e espaço para a sua aplicação.</span></li>
      <li><b>Novos modos de leitura</b><span>Ouvir em voz alta, concentração, leitura contínua e apresentação para cultos, também na Harpa.</span></li>
      <li><b>Planos do seu jeito</b><span>Crie o seu plano, defina uma meta, ajuste dias atrasados e ponha um lembrete na agenda.</span></li>
      <li><b>Dados mais protegidos</b><span>Backup com senha e cópias automáticas antes de cada atualização.</span></li>
    </ul>
    <details className="suger"><summary>Mudanças da versão 3.0</summary><p className="suave">O app “Bíblia e Concordância” passou a se chamar RBC_Bíblia de Estudo e Harpa Cristã, com a Harpa, a pesquisa inteligente, favoritos e cores, versões lado a lado e cinco planos novos.</p></details>
    <div className="acoes"><button className="btn ouro" onClick={() => fecharPainel()}>Começar</button><button className="btn ghost" onClick={() => ir("estudos")}>Abrir os estudos</button></div>
  </div>;
}
