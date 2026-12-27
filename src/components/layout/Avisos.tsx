import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { pendencias } from '@/lib/pendencias';

/** Sino do cabeçalho: leva direto aos registros que precisam de atenção. */
export function Avisos() {
  const { presentes } = useData();
  const [agora, setAgora] = useState(Date.now);
  useEffect(() => { const i = window.setInterval(() => setAgora(Date.now()), 30_000); return () => window.clearInterval(i); }, []);
  const { total } = pendencias(presentes, agora);
  return (
    <Link to="/pendencias" title="Central de pendências" aria-label={`Central de pendências (${total})`} className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
      <Bell className="h-4 w-4" />
      {total > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">{total}</span>}
    </Link>
  );
}
