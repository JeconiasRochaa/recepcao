import { Snowflake } from 'lucide-react';
import { LogoSistema } from '@/components/shared/LogoSistema';
import { HOSPITAL_NOME, SETOR_SISTEMA } from '@/lib/constants';
import { useNatal } from '@/natal/Natal';

/** Tela inicial: somente a logo, o nome do hospital e, abaixo, o nome do setor. */
export default function Inicio() {
  const natal = useNatal();
  return (
    <div className="flex min-h-[calc(100vh-9rem)] flex-col items-center justify-center gap-7 text-center">
      <LogoSistema className="w-[min(18.5rem,65vw)]" />
      <div>
        {natal && <span className="nt-selo mb-3"><Snowflake className="h-3 w-3" /> Feliz Natal e Boas Festas</span>}
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{HOSPITAL_NOME}</h1>
        <p className="mt-1.5 text-sm font-medium tracking-[0.28em] text-muted-foreground">{SETOR_SISTEMA}</p>
      </div>
    </div>
  );
}
