import type { Cargo } from '@/types';

export type Capacidade =
  | 'registrar' | 'historico' | 'declaracao' | 'ferramentas' | 'bloqueios' | 'relatorios' | 'exportar' | 'indicadores'
  | 'nutricao' | 'mapa' | 'transferir' | 'usuarios' | 'config' | 'logs' | 'diagnostico' | 'excluirRegistro' | 'privacidadeAdmin';

const GESTOR: Cargo[] = ['Administrador', 'Supervisor'];

/**
 * Capacidades por cargo. É apenas a camada de interface: quem de fato impede o acesso são as regras do banco
 * (`database.rules.json`), que repetem estas mesmas condições.
 */
export function podeFazer(cargo: Cargo | undefined, cap: Capacidade): boolean {
  if (!cargo) return false;
  switch (cap) {
    case 'nutricao':
      return cargo !== 'NIR' && cargo !== 'Secretaria Hospitalar';
    case 'mapa':
    case 'transferir': // recepção, gestão e NIR (Núcleo Interno de Regulação)
      return cargo !== 'Nutrição' && cargo !== 'Secretaria Hospitalar';
    case 'registrar': // recepção: entrada, saída, ativos, painel (Nutrição, NIR e Secretaria só veem as próprias telas)
      return cargo !== 'Nutrição' && cargo !== 'NIR' && cargo !== 'Secretaria Hospitalar';
    case 'historico': // consulta do histórico por paciente
      return cargo !== 'Nutrição' && cargo !== 'NIR';
    case 'declaracao': // declaração de acompanhamento / comparecimento
      return GESTOR.includes(cargo) || cargo === 'Serviço Social' || cargo === 'Secretaria Hospitalar';
    case 'bloqueios':
    case 'relatorios':
    case 'exportar':
    case 'ferramentas':
      return GESTOR.includes(cargo) || cargo === 'Serviço Social';
    case 'indicadores':
    case 'usuarios':
    case 'logs':
    case 'diagnostico':
    case 'excluirRegistro':
      return GESTOR.includes(cargo);
    case 'config':
    case 'privacidadeAdmin':
      return cargo === 'Administrador';
  }
}
