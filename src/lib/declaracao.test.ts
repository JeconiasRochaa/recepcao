import { describe, expect, it } from 'vitest';
import { montarDeclaracao } from './declaracao';
import type { Registro } from '@/types';

const r = (o: Partial<Registro>) => ({ id: 'a', tipo: 'acompanhante', nomeAcompanhante: 'Maria Silva', nomePaciente: 'João Souza', setor: 'Pediatria', dataEntrada: '01-12-2026', horaEntrada: '08:00:00', status: 'saiu', dataSaida: '02-12-2026', horaSaida: '10:00:00', ...o }) as Registro;

describe('montarDeclaracao', () => {
  it('reúne as passagens da mesma pessoa pelo mesmo paciente, em ordem', () => {
    const a = r({ id: 'a' });
    const b = r({ id: 'b', dataEntrada: '05-12-2026', dataSaida: '06-12-2026', entradaTs: new Date(2026, 11, 5, 8).getTime() });
    const outra = r({ id: 'c', nomeAcompanhante: 'Carla Dias' });
    const d = montarDeclaracao(a, [b, outra, a]);
    expect(d.periodos).toHaveLength(2);
    expect(d.periodos[0].entrada.startsWith('01-12-2026')).toBe(true);
    expect(d.presente).toBe(false);
  });
  it('indica quando a pessoa ainda está presente', () => {
    const a = r({ status: 'presente', dataSaida: null, horaSaida: null });
    expect(montarDeclaracao(a, [a]).presente).toBe(true);
  });
});
