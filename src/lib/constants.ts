import type { Cargo } from '@/types';

export const HOSPITAL_NOME = 'Hospital Regional de Palmeira dos Índios';
export const SISTEMA_NOME = 'Controle de Recepção';
export const SETOR_SISTEMA = 'Recepção';
export const VERSAO = 'v6.0';

export const CARGOS: Cargo[] = ['Administrador', 'Supervisor', 'Recepcionista', 'Serviço Social', 'Nutrição', 'NIR', 'Secretaria Hospitalar'];

export const PARENTESCOS = [
  'Filho(a)', 'Pai/Mãe', 'Cônjuge', 'Irmão/Irmã', 'Neto(a)', 'Sobrinho(a)', 'Amigo(a)', 'Cuidador(a)', 'Outro',
] as const;

export const SETORES = [
  'Oncologia I', 'Oncologia II', 'UTI I', 'UTI II', 'Clínica Médica I', 'Clínica Médica II',
  'Clínica Cirúrgica', 'Pediatria', 'Saúde Mental',
] as const;

/** Setores onde só é permitida visita (não pode ter acompanhante fixo). */
export const SETORES_SOMENTE_VISITA: readonly string[] = ['UTI I', 'UTI II'];
export const SETORES_ACOMPANHANTE = SETORES.filter((s) => !SETORES_SOMENTE_VISITA.includes(s));

export const MOTIVOS_SAIDA = ['Alta do paciente', 'Desistência', 'Outro'] as const;

export const CONFIG = {
  /** Encerra a sessão após este tempo sem interação. */
  SESSION_TIMEOUT_MS: 30 * 60 * 1000,
  /** Duração máxima de uma sessão, mesmo com uso contínuo (obriga um novo login). */
  SESSION_MAX_MS: (Number(import.meta.env.VITE_SESSION_HOURS) > 0 ? Number(import.meta.env.VITE_SESSION_HOURS) : 12) * 3_600_000,
  /** Aviso (contagem regressiva) antes de encerrar. */
  SESSION_WARNING_MS: 60 * 1000,
  /** Dias sem confirmação de presença até o acompanhante ser sinalizado. */
  DIAS_ALERTA_PRESENCA: 2,
  /** Duração fixa das visitas (minutos). */
  DURACAO_VISITA_MIN: 60,
  RETENCAO_REGISTROS_DIAS_PADRAO: 60,
  RETENCAO_LOGS_DIAS_PADRAO: 180,
  /** Mínimo de dias que as regras do banco exigem antes de permitir apagar um log. */
  RETENCAO_LOGS_DIAS_MIN: 30,
  SENHA_MIN: 10,
} as const;
