import { useEffect, useMemo, useState } from 'react';
import { ArrowRightLeft, DoorClosed, DoorOpen, FileDown, Repeat } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { PageHeader, StatCard } from '@/components/ui/page';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/form';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/AuthContext';
import { useHistoricoCompleto } from '@/context/DataContext';
import { useDialogs } from '@/features/DialogsProvider';
import { dataHoje, exibirDataHora, formatarDataHoraTs, horaAgora } from '@/lib/datetime';
import { pendencias } from '@/lib/pendencias';
import { resumoPlantao, turnos } from '@/lib/plantao';
import { registrarLog } from '@/services/logs';
import { cn } from '@/lib/utils';
import type { Registro } from '@/types';

const p2 = (n: number) => String(n).padStart(2, '0');
const paraCampo = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
const legivel = (d: Date) => `${dataHoje(d).replaceAll('-', '/')} ${horaAgora(d).slice(0, 5)}`;

interface Linha { id: string; quando: string; titulo: string; detalhe: string; paciente: { nomePaciente: string; prontuario?: string } }

function Lista({ titulo, linhas }: { titulo: string; linhas: Linha[] }) {
  const dlg = useDialogs();
  return (
    <Card>
      <CardHeader title={`${titulo} (${linhas.length})`} />
      {!linhas.length ? <p className="px-5 py-6 text-center text-sm text-muted-foreground">Nada no período.</p> : (
        <ul className="max-h-80 divide-y overflow-y-auto">
          {linhas.map((l) => (
            <li key={l.id}>
              <button type="button" onClick={() => dlg.historicoPaciente(l.paciente)} className="flex w-full gap-3 px-5 py-2.5 text-left hover:bg-muted">
                <span className="tabular w-24 shrink-0 text-xs text-muted-foreground">{l.quando}</span>
                <span className="min-w-0"><span className="block text-sm font-semibold">{l.titulo}</span><span className="block text-xs text-muted-foreground">{l.detalhe}</span></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Passagem de plantão: o que aconteceu no turno e o que fica pendente. */
export default function Plantao() {
  const { todos, presentes, historicoPronto } = useHistoricoCompleto();
  const { perfil } = useAuth();
  const [modo, setModo] = useState<'atual' | 'anterior' | 'outro'>('atual');
  const [agora, setAgora] = useState(Date.now);
  const [de, setDe] = useState(() => paraCampo(turnos().atual[0]));
  const [ate, setAte] = useState(() => paraCampo(new Date()));
  const [observacoes, setObservacoes] = useState('');
  const [gerando, setGerando] = useState(false);
  useEffect(() => { const i = window.setInterval(() => setAgora(Date.now()), 60_000); return () => window.clearInterval(i); }, []);

  const [inicio, fim] = useMemo<[Date, Date]>(() => (modo === 'outro' ? [new Date(de), new Date(ate)] : turnos(new Date(agora))[modo]), [modo, de, ate, agora]);
  const valido = !Number.isNaN(inicio.getTime()) && !Number.isNaN(fim.getTime()) && inicio < fim;
  const resumo = useMemo(() => resumoPlantao(todos, valido ? inicio : new Date(0), valido ? fim : new Date(0)), [todos, inicio, fim, valido]);
  const p = pendencias(presentes, agora);

  const hora = (data?: string | null, h?: string | null) => exibirDataHora(data, h).replace(/\/\d{4}/, '');
  const onde = (r: Registro) => `Paciente: ${r.nomePaciente} · ${r.setor}${r.leito ? ` · Leito ${r.leito}` : ''}`;
  const entradas: Linha[] = resumo.entradas.map((r) => ({ id: r.id, quando: hora(r.dataEntrada, r.horaEntrada), titulo: `${r.nomeAcompanhante}${r.tipo === 'visita' ? ' (visita)' : ''}`, detalhe: onde(r), paciente: r }));
  const saidas: Linha[] = resumo.saidas.map((r) => ({ id: r.id, quando: hora(r.dataSaida, r.horaSaida), titulo: `${r.nomeAcompanhante}${r.tipo === 'visita' ? ' (visita)' : ''}`, detalhe: onde(r), paciente: r }));
  const trocas: Linha[] = resumo.trocas.map((r) => ({ id: r.id, quando: hora(r.dataSaida, r.horaSaida), titulo: `${r.nomeAcompanhante} → ${r.trocas?.[r.trocas.length - 1]?.acompanhanteNovo ?? '—'}`, detalhe: onde(r), paciente: r }));
  const transferencias: Linha[] = resumo.transferencias.map((x) => ({ id: x.id, quando: formatarDataHoraTs(x.ts).replace(/-\d{4}/, '').replaceAll('-', '/'), titulo: x.nomePaciente, detalhe: `${x.deSetor}${x.deLeito ? ` / ${x.deLeito}` : ''} → ${x.paraSetor}${x.paraLeito ? ` / ${x.paraLeito}` : ''} · ${x.por}`, paciente: x }));

  const linhasPendentes = ([['Mais de um acompanhante', p.duplicados.flat()], ['Acompanhante em setor só de visitas', p.setorSoVisita], ['Sem confirmação de presença', p.semConfirmacao]] as const)
    .flatMap(([nome, regs]) => regs.map((r) => [nome, r.nomeAcompanhante, r.nomePaciente, `${r.setor}${r.leito ? ` / ${r.leito}` : ''}`]));

  async function pdf() {
    setGerando(true);
    try {
      const { gerarPdfPlantao } = await import('@/lib/pdf/plantao');
      await gerarPdfPlantao(resumo, { usuario: perfil?.nome ?? '', periodo: `${legivel(inicio)} a ${legivel(fim)}`, observacoes, pendencias: linhasPendentes });
      void registrarLog('exportar', 'Passagem de plantão gerada em PDF.');
      toast.success('PDF gerado.');
    } catch { toast.error('Não foi possível gerar o PDF.'); } finally { setGerando(false); }
  }

  return (
    <>
      <PageHeader titulo="Passagem de plantão" descricao={valido ? `${legivel(inicio)} até ${legivel(fim)}` : 'Escolha um período válido'}
        acoes={<Button onClick={pdf} loading={gerando} disabled={!historicoPronto || !valido}><FileDown className="h-4 w-4" /> Gerar PDF</Button>} />

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="inline-flex rounded-lg border bg-card p-1" role="group" aria-label="Turno">
          {([['atual', 'Turno atual'], ['anterior', 'Turno anterior'], ['outro', 'Outro período']] as const).map(([k, rotulo]) => (
            <button key={k} type="button" aria-pressed={modo === k} onClick={() => setModo(k)} className={cn('rounded-md px-4 py-1.5 text-sm font-medium', modo === k ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>{rotulo}</button>
          ))}
        </div>
        {modo === 'outro' && <>
          <Field label="De">{(id) => <Input id={id} type="datetime-local" value={de} onChange={(e) => setDe(e.target.value)} />}</Field>
          <Field label="Até">{(id) => <Input id={id} type="datetime-local" value={ate} onChange={(e) => setAte(e.target.value)} />}</Field>
        </>}
        <p className="text-xs text-muted-foreground">Turnos: 07h–19h e 19h–07h.</p>
      </div>

      {!historicoPronto ? <Skeleton className="h-72 w-full" /> : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard titulo="Entradas" valor={entradas.length} icone={<DoorOpen className="h-[18px] w-[18px]" />} />
            <StatCard titulo="Saídas" valor={saidas.length} icone={<DoorClosed className="h-[18px] w-[18px]" />} tom="danger" />
            <StatCard titulo="Trocas" valor={trocas.length} icone={<Repeat className="h-[18px] w-[18px]" />} tom="warning" />
            <StatCard titulo="Transferências" valor={transferencias.length} icone={<ArrowRightLeft className="h-[18px] w-[18px]" />} tom="info" />
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <Lista titulo="Entradas" linhas={entradas} />
            <Lista titulo="Saídas" linhas={saidas} />
            <Lista titulo="Trocas" linhas={trocas} />
            <Lista titulo="Transferências" linhas={transferencias} />
          </div>
          <Card>
            <CardHeader title="Para o próximo turno" description={`${linhasPendentes.length} pendência(s) no momento. As observações saem no PDF e não ficam salvas no sistema.`} />
            <CardBody><Textarea rows={4} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} maxLength={1500} placeholder="Recados para quem vai assumir…" aria-label="Observações do plantão" /></CardBody>
          </Card>
        </div>
      )}
    </>
  );
}
