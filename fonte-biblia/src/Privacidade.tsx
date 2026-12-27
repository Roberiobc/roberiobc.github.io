import { ir } from "./nav.js";
export default function Privacidade() {
  return <section className="vista"><h2 className="t">Privacidade e seus dados</h2><div className="cartao sobre">
    <p>Política do app RBC_Bíblia de Estudo e Harpa Cristã, do projeto RBC Raízes Bíblicas Cristãs, mantido por Robério Barros Cavalcante como trabalho pessoal, gratuito e sem fins lucrativos, com base na Lei Geral de Proteção de Dados (Lei 13.709/2018). Atualizada em 27/12/2026.</p>
    <h3>O que fica no seu aparelho</h3><p>Leitura, planos, favoritos, marcações, anotações, preferências e letras acrescentadas por você. O app funciona sem conta, e esses dados não são enviados a ninguém.</p>
    <h3>Se você criar uma conta (opcional)</h3><p>O seu e-mail e os dados de leitura, planos, favoritos, marcações, anotações e aplicações são guardados no Firebase, do Google, para sincronizar entre os seus aparelhos. A senha é tratada pelo Firebase, e o app não a guarda. Anotações sobre a Bíblia podem revelar convicção religiosa, que a lei trata como dado sensível. Por isso a conta é uma escolha sua, e você pode desistir a qualquer momento.</p>
    <h3>Contador de instalações</h3><p>Ao instalar, o app soma 1 a um contador externo (Abacus), uma vez por aparelho e sem enviar nome, e-mail nem dados de leitura. Como todo site, o serviço recebe o endereço de internet da conexão. O número é uma estimativa.</p>
    <h3>Leitura em voz alta</h3><p>Usa a voz do seu aparelho ou navegador. Em alguns navegadores, o texto bíblico lido pode ser enviado ao fabricante para gerar a voz.</p>
    <h3>O que o app não faz</h3><p>Não tem anúncios, não vende dados e não rastreia o que você lê.</p>
    <h3>Seus direitos</h3><p><b>Ver e levar seus dados:</b> Configurações → Exportar backup.<br /><b>Corrigir:</b> edite no próprio app.<br /><b>Apagar deste aparelho:</b> Configurações → Apagar meus dados. As cópias automáticas somem ao remover o app ou limpar os dados do site.<br /><b>Apagar da nuvem:</b> Menu → Minha conta → Privacidade e exclusão. A conta e os dados são excluídos.</p>
    <p>Outras dúvidas: escreva em <a href="https://github.com/roberiobc/roberiobc.github.io/issues" target="_blank" rel="noopener">github.com, na área de mensagens do projeto</a> (pede uma conta gratuita do GitHub e a mensagem é pública).</p></div>
    <div className="acoes"><button className="btn ghost" onClick={() => ir("config")}>Abrir configurações</button></div></section>;
}
