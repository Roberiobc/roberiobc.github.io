import { Download } from "lucide-react";
import { Convite } from "../Convite";
import { useLoja } from "../loja";
import { Button, Card, Segmento } from "../ui/base";

const Item = ({ t, children }: { t: string; children: React.ReactNode }) => <div><h3 className="font-bold">{t}</h3><p className="text-suave">{children}</p></div>;
export default function Mais() {
  const tema = useLoja(s => s.tema), porTema = useLoja(s => s.porTema), inst = window.RBCInstalar;
  return <section className="mx-auto grid max-w-3xl content-start gap-4" aria-label="Mais">
    <h1 className="flex min-h-11 items-center text-xl font-extrabold">Ajustes e ajuda</h1>
    {inst && !inst.instalado() && <Card className="grid gap-3"><h2 className="text-lg font-extrabold">Use como aplicativo</h2><p className="text-suave">Abre pelo ícone e funciona sem internet.</p><Button tipo="ouro" data-baixar="" onClick={() => inst.instalar()}><Download size={20} /> {inst.rotulo}</Button></Card>}
    <Card className="grid gap-3"><h2 className="text-lg font-extrabold">Aparência</h2><Segmento rotulo="Aparência" valor={tema} mudar={porTema} opcoes={[{ v: "sistema", t: "Automática" }, { v: "claro", t: "Clara" }, { v: "escuro", t: "Escura" }]} /></Card>
    <Card className="grid gap-4"><h2 className="text-lg font-extrabold">Como o cálculo funciona</h2>
      <Item t="Arredonda sempre para cima">Se a conta dá 1,05 frasco, o paciente precisa de 2 para terminar o tratamento.</Item>
      <Item t="Gotas">Divide o total de gotas pelas gotas por mL que você informar. Esse número está na bula e muda entre produtos.</Item>
      <Item t="Validade depois de aberto">Se o frasco vence antes de acabar, o app soma os frascos necessários.</Item>
      <Item t="Uso semanal">Conta cada semana iniciada. Para 30 dias, uma vez por semana, são 5 doses.</Item></Card>
    <Card className="grid gap-4"><h2 className="text-lg font-extrabold">Antes de dispensar</h2>
      <Item t="Antibióticos">Sem embalagem na quantidade exata, a Anvisa orienta preferir a quantidade superior mais próxima, para completar o tratamento. <a className="font-bold text-azul underline" href="https://site.cff.org.br/noticia/Noticias-gerais/10/06/2025/dispensacao-de-medicamentos-controlados-cumprimento-das-normativas-vigentes" target="_blank" rel="noopener noreferrer">Ver no Conselho Federal de Farmácia</a></Item>
      <Item t="Controlados">Têm limite próprio de quantidade por receita. O app não verifica esse limite.</Item>
      <Item t="O app não indica dose">Ele faz a conta com o que está na receita. A conferência final é do farmacêutico.</Item></Card>
    <Card className="grid gap-4"><h2 className="text-lg font-extrabold">Seus dados</h2>
      <p className="text-suave">Histórico e produtos ficam só neste aparelho. Nada do que você digita é enviado. Limpar os dados do navegador apaga tudo. Ao instalar, o app soma 1 ao contador público da página RBC.</p></Card>
    <Card className="hidden gap-2 lg:grid"><h2 className="text-lg font-extrabold">Atalhos do teclado</h2><dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5">{[["Alt + 1 a 4", "Trocar de tela"], ["Alt + N", "Novo cálculo"], ["Ctrl + Enter", "Guardar no histórico"]].map(([a, b]) => <div key={a} className="contents"><dt className="font-bold">{a}</dt><dd className="text-suave">{b}</dd></div>)}</dl></Card>
    <Convite />
    <p className="text-center text-suave">RBC_Calc Farma 1.0 · RBC Gestão Inteligente</p>
  </section>;
}
