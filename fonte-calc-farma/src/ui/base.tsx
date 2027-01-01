// Componentes no padrão shadcn/ui: Radix + Tailwind + variantes, com o código dentro do projeto.
import { cva, type VariantProps } from "class-variance-authority";
import { clsx, type ClassValue } from "clsx";
import { X } from "lucide-react";
import { Dialog as D, Slot, ToggleGroup as TG } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { twMerge } from "tailwind-merge";

export const cn = (...c: ClassValue[]) => twMerge(clsx(c));

const botao = cva("inline-flex items-center justify-center gap-2 rounded-xl font-bold transition-colors disabled:opacity-45 disabled:pointer-events-none select-none [&_svg]:shrink-0", {
  variants: {
    tipo: {
      ouro: "bg-ouro text-[#04163f] hover:bg-[#ffc53a]",
      azul: "bg-azul text-white dark:text-[#04163f] hover:opacity-90",
      borda: "border border-borda bg-cartao text-tinta hover:bg-campo",
      claro: "bg-white/12 text-white hover:bg-white/20",
      limpo: "text-azul hover:bg-azulclaro",
      perigo: "bg-[#b3261e] text-white hover:opacity-90",
    },
    tam: { md: "min-h-12 px-5 text-base", sm: "min-h-11 px-3.5 text-[.95rem]", icone: "size-11" },
  },
  defaultVariants: { tipo: "borda", tam: "md" },
});
export function Button({ className, tipo, tam, asChild, ...p }: ComponentProps<"button"> & VariantProps<typeof botao> & { asChild?: boolean }) {
  const C = asChild ? Slot.Root : "button";
  return <C type={asChild ? undefined : "button"} className={cn(botao({ tipo, tam }), className)} {...p} />;
}

export const Card = ({ className, ...p }: ComponentProps<"section">) => <section className={cn("rounded-2xl bg-cartao border border-linha p-4 @2xl:p-5", className)} {...p} />;
export const Input = ({ className, ...p }: ComponentProps<"input">) => <input className={cn("min-h-12 w-full min-w-0 rounded-xl border border-borda bg-campo px-3.5 text-[1.05rem] text-tinta placeholder:text-suave aria-invalid:border-erro aria-invalid:border-2", className)} {...p} />;

/** Escolha única em botões lado a lado. */
export function Segmento<T extends string>({ valor, mudar, opcoes, rotulo, className }: { valor: T; mudar: (v: T) => void; opcoes: { v: T; t: string }[]; rotulo: string; className?: string }) {
  return <TG.Root type="single" value={valor} onValueChange={v => v && mudar(v as T)} aria-label={rotulo} className={cn("grid auto-cols-fr grid-flow-col rounded-xl bg-campo border border-linha p-1", className)}>
    {opcoes.map(o => <TG.Item key={o.v} value={o.v} className="min-h-11 rounded-lg px-2 font-bold text-suave transition-colors data-[state=on]:bg-azul data-[state=on]:text-white dark:data-[state=on]:text-[#04163f]">{o.t}</TG.Item>)}
  </TG.Root>;
}

export function Dialogo({ aberto, mudar, titulo, descricao, children }: { aberto: boolean; mudar: (v: boolean) => void; titulo: string; descricao?: string; children: ReactNode }) {
  return <D.Root open={aberto} onOpenChange={mudar}><D.Portal>
    <D.Overlay className="fixed inset-0 z-40 bg-[#04163f]/60" />
    <D.Content className="fixed z-50 inset-x-0 bottom-0 max-h-[90dvh] overflow-y-auto rounded-t-3xl bg-cartao p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(92vw,26rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl">
      <div className="flex items-start justify-between gap-3"><D.Title className="text-xl font-extrabold pt-1.5">{titulo}</D.Title>
        <D.Close asChild><Button tam="icone" tipo="limpo" aria-label="Fechar"><X size={22} /></Button></D.Close></div>
      {descricao && <D.Description className="text-suave mt-1">{descricao}</D.Description>}
      <div className="mt-4 grid gap-3">{children}</div>
    </D.Content></D.Portal></D.Root>;
}
