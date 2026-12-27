import { useEffect, useState } from 'react';
import { ArrowRightLeft, CheckCheck, CircleCheck, CopyX, LogOut, Repeat, Timer, TriangleAlert, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardHeader } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/table';
import { TipoBadge } from '@/components/shared/Badges';
import { useData } from '@/context/DataContext';
import { useDialogs } from '@/features/DialogsProvider';
import { entradaTs, exibirDataHora, formatarDuracao } from '@/lib/datetime';
import { pendencias, textoSemConfirmacao } from '@/lib/pendencias';
import { confirmarPresencas } from '@/services/registros';
import type { Registro } from '@/types';

function Secao({ titulo, descricao, icone: Icone, regs, acoes, extra }: { titulo: string; descricao: string; icone: LucideIcon; regs: Registro[]; acoes: (r: Registro) => React.ReactNode; extra?: (r: Registro) => React.ReactNode }) {
  if (!regs.length) return null;
  return (
    <Card>
      <CardHeader title={`${titulo} (${regs.length})`} description={descricao} icon={<Icone className="h-[18px] w-[18px]" />} />
      <ul className="divide-y">
        {regs.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
            <TipoBadge tipo={r.tipo} />
            <div className="min-w-[220px] flex-1">
              <p className="text-sm font-semibold">{r.nomeAcompanhante}</p>
              <p className="text-xs text-muted-foreground">Paciente: {r.nomePaciente}{r.prontuario ? ` (pront. ${r.prontuario})` : ''} · {r.setor}{r.leito ? ` · Leito ${r.leito}` : ''} · desde {exibirDataHora(r.dataEntrada, r.horaEntrada)}</p>
            </div>
            {extra?.(r)}
            <div className="flex flex-wrap gap-1.5">{acoes(r)}</div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Central de pendências: cada registro que precisa de atenção, com a ação ao lado. */
export default function Pendencias() {
  const { presentes, presentesPronto } = useData();
  const dlg = useDialogs();
  const [agora, setAgora] = useState(Date.now);
  useEffect(() => { const i = window.setInterval(() => setAgora(Date.now()), 30_000); return () => window.clearInterval(i); }, []);
  const p = pendencias(presentes, agora);

  const saida = (r: Registro) => <Button size="sm" variant="soft" onClick={() => dlg.saida(r.id)}><LogOut className="h-3.5 w-3.5" /> Saída</Button>;
  const trocar = (r: Registro) => <Button size="sm" variant="outline" onClick={() => dlg.troca(r.id)}><Repeat className="h-3.5 w-3.5" /> Trocar</Button>;
  const confirmarPresenca = (r: Registro) => (
    <Button size="sm" variant="outline" onClick={() => confirmarPresencas([r.id]).then(() => toast.success('Presença confirmada.'), () => toast.error('Erro ao confirmar.'))}><CheckCheck className="h-3.5 w-3.5" /> Está presente</Button>
  );

  return (
    <>
      <PageHeader titulo="Central de pendências" descricao="O que precisa de atenção agora" />
      {!presentesPronto ? <Skeleton className="h-64 w-full" /> : p.total === 0 ? (
        <Card><EmptyState icone={<CircleCheck className="h-5 w-5 text-success" />} titulo="Nenhuma pendência" descricao="Tudo em ordem no momento." /></Card>
      ) : (
        <div className="space-y-4">
          <Secao titulo="Paciente com mais de um acompanhante" descricao="Dê saída em quem não está mais no hospital." icone={CopyX} regs={p.duplicados.flat()} acoes={saida} />
          <Secao titulo="Acompanhante em setor só de visitas" descricao="Paciente transferido para UTI: encerre o acompanhante." icone={ArrowRightLeft} regs={p.setorSoVisita} acoes={saida} />
          <Secao titulo="Presença sem confirmação" descricao={`Acompanhantes há ${textoSemConfirmacao}.`} icone={TriangleAlert} regs={p.semConfirmacao} acoes={(r) => <>{confirmarPresenca(r)}{trocar(r)}{saida(r)}</>} />
          <Secao titulo="Visitas terminando" descricao="A saída é automática no fim do tempo." icone={Timer} regs={p.visitas} acoes={saida}
            extra={(r) => <span className="text-xs font-semibold text-visit">{formatarDuracao(Math.max(0, entradaTs(r) + (r.duracaoVisita ?? 0) * 60_000 - agora))} restantes</span>} />
        </div>
      )}
    </>
  );
}
