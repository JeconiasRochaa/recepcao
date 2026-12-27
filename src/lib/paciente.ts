import { normalizar } from './text';

/**
 * Identificação do paciente. O número de prontuário é quem distingue pessoas com o mesmo nome;
 * registros sem prontuário (antigos ou não informados) continuam sendo reconhecidos pelo nome.
 */
export interface RefPaciente { nomePaciente: string; prontuario?: string | null }

export const normalizarProntuario = (p?: string | null) => normalizar(p).replace(/[\s./-]/g, '');

export function mesmoPaciente(a: RefPaciente, b: RefPaciente): boolean {
  const pa = normalizarProntuario(a.prontuario);
  const pb = normalizarProntuario(b.prontuario);
  if (pa && pb) return pa === pb;
  return normalizar(a.nomePaciente) === normalizar(b.nomePaciente);
}

/** Devolve a chave de agrupamento. Um registro sem prontuário só é unido a um prontuário se o nome tiver UM único. */
export function criarChaveador(lista: RefPaciente[]): (r: RefPaciente) => string {
  const porNome = new Map<string, Set<string>>();
  for (const r of lista) {
    const p = normalizarProntuario(r.prontuario);
    if (!p) continue;
    const n = normalizar(r.nomePaciente);
    const s = porNome.get(n);
    if (s) s.add(p); else porNome.set(n, new Set([p]));
  }
  return (r) => {
    const p = normalizarProntuario(r.prontuario);
    if (p) return `p:${p}`;
    const n = normalizar(r.nomePaciente);
    if (!n) return '';
    const s = porNome.get(n);
    return s?.size === 1 ? `p:${[...s][0]}` : `n:${n}`;
  };
}
