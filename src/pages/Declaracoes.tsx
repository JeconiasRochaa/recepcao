import { useMemo, useState } from 'react';
import { FileText, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form';
import { EmptyState, Table, THead, Td, Th, Tr } from '@/components/ui/table';
import { TableSkeleton } from '@/components/ui/skeleton';
import { StatusBadge, TipoBadge } from '@/components/shared/Badges';
import { useAuth } from '@/context/AuthContext';
import { useHistoricoCompleto } from '@/context/DataContext';
import { exibirDataHora } from '@/lib/datetime';
import { montarDeclaracao } from '@/lib/declaracao';
import { iniciais, normalizar } from '@/lib/text';
import { registrarLog } from '@/services/logs';
import type { Registro } from '@/types';

/** Emissão de declaração de acompanhamento (para apresentar ao empregador/escola). */
export default function Declaracoes() {
  const { perfil } = useAuth();
  const { todos, historicoPronto } = useHistoricoCompleto();
  const [q, setQ] = useState('');
  const [nomePaciente, setNomePaciente] = useState(false);
  const [finalidade, setFinalidade] = useState('');
  const [gerando, setGerando] = useState<string | null>(null);

  const termo = normalizar(q);
  const lista = useMemo(() => {
    if (termo.length < 3) return [];
    return todos.filter((r) => [r.nomeAcompanhante, r.nomePaciente, r.prontuario].some((c) => normalizar(c).includes(termo))).slice(0, 60);
  }, [todos, termo]);

  async function emitir(r: Registro) {
    setGerando(r.id);
    try {
      const { gerarPdfDeclaracao } = await import('@/lib/pdf/declaracao');
      await gerarPdfDeclaracao(montarDeclaracao(r, todos), { emitidoPor: perfil?.nome ?? '', incluirNomePaciente: nomePaciente, finalidade: finalidade.trim().slice(0, 120) || undefined });
      void registrarLog('exportar', `Declaração de acompanhamento emitida (paciente ${iniciais(r.nomePaciente)}).`, r.id);
      toast.success('Declaração gerada.');
    } catch { toast.error('Não foi possível gerar a declaração.'); } finally { setGerando(null); }
  }

  return (
    <>
      <PageHeader titulo="Declarações" descricao="Declaração de acompanhamento ou visita, para apresentar ao empregador ou à escola" icone={<FileText className="h-5 w-5" />} />
      <Card>
        <div className="grid gap-3 border-b p-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome do acompanhante, do paciente ou prontuário (mín. 3 letras)" aria-label="Buscar" autoFocus /></div>
          <Input value={finalidade} onChange={(e) => setFinalidade(e.target.value)} maxLength={120} placeholder="Finalidade (opcional): ex. justificativa de ausência no trabalho" aria-label="Finalidade" />
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-muted-foreground md:col-span-2">
            <input type="checkbox" className="h-4 w-4 accent-[hsl(var(--primary))]" checked={nomePaciente} onChange={(e) => setNomePaciente(e.target.checked)} />
            Mostrar o nome completo do paciente (sem marcar, a declaração traz só as iniciais)
          </label>
        </div>
        {termo.length < 3 ? <EmptyState titulo="Busque uma pessoa" descricao="Digite ao menos 3 letras para localizar o registro de entrada." />
          : !historicoPronto && lista.length === 0 ? <TableSkeleton colunas={6} linhas={6} />
          : lista.length === 0 ? <EmptyState titulo="Nenhum registro encontrado" descricao="Confira a grafia ou tente outro nome." /> : (
            <Table>
              <THead><tr><Th>Tipo</Th><Th>Acompanhante / visitante</Th><Th>Paciente</Th><Th>Setor</Th><Th>Entrada</Th><Th>Situação</Th><Th className="text-right">Ação</Th></tr></THead>
              <tbody>
                {lista.map((r) => (
                  <Tr key={r.id}>
                    <Td><TipoBadge tipo={r.tipo} /></Td>
                    <Td className="font-medium">{r.nomeAcompanhante}<p className="text-xs font-normal text-muted-foreground">{r.parentesco}</p></Td>
                    <Td>{r.nomePaciente}{r.prontuario && <p className="text-xs text-muted-foreground">Pront. {r.prontuario}</p>}</Td>
                    <Td className="whitespace-nowrap">{r.setor}</Td>
                    <Td className="tabular whitespace-nowrap text-[13px]">{exibirDataHora(r.dataEntrada, r.horaEntrada)}</Td>
                    <Td><StatusBadge status={r.status} /></Td>
                    <Td className="text-right"><Button size="sm" variant="soft" loading={gerando === r.id} onClick={() => void emitir(r)}><FileText className="h-4 w-4" /> Gerar PDF</Button></Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
      </Card>
      <p className="mt-3 text-xs text-muted-foreground">A declaração reúne todas as passagens da mesma pessoa pelo mesmo paciente. Não traz documento, telefone nem informação clínica. Cada emissão fica registrada na auditoria.</p>
    </>
  );
}
