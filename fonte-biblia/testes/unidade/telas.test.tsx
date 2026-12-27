import { beforeAll, expect, it } from "vitest"; import { render, screen, waitFor, within } from "@testing-library/react"; import userEvent from "@testing-library/user-event";
import { carregarBase } from "../../src/biblia.js"; import Ler from "../../src/Ler.jsx"; import Estudos from "../../src/Estudos"; import { AplicacaoPratica, Referencias } from "../../src/EstudoExtras"; import { NovoPlano } from "../../src/PlanoExtras"; import Pacotes from "../../src/Pacotes";
import { est, prefs } from "../../src/estado.js";
beforeAll(async () => { await carregarBase(); Object.assign(prefs, { b: 18, c: 23, versao: "TB" }); });
it("troca pontual muda só o versículo tocado e volta ao sair", async () => {
  const u = userEvent.setup(), { container } = render(<Ler op={{}} seq={1} />); await waitFor(() => expect(container.querySelectorAll(".v").length).toBe(6)); const v = (n: number) => container.querySelector<HTMLElement>(`[data-v="${n}"]`)!, orig = v(2).textContent;
  await u.click(v(1)); await u.click(within(v(1)).getByText(/Ler em outra versão/)); await u.click(within(v(1)).getByText("BDL")); await waitFor(() => expect(v(1).querySelector(".tag-ver")?.textContent).toBe("BDL"));
  expect(v(2).textContent).toBe(orig); expect(prefs.versao).toBe("TB"); await u.click(v(2)); expect(container.querySelector(".tag-ver")).toBeNull();
});
it("estudos: procura e mostra as passagens", async () => { const u = userEvent.setup(); render(<Estudos op={{}} />); await u.click(await screen.findByText("Dicionário")); await u.type(screen.getByLabelText("Procurar nos estudos"), "pascoa"); expect(screen.getByText("Páscoa")).toBeTruthy(); });
it("referências cruzadas trazem o texto da versão", async () => { render(<Referencias b={42} c={3} v={16} ver="TB" />); await waitFor(() => expect(screen.getAllByRole("listitem").length).toBeGreaterThan(3)); });
it("aplicação salva sozinha", async () => { const u = userEvent.setup(); render(<AplicacaoPratica k="0.1.1" />); await u.type(screen.getByLabelText("Minha aplicação"), "orar mais"); await waitFor(() => expect((est.aplic as Record<string, { x: string }>)["0.1.1"]?.x).toBe("orar mais")); });
it("plano próprio só libera com livro escolhido", async () => { const u = userEvent.setup(); render(<NovoPlano pronto={() => {}} />); const b = screen.getByText("Criar e começar hoje") as HTMLButtonElement; expect(b.disabled).toBe(true); await u.click(screen.getByText("Rute")); expect(screen.getByText(/São 4 capítulos/)).toBeTruthy(); });
it("versões protegidas aparecem como indisponíveis", () => { render(<Pacotes />); expect(screen.getAllByText("indisponível")).toHaveLength(7); });
