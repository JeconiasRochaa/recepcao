import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { LogoSistema } from '@/components/shared/LogoSistema';
import { HOSPITAL_NOME } from '@/lib/constants';

/** Tela de abertura. Se a verificação de acesso demorar demais, oferece tentar de novo em vez de ficar "carregando" para sempre. */
export function TelaInicial() {
  const [demorou, setDemorou] = useState(false);
  useEffect(() => { const t = window.setTimeout(() => setDemorou(true), 12_000); return () => window.clearTimeout(t); }, []);
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-brand-deep text-white" role="status" aria-live="polite">
      <LogoSistema sobreEscuro className="w-40 animate-pulse-dot" />
      <p className="text-sm font-semibold tracking-wide">{HOSPITAL_NOME}</p>
      <p className="text-xs text-slate-300">{demorou ? 'Está demorando mais que o normal. Verifique a internet.' : 'Carregando…'}</p>
      {demorou && <button onClick={() => window.location.reload()} className="mt-1 inline-flex items-center gap-2 rounded-md bg-white/15 px-4 py-2 text-sm font-medium hover:bg-white/25"><RefreshCw className="h-4 w-4" /> Tentar novamente</button>}
    </div>
  );
}
