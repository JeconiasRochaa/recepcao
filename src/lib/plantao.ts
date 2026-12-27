import { entradaTs, saidaTs } from './datetime';
import type { Registro, Transferencia } from '@/types';

export interface TransferenciaPaciente extends Transferencia { nomePaciente: string; prontuario?: string }

/** Turnos de 12 h: diurno 07–19, noturno 19–07. Devolve o turno em andamento e o anterior. */
export function turnos(agora = new Date()): { atual: [Date, Date]; anterior: [Date, Date] } {
  const ini = new Date(agora);
  const h = agora.getHours();
  ini.setHours(h >= 7 && h < 19 ? 7 : 19, 0, 0, 0);
  if (h < 7) ini.setDate(ini.getDate() - 1);
  const mais = (d: Date, horas: number) => new Date(d.getTime() + horas * 3_600_000);
  return { atual: [ini, mais(ini, 12)], anterior: [mais(ini, -12), ini] };
}

/** A transferência é gravada em cada registro presente do paciente: aqui cada uma aparece uma vez só. */
export function transferenciasUnicas(lista: Registro[]): TransferenciaPaciente[] {
  const m = new Map<string, TransferenciaPaciente>();
  for (const r of lista) for (const t of r.transferencias ?? []) if (!m.has(t.id)) m.set(t.id, { ...t, nomePaciente: r.nomePaciente, prontuario: r.prontuario });
  return [...m.values()].sort((a, b) => a.ts - b.ts);
}

/** O registro criado por uma troca não conta como entrada nova: a troca já aparece na própria lista. */
const criadoPorTroca = (r: Registro) => (r.observacao ?? '').startsWith('Substituiu:');

export function resumoPlantao(todos: Registro[], inicio: Date, fim: Date) {
  const a = inicio.getTime();
  const b = fim.getTime();
  const dentro = (t: number | null) => t !== null && t >= a && t < b;
  const porEntrada = (x: Registro, y: Registro) => entradaTs(x) - entradaTs(y);
  const porSaida = (x: Registro, y: Registro) => (saidaTs(x) ?? 0) - (saidaTs(y) ?? 0);
  return {
    entradas: todos.filter((r) => dentro(entradaTs(r)) && !criadoPorTroca(r)).sort(porEntrada),
    saidas: todos.filter((r) => r.status === 'saiu' && dentro(saidaTs(r))).sort(porSaida),
    trocas: todos.filter((r) => r.status === 'trocado' && dentro(saidaTs(r))).sort(porSaida),
    transferencias: transferenciasUnicas(todos).filter((t) => dentro(t.ts)),
  };
}
