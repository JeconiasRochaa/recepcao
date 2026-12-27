import { useMemo, useState } from 'react';
import { ArrowRightLeft, History, LogOut, Repeat, Search } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/table';
import { Tip } from '@/components/ui/tooltip';
import { TipoBadge } from '@/components/shared/Badges';
import { FiltroSetor } from '@/components/shared/FiltroSetor';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useDialogs } from '@/features/DialogsProvider';
import { criarChaveador } from '@/lib/paciente';
import { podeFazer } from '@/lib/permissions';
import { SETORES } from '@/lib/constants';
import { normalizar } from '@/lib/text';
import type { Registro } from '@/types';

/** Mapa de quem está no hospital: setor → leito → paciente → acompanhante e visitantes. */
export default function Mapa() {
  const { presentes, presentesPronto } = useData();
  const { perfil } = useAuth();
  const dlg = useDialogs();
  const [setor, setSetor] = useState('');
  const [q, setQ] = useState('');
  const registrar = podeFazer(perfil?.cargo, 'registrar');
  const transferir = podeFazer(perfil?.cargo, 'transferir');

  const grupos = useMemo(() => {
    const chave = criarChaveador(presentes);
    const m = new Map<string, Registro[]>();
    for (const r of presentes) {
      const k = `${r.setor}|${chave(r)}|${normalizar(r.leito)}`;
      const g = m.get(k);
      if (g) g.push(r); else m.set(k, [r]);
    }
    const t = normalizar(q);
    return [...m.values()]
      .filter((g) => !t || g.some((r) => [r.nomePaciente, r.prontuario, r.nomeAcompanhante, r.leito].some((c) => normalizar(c).includes(t))))
      .sort((a, b) => (a[0].leito ?? '').localeCompare(b[0].leito ?? '', 'pt-BR', { numeric: true }));
  }, [presentes, q]);

  // Setores conhecidos na ordem padrão; um setor antigo fora da lista não some
  const setores = useMemo(() => [...SETORES, ...new Set(presentes.map((r) => r.setor).filter((s) => !(SETORES as readonly string[]).includes(s)))], [presentes]);
  const contagem = (s: string) => grupos.filter((g) => g[0].setor === s).length;
  const visiveis = setores.filter((s) => (setor ? s === setor : contagem(s) > 0));

  return (
    <>
      <PageHeader titulo="Mapa por setor" descricao="Pacientes com acompanhante ou visita agora, por setor e leito" />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <FiltroSetor setores={setores.map((s) => ({ setor: s, qtd: contagem(s) }))} total={grupos.length} valor={setor} onChange={setSetor} />
        <div className="relative ml-auto w-full sm:w-80"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Paciente, prontuário, leito…" aria-label="Buscar no mapa" /></div>
      </div>

      {!presentesPronto ? <Skeleton className="h-72 w-full" /> : visiveis.every((s) => !contagem(s)) ? (
        <Card><EmptyState titulo="Nenhum paciente" descricao={q || setor ? 'Nada encontrado com esse filtro.' : 'Não há acompanhantes nem visitantes presentes.'} /></Card>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {visiveis.map((s) => (
            <Card key={s} className="overflow-hidden">
              <div className="flex items-center justify-between bg-primary px-4 py-2.5 text-primary-foreground">
                <h2 className="text-[15px] font-bold">{s}</h2>
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold">{contagem(s)} paciente{contagem(s) === 1 ? '' : 's'}</span>
              </div>
              <ul className="divide-y">
                {grupos.filter((g) => g[0].setor === s).map((g) => {
                  const p = g.find((r) => r.tipo === 'acompanhante') ?? g[0];
                  return (
                    <li key={g[0].id} className="flex gap-3 px-4 py-3">
                      <span className="flex h-11 min-w-11 items-center justify-center rounded-lg bg-primary-soft px-2 text-base font-bold text-primary" title="Leito">{p.leito || '—'}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start gap-1">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[15px] font-semibold">{p.nomePaciente}</p>
                            <p className="text-xs text-muted-foreground">{p.prontuario ? `Prontuário ${p.prontuario}` : 'Sem prontuário'}</p>
                          </div>
                          {transferir && <Tip texto="Transferir setor/leito"><Button variant="ghost" size="icon" aria-label={`Transferir ${p.nomePaciente}`} onClick={() => dlg.transferir(p.id)}><ArrowRightLeft className="h-4 w-4" /></Button></Tip>}
                          {registrar && <Tip texto="Linha do tempo"><Button variant="ghost" size="icon" aria-label={`Linha do tempo de ${p.nomePaciente}`} onClick={() => dlg.historicoPaciente(p)}><History className="h-4 w-4" /></Button></Tip>}
                        </div>
                        {g.map((r) => (
                          <div key={r.id} className="mt-1.5 flex items-center gap-2 border-t pt-1.5 text-[13px]">
                            <TipoBadge tipo={r.tipo} />
                            <span className="min-w-0 flex-1 truncate">{r.nomeAcompanhante}</span>
                            {registrar && r.tipo === 'acompanhante' && <Tip texto="Trocar acompanhante"><Button variant="ghost" size="icon" aria-label={`Trocar ${r.nomeAcompanhante}`} onClick={() => dlg.troca(r.id)}><Repeat className="h-4 w-4" /></Button></Tip>}
                            {registrar && <Tip texto="Registrar saída"><Button variant="ghost" size="icon" aria-label={`Saída de ${r.nomeAcompanhante}`} onClick={() => dlg.saida(r.id)}><LogOut className="h-4 w-4" /></Button></Tip>}
                          </div>
                        ))}
                      </div>
                    </li>
                  );
                })}
                {!contagem(s) && <li className="px-4 py-6 text-center text-sm text-muted-foreground">Ninguém neste setor.</li>}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
