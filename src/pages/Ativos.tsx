import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Soup, History, IdCard, LogOut, Pencil, Search, Trash2, Repeat, ArrowRightLeft, Users, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/form';
import { Badge } from '@/components/ui/badge';
import { Tip } from '@/components/ui/tooltip';
import { useConfirm } from '@/components/ui/confirm';
import { EmptyState, Paginacao, Table, THead, Td, Th, Tr } from '@/components/ui/table';
import { TableSkeleton } from '@/components/ui/skeleton';
import { TipoBadge, Documento } from '@/components/shared/Badges';
import { AlertasPresenca } from '@/components/shared/AlertasPresenca';
import { FiltroSetor } from '@/components/shared/FiltroSetor';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useDialogs } from '@/features/DialogsProvider';
import { CONFIG } from '@/lib/constants';
import { diasDesde, entradaTs, exibirDataHora, formatarDuracao } from '@/lib/datetime';
import { podeFazer } from '@/lib/permissions';
import { agruparDuplicados } from '@/lib/stats';
import { normalizar } from '@/lib/text';
import { confirmarPresencas, excluirRegistro } from '@/services/registros';
import type { Registro } from '@/types';

const POR_PAGINA = 25;

function Situacao({ r, agora }: { r: Registro; agora: number }) {
  if (r.tipo === 'visita' && r.duracaoVisita) {
    const rest = entradaTs(r) + r.duracaoVisita * 60_000 - agora;
    return rest > 0 ? <Badge tone="visit">{formatarDuracao(rest)} restantes</Badge> : <Badge tone="danger">Encerrando…</Badge>;
  }
  const dias = diasDesde(r.ultimaConfirmacao || r.dataEntrada);
  if (dias >= CONFIG.DIAS_ALERTA_PRESENCA)
    return (
      <Tip texto="Confirmar que ainda está no hospital">
        <button onClick={() => confirmarPresencas([r.id]).then(() => toast.success('Presença confirmada.'), () => toast.error('Erro ao confirmar.'))}
          className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-semibold text-warning hover:brightness-95"><TriangleAlert className="h-3 w-3" /> Confirmar ({dias}d)</button>
      </Tip>
    );
  return <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><CheckCircle2 className="h-3.5 w-3.5 text-success" /> OK ({dias === 0 ? 'hoje' : `${dias}d`})</span>;
}

export default function Ativos() {
  const { presentes, presentesPronto } = useData();
  const { perfil } = useAuth();
  const dlg = useDialogs();
  const confirmar = useConfirm();
  const [q, setQ] = useState('');
  const [tipo, setTipo] = useState('');
  const [setor, setSetor] = useState('');
  const [pag, setPag] = useState(0);
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setAgora(Date.now()), 15_000); return () => clearInterval(i); }, []);

  const dupIds = useMemo(() => new Set(agruparDuplicados(presentes).flat().map((r) => r.id)), [presentes]);
  const lista = useMemo(() => {
    const t = normalizar(q);
    return presentes.filter((r) => (!tipo || r.tipo === tipo) && (!t || [r.nomeAcompanhante, r.nomePaciente, r.prontuario, r.leito, r.documento].some((c) => normalizar(c).includes(t))));
  }, [presentes, q, tipo]);
  const setores = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of lista) m.set(r.setor, (m.get(r.setor) ?? 0) + 1);
    if (setor && !m.has(setor)) m.set(setor, 0);
    return [...m].sort((a, b) => a[0].localeCompare(b[0], 'pt-BR')).map(([nome, qtd]) => ({ setor: nome, qtd }));
  }, [lista, setor]);
  const filtrada = setor ? lista.filter((r) => r.setor === setor) : lista;
  useEffect(() => setPag(0), [q, tipo, setor]);
  const pagina = filtrada.slice(pag * POR_PAGINA, (pag + 1) * POR_PAGINA);
  const pode = podeFazer(perfil?.cargo, 'excluirRegistro');

  async function excluir(r: Registro) {
    if (!(await confirmar({ titulo: 'Excluir registro?', descricao: `O registro de ${r.nomeAcompanhante} será removido permanentemente. Prefira registrar a saída quando a pessoa apenas saiu.`, confirmar: 'Excluir', perigo: true }))) return;
    try { await excluirRegistro(r.id); toast.success('Registro excluído.'); } catch { toast.error('Sem permissão para excluir.'); }
  }
  return (
    <>
      <PageHeader titulo="Acompanhantes ativos" descricao="Quem está no hospital agora" icone={<Users className="h-5 w-5" />}
        acoes={<Link to="/nutricao" className="inline-flex h-10 items-center gap-2 rounded-md border bg-card px-4 text-sm font-medium shadow-sm hover:bg-muted"><Soup className="h-4 w-4" /> Lista para nutrição</Link>} />
      <div className="mb-4"><AlertasPresenca /></div>
      <div className="mb-3"><FiltroSetor setores={setores} total={lista.length} valor={setor} onChange={setSetor} /></div>
      <Card>
        <div className="flex flex-wrap gap-3 border-b p-4">
          <div className="relative min-w-[220px] flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar por nome, paciente, leito…" aria-label="Filtrar" /></div>
          <div className="w-40"><Select value={tipo} onChange={(e) => setTipo(e.target.value)} aria-label="Tipo"><option value="">Todos os tipos</option><option value="acompanhante">Acompanhantes</option><option value="visita">Visitas</option></Select></div>
        </div>
        {!presentesPronto ? <TableSkeleton colunas={5} /> : filtrada.length === 0 ? (
          <EmptyState titulo="Nenhum acompanhante ou visitante ativo" descricao={q || tipo || setor ? 'Ajuste os filtros para ver mais resultados.' : 'Quando houver entradas, elas aparecerão aqui em tempo real.'} />
        ) : (
          <>
            <Table>
              <THead><tr><Th>Nome</Th><Th>Paciente</Th><Th>Setor / leito</Th><Th>Entrada / situação</Th><Th className="text-right">Ações</Th></tr></THead>
              <tbody>
                {pagina.map((r) => {
                  const dup = dupIds.has(r.id);
                  return (
                    <Tr key={r.id} className={dup ? 'bg-danger-soft/60' : ''}>
                      <Td className="min-w-[150px]"><button className="text-left font-semibold hover:text-primary" onClick={() => dlg.historicoPessoa(r.id)}>{r.nomeAcompanhante}</button><div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground"><TipoBadge tipo={r.tipo} />{r.parentesco}<Documento valor={r.documento} registroId={r.id} /></div></Td>
                      <Td><button className="text-left font-medium text-primary hover:underline" onClick={() => dlg.historicoPaciente(r)}>{r.nomePaciente}</button>{dup && <Badge tone="danger" className="ml-2">duplicado</Badge>}{r.prontuario && <p className="tabular text-xs text-muted-foreground">Pront. {r.prontuario}</p>}</Td>
                      <Td>{r.setor}{r.leito ? <span className="text-muted-foreground"> · {r.leito}</span> : null}</Td>
                      <Td><p className="tabular mb-1 whitespace-nowrap text-[13px]">{exibirDataHora(r.dataEntrada, r.horaEntrada)}</p><Situacao r={r} agora={agora} /></Td>
                      <Td>
                        <div className="flex flex-col items-end gap-1">
                          <div className="flex gap-1">
                          {r.tipo === 'acompanhante' && <Button size="sm" variant="outline" onClick={() => dlg.troca(r.id)}><Repeat className="h-3.5 w-3.5" /> Trocar</Button>}
                          <Button size="sm" variant="soft" onClick={() => dlg.saida(r.id)}><LogOut className="h-3.5 w-3.5" /> Saída</Button>
                          </div>
                          <div className="flex gap-0.5">
                          <Tip texto="Transferir setor/leito"><Button variant="ghost" size="icon" aria-label="Transferir setor ou leito" onClick={() => dlg.transferir(r.id)}><ArrowRightLeft className="h-4 w-4" /></Button></Tip>
                          <Tip texto="Linha do tempo do paciente"><Button variant="ghost" size="icon" aria-label="Linha do tempo do paciente" onClick={() => dlg.historicoPaciente(r)}><History className="h-4 w-4" /></Button></Tip>
                          <Tip texto="Editar"><Button variant="ghost" size="icon" aria-label="Editar" onClick={() => dlg.editar(r.id)}><Pencil className="h-4 w-4" /></Button></Tip>
                          <Tip texto="Crachá"><Button variant="ghost" size="icon" aria-label="Crachá" onClick={() => dlg.cracha(r.id)}><IdCard className="h-4 w-4" /></Button></Tip>
                          {pode && <Tip texto="Excluir"><Button variant="ghost" size="icon" aria-label="Excluir" className="text-danger hover:bg-danger-soft" onClick={() => excluir(r)}><Trash2 className="h-4 w-4" /></Button></Tip>}
                          </div>
                        </div>
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
            <Paginacao pagina={pag} total={lista.length} porPagina={POR_PAGINA} onChange={setPag} />
          </>
        )}
      </Card>
    </>
  );
}
