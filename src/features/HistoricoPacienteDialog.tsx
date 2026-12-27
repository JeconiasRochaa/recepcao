import { useMemo, useState } from 'react';
import { FileDown, History, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogBody, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/table';
import type { RefPaciente } from '@/lib/paciente';
import { useHistoricoCompleto } from '@/context/DataContext';
import { useAuth } from '@/context/AuthContext';
import { historicoDoPaciente } from '@/lib/stats';
import { exibirData } from '@/lib/datetime';
import { iniciais } from '@/lib/text';
import { registrarLog } from '@/services/logs';

const tomEvento = { Entrada: 'success', Saída: 'neutral', Troca: 'warning', 'Troca de acompanhante': 'warning', Transferência: 'info' } as const;
const corPonto = { Entrada: 'bg-success', Saída: 'bg-muted-foreground', Troca: 'bg-warning', 'Troca de acompanhante': 'bg-warning', Transferência: 'bg-info' } as const;

export default function HistoricoPacienteDialog({ paciente, onClose }: { paciente: RefPaciente; onClose: () => void }) {
  const { todos, historicoPronto } = useHistoricoCompleto();
  const { perfil } = useAuth();
  const [gerando, setGerando] = useState(false);
  const h = useMemo(() => historicoDoPaciente(todos, paciente), [todos, paciente]);
  const { nomePaciente } = paciente;
  const cronologia = useMemo(() => [...h.eventos].reverse(), [h]);

  async function gerarPdf() {
    setGerando(true);
    try {
      const { gerarPdfHistoricoPacientes } = await import('@/lib/pdf/historicoPaciente');
      await gerarPdfHistoricoPacientes([h], { usuario: perfil?.nome ?? '' });
      void registrarLog('exportar', `PDF de histórico do paciente ${iniciais(nomePaciente)} gerado.`);
      toast.success('PDF do histórico gerado.');
    } catch {
      toast.error('Não foi possível gerar o PDF.');
    } finally { setGerando(false); }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent tamanho="lg" icone={<History className="h-5 w-5" />} titulo={`Linha do tempo de ${nomePaciente}`} descricao={h.prontuario ? `Prontuário ${h.prontuario}` : 'Sem número de prontuário: registros reunidos pelo nome.'}>
        <DialogBody className="space-y-5">
          {!historicoPronto && todos.length === 0 ? (
            <div className="space-y-3" role="status" aria-label="Carregando histórico"><Skeleton className="h-16 w-full" /><Skeleton className="h-64 w-full" /></div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-4">
                {[
                  ['Acompanhantes', h.totalAcompanhantes, 'text-primary'],
                  ['Visitas', h.totalVisitas, 'text-visit'],
                  ['Trocas', h.totalTrocas, 'text-warning'],
                  ['Acomp. diferentes', h.acompanhantesDistintos, ''],
                ].map(([r, v, c]) => (
                  <div key={r as string} className="rounded-lg border bg-muted/40 px-4 py-3">
                    <p className={`tabular text-2xl font-bold ${c}`}>{v}</p>
                    <p className="text-xs text-muted-foreground">{r}</p>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2 rounded-lg border bg-primary-soft/50 px-4 py-3 text-sm">
                <Users className="h-4 w-4 text-primary" aria-hidden />
                {h.atual ? <span>Acompanhado(a) por <strong>{h.atual.nomeAcompanhante}</strong> desde {exibirData(h.atual.dataEntrada)}.</span> : <span className="text-muted-foreground">Sem acompanhante presente no momento.</span>}
              </div>
              {!historicoPronto && <p className="text-xs text-muted-foreground">Carregando o restante do histórico…</p>}
              {cronologia.length === 0 ? <EmptyState titulo="Nenhum evento encontrado" /> : (
                <ol className="ml-2 border-l-2 pl-5">
                  {cronologia.map((e, i) => {
                    const [data, hora] = e.dataHora.split(' ');
                    const novoDia = i === 0 || cronologia[i - 1].dataHora.split(' ')[0] !== data;
                    return (
                      <li key={`${e.registroId}-${i}`} className="relative pb-3">
                        {novoDia && <p className="mb-2 mt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">{exibirData(data)}</p>}
                        <div className="relative flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <span aria-hidden className={`absolute -left-[27px] top-1.5 h-3 w-3 rounded-full ring-4 ring-popover ${corPonto[e.evento]}`} />
                          <span className="tabular w-12 text-sm font-semibold">{(hora ?? '').slice(0, 5)}</span>
                          <Badge tone={tomEvento[e.evento]}>{e.evento}</Badge>
                          {e.tipo !== 'Paciente' && <span className="text-sm font-semibold">{e.pessoa} <span className="font-normal text-muted-foreground">({e.tipo.toLowerCase()})</span></span>}
                        </div>
                        <p className="mt-0.5 pl-[60px] text-[13px] text-muted-foreground">{e.detalhe}</p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Fechar</Button>
          <Button onClick={gerarPdf} loading={gerando} disabled={h.eventos.length === 0}><FileDown className="h-4 w-4" /> Gerar PDF do histórico</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
