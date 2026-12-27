import { describe, expect, it } from 'vitest';
import { criarChaveador, mesmoPaciente } from './paciente';
import { resumoPlantao, turnos } from './plantao';
import type { Registro } from '@/types';

describe('identificação do paciente', () => {
  it('prontuários diferentes separam homônimos; sem prontuário vale o nome', () => {
    expect(mesmoPaciente({ nomePaciente: 'José', prontuario: '1' }, { nomePaciente: 'José', prontuario: '2' })).toBe(false);
    expect(mesmoPaciente({ nomePaciente: 'José', prontuario: '00-1' }, { nomePaciente: 'Jose S.', prontuario: '001' })).toBe(true);
    expect(mesmoPaciente({ nomePaciente: 'José' }, { nomePaciente: 'jose', prontuario: '1' })).toBe(true);
  });
  it('registro sem prontuário só se une quando o nome tem um único número', () => {
    const um = criarChaveador([{ nomePaciente: 'Ana', prontuario: '7' }]);
    expect(um({ nomePaciente: 'ana' })).toBe('p:7');
    const dois = criarChaveador([{ nomePaciente: 'Ana', prontuario: '7' }, { nomePaciente: 'Ana', prontuario: '8' }]);
    expect(dois({ nomePaciente: 'ana' })).toBe('n:ana');
  });
});

describe('passagem de plantão', () => {
  it('turno noturno começa no dia anterior antes das 7h', () => {
    const { atual } = turnos(new Date(2026, 11, 27, 6, 0));
    expect([atual[0].getDate(), atual[0].getHours(), atual[1].getHours()]).toEqual([26, 19, 7]);
  });
  it('a troca não conta como entrada nova e a transferência aparece uma vez', () => {
    const t = new Date(2026, 11, 27, 8).getTime();
    const tr = [{ id: 't1', ts: t, deSetor: 'A', deLeito: '1', paraSetor: 'B', paraLeito: '2', usuario: 'x' }];
    const base = { nomePaciente: 'Ana', dataEntrada: '27-12-2026', horaEntrada: '08:00:00', entradaTs: t, transferencias: tr };
    const r = resumoPlantao([
      { ...base, id: 'a', status: 'presente' },
      { ...base, id: 'b', status: 'presente', observacao: 'Substituiu: Fulano' },
    ] as unknown as Registro[], new Date(t - 3600_000), new Date(t + 3600_000));
    expect(r.entradas.map((x) => x.id)).toEqual(['a']);
    expect(r.transferencias).toHaveLength(1);
  });
});
