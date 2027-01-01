import { Droplets, FlaskConical, Pill, SprayCan, Syringe } from "lucide-react";
import type { Forma } from "./nucleo";

const Sup = ({ size = 24, className }: { size?: number; className?: string }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"><path d="M7 21V11c0-4 2.500-8 5-8s5 4 5 8v10z" /><path d="M7 16h10" /></svg>;
const mapa = { cp: Pill, gts: Droplets, liq: FlaskConical, sup: Sup, inj: Syringe, jato: SprayCan };
export const Icone = ({ forma, size = 24, className }: { forma: Forma; size?: number; className?: string }) => { const I = mapa[forma]; return <I size={size} className={className} aria-hidden="true" />; };
