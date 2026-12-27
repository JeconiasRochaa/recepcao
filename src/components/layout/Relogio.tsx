import { useEffect, useState } from 'react';

export function Relogio() {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => { const i = window.setInterval(() => setAgora(new Date()), 5_000); return () => window.clearInterval(i); }, []);
  return (
    <div className="hidden text-right leading-tight md:block">
      <p className="tabular text-sm font-bold">{agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</p>
      <p className="text-[11px] text-muted-foreground first-letter:uppercase">{agora.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })}</p>
    </div>
  );
}
