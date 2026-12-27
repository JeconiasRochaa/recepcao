import { useMemo, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ChevronsLeft, ChevronsRight, Search, ShieldCheck, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { podeFazer } from '@/lib/permissions';
import { gruposVisiveis, NAV_INICIO, NAV_TOPO, type NavItem } from '@/lib/nav';
import { normalizar } from '@/lib/text';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { LogoSistema } from '@/components/shared/LogoSistema';
import { pendencias as calcularPendencias } from '@/lib/pendencias';
import { Tip } from '@/components/ui/tooltip';
import { VERSAO } from '@/lib/constants';
import { Gorro, useNatal } from '@/natal/Natal';

/** Logo centralizada no topo do menu: leva ao Início e fecha o que estiver aberto. */
function Logo({ compacto, onClick }: { compacto: boolean; onClick: () => void }) {
  const natal = useNatal();
  return (
    <Link to="/" onClick={onClick} aria-label="Ir para o início" title="Ir para o início"
      className="relative mx-auto flex items-center justify-center rounded-lg p-1.5 transition-opacity hover:opacity-80">
      <LogoSistema simbolo={compacto} className={compacto ? 'h-10 w-11' : 'h-16 w-auto'} />
      {natal && <Gorro />}
    </Link>
  );
}

function Item({ item, compacto, onNavigate, contador }: { item: NavItem; compacto: boolean; onNavigate: () => void; contador?: number }) {
  const Icone = item.icone;
  const link = (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] font-medium transition-colors',
          isActive
            ? 'bg-sidebar-accent font-semibold text-primary before:absolute before:-left-3 before:top-1.5 before:h-[calc(100%-12px)] before:w-1 before:rounded-r-full before:bg-primary'
            : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-primary',
          compacto && 'justify-center px-0',
        )
      }
    >
      <Icone className="h-[18px] w-[18px] shrink-0" aria-hidden />
      {!compacto && <span className="flex-1 truncate">{item.rotulo}</span>}
      {!!contador && contador > 0 && (
        <span
          className={cn('flex h-5 min-w-5 items-center justify-center rounded-full bg-warning-soft px-1.5 text-[11px] font-bold text-warning', compacto && 'absolute -right-0.5 -top-0.5 h-4 min-w-4 px-1 text-[10px]')}
          aria-label={`${contador} pendências`}
        >
          {contador > 99 ? '99+' : contador}
        </span>
      )}
    </NavLink>
  );
  return compacto ? <Tip texto={item.rotulo} lado="right">{link}</Tip> : link;
}

const Titulo = ({ children }: { children: string }) => (
  <p className="mb-1 mt-4 px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-primary">{children}</p>
);

export function Sidebar({ aberta, onFechar, recolhida, onRecolher, onInicio }: { aberta: boolean; onFechar: () => void; recolhida: boolean; onRecolher: () => void; onInicio: () => void }) {
  const { perfil } = useAuth();
  const { presentes } = useData();
  const nav = useNavigate();
  const [busca, setBusca] = useState('');
  const grupos = useMemo(() => gruposVisiveis(perfil?.cargo), [perfil?.cargo]);
  const pendencias = useMemo(() => calcularPendencias(presentes).total, [presentes]);
  const podeRegistrar = podeFazer(perfil?.cargo, 'registrar');
  const compacto = recolhida && !aberta; // na gaveta (celular) o menu é sempre expandido

  const termo = normalizar(busca);
  const achados = termo
    ? [NAV_INICIO, ...(podeRegistrar ? [NAV_TOPO] : []), ...grupos.flatMap((g) => g.itens)].filter((i) => normalizar(i.rotulo).includes(termo))
    : [];
  const navegou = () => { setBusca(''); onFechar(); };
  const voltarAoInicio = () => { setBusca(''); onInicio(); };

  return (
    <>
      {aberta && <div className="fixed inset-0 z-30 animate-fade-in bg-slate-950/50 backdrop-blur-[2px] lg:hidden" onClick={onFechar} aria-hidden />}
      <aside
        aria-label="Navegação principal"
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width,transform] duration-200 lg:static lg:translate-x-0',
          aberta ? 'translate-x-0' : '-translate-x-full',
          compacto ? 'w-[76px]' : 'w-[17rem]',
        )}
      >
        <div className="relative flex h-24 shrink-0 items-center justify-center border-b border-sidebar-border px-4">
          <Logo compacto={compacto} onClick={voltarAoInicio} />
          <button onClick={onFechar} className="absolute right-2 top-2 rounded-md p-1.5 text-sidebar-muted hover:bg-sidebar-accent hover:text-primary lg:hidden" aria-label="Fechar menu"><X className="h-5 w-5" /></button>
        </div>

        {!compacto && (
          <div className="px-4 pt-3">
            <label className="relative block">
              <span className="sr-only">Buscar no menu</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sidebar-muted" aria-hidden />
              <input
                value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar no menu…"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setBusca('');
                  if (e.key === 'Enter' && achados[0]) { nav(achados[0].to); navegou(); }
                }}
                className="h-9 w-full rounded-lg border border-sidebar-border bg-background pl-9 pr-3 text-[13px] outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </label>
          </div>
        )}

        <nav className="sidebar-scroll flex-1 overflow-y-auto px-4 pb-4 pt-2">
          {termo && !compacto ? (
            <div className="mt-2 space-y-0.5">
              {achados.length ? achados.map((i) => <Item key={i.to} item={i} compacto={false} onNavigate={navegou} />)
                : <p className="px-3 py-6 text-center text-xs text-sidebar-muted">Nenhuma opção encontrada.</p>}
            </div>
          ) : (
            <>
              <div className="mt-2 space-y-0.5">
                <Item item={NAV_INICIO} compacto={compacto} onNavigate={onFechar} />
                {podeRegistrar && <Item item={NAV_TOPO} compacto={compacto} onNavigate={onFechar} contador={pendencias} />}
              </div>
              {grupos.map((g) => (
                <section key={g.id} aria-label={g.rotulo} className={compacto ? 'my-2 space-y-0.5 border-t border-sidebar-border pt-2' : undefined}>
                  {!compacto && <Titulo>{g.rotulo}</Titulo>}
                  <div className="space-y-0.5">
                    {g.itens.map((i) => <Item key={i.to} item={i} compacto={compacto} onNavigate={onFechar} contador={i.to === '/pendencias' ? pendencias : undefined} />)}
                  </div>
                </section>
              ))}
            </>
          )}
        </nav>

        <div className={cn('border-t border-sidebar-border p-3', compacto && 'flex flex-col items-center')}>
          {!compacto && (
            <p className="mb-2 flex items-start gap-1.5 px-1 text-[11px] leading-snug text-sidebar-muted">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden />
              <span>Ambiente seguro · acessos auditados<span className="block opacity-80">HRPI · {VERSAO} · LGPD</span></span>
            </p>
          )}
          <button
            onClick={onRecolher}
            className="hidden w-full items-center justify-center gap-2 rounded-md py-2 text-xs font-medium text-sidebar-muted transition-colors hover:bg-sidebar-accent hover:text-primary lg:flex"
            aria-label={recolhida ? 'Expandir menu' : 'Recolher menu'}
          >
            {recolhida ? <ChevronsRight className="h-4 w-4" /> : <><ChevronsLeft className="h-4 w-4" /> Recolher menu</>}
          </button>
        </div>
      </aside>
    </>
  );
}
