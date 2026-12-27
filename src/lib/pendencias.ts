import { CONFIG, SETORES_SOMENTE_VISITA } from './constants';
import { entradaTs } from './datetime';
import { agruparDuplicados, pendentesPresenca } from './stats';
import type { Registro } from '@/types';

export const AVISAR_VISITA_MIN = 10;

export function pendencias(presentes: Registro[], agora = Date.now()) {
  const duplicados = agruparDuplicados(presentes);
  const semConfirmacao = pendentesPresenca(presentes);
  const setorSoVisita = presentes.filter((r) => r.status === 'presente' && r.tipo === 'acompanhante' && SETORES_SOMENTE_VISITA.includes(r.setor));
  const visitas = presentes.filter((r) => r.status === 'presente' && r.tipo === 'visita' && r.duracaoVisita && entradaTs(r) + r.duracaoVisita * 60_000 - agora <= AVISAR_VISITA_MIN * 60_000);
  return { duplicados, semConfirmacao, setorSoVisita, visitas, total: duplicados.length + semConfirmacao.length + setorSoVisita.length + visitas.length };
}

export const textoSemConfirmacao = `${CONFIG.DIAS_ALERTA_PRESENCA}+ dias sem confirmação de presença`;
