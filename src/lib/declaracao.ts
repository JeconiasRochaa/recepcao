import type { Registro } from '@/types';
import { entradaTs, saidaTs } from './datetime';
import { mesmoNome, normalizar } from './text';
import { mesmoPaciente } from './paciente';

export interface Periodo { entrada: string; saida: string | null; setor: string; leito?: string; tipo: Registro['tipo'] }

export interface DadosDeclaracao {
  acompanhante: string;
  parentesco?: string;
  paciente: string;
  prontuario?: string;
  periodos: Periodo[];
  presente: boolean;
}

const mesmaPessoa = (a: Registro, b: Registro) =>
  (!!a.documento && !!b.documento && normalizar(a.documento).replace(/\D/g, '') === normalizar(b.documento).replace(/\D/g, ''))
  || mesmoNome(a.nomeAcompanhante, b.nomeAcompanhante);

/**
 * Reúne todas as passagens da mesma pessoa pelo mesmo paciente (uma pessoa pode sair e voltar), em ordem cronológica.
 * Só consideram-se registros de acompanhante/visita já gravados: nada é inferido.
 */
export function montarDeclaracao(base: Registro, todos: Registro[]): DadosDeclaracao {
  const regs = todos
    .filter((r) => r.id === base.id || (mesmaPessoa(r, base) && mesmoPaciente(r, base)))
    .sort((a, b) => entradaTs(a) - entradaTs(b));
  return {
    acompanhante: base.nomeAcompanhante,
    parentesco: base.parentesco,
    paciente: base.nomePaciente,
    prontuario: base.prontuario,
    presente: regs.some((r) => r.status === 'presente'),
    periodos: regs.map((r) => ({
      entrada: `${r.dataEntrada} ${r.horaEntrada.slice(0, 5)}`,
      saida: r.dataSaida ? `${r.dataSaida} ${(r.horaSaida ?? '').slice(0, 5)}`.trim() : null,
      setor: r.setor, leito: r.leito, tipo: r.tipo,
    })),
  };
}

export { saidaTs };
