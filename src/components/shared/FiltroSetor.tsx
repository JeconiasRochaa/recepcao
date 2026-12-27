import { cn } from '@/lib/utils';

/** Filtro rápido por setor, com contadores. Setores vazios ficam ocultos (menos o que está selecionado). */
export function FiltroSetor({ setores, total, valor, onChange }: { setores: { setor: string; qtd: number }[]; total: number; valor: string; onChange: (s: string) => void }) {
  const botao = (ativo: boolean, rotulo: string, qtd: number, alvo: string) => (
    <button key={rotulo} type="button" aria-pressed={ativo} onClick={() => onChange(alvo)}
      className={cn('inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors', ativo ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted')}>
      {rotulo}<span className={cn('tabular rounded-full px-1.5 text-xs font-bold', ativo ? 'bg-white/25' : 'bg-primary-soft text-primary')}>{qtd}</span>
    </button>
  );
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por setor">
      {botao(!valor, 'Todos', total, '')}
      {setores.filter((s) => s.qtd > 0 || s.setor === valor).map((s) => botao(valor === s.setor, s.setor, s.qtd, valor === s.setor ? '' : s.setor))}
    </div>
  );
}
