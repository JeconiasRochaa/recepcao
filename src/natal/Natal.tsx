import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Neve } from './neve';
import { Ceu } from './estrelas';
import { Renas } from './rena';
import './natal.css';

const CHAVE = 'hrpi-natal';

/** Temporada automática: 1º de dezembro a 6 de janeiro. */
export const emTemporada = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);

/**
 * Liga/desliga a decoração. Prioridade: ?fx=on|off|auto na URL (a escolha fica salva neste aparelho; `auto` volta ao automático)
 * → preferência salva → temporada automática.
 */
export function useNatal(): boolean {
  const [sp] = useSearchParams();
  const fx = sp.get('fx');
  useEffect(() => {
    try {
      if (fx === 'on' || fx === 'off') localStorage.setItem(CHAVE, fx);
      else if (fx === 'auto') localStorage.removeItem(CHAVE);
    } catch { /* storage indisponível */ }
  }, [fx]);
  let pref: string | null = fx === 'on' || fx === 'off' ? fx : null;
  if (!pref && fx !== 'auto') { try { pref = localStorage.getItem(CHAVE); } catch { /* */ } }
  return pref === 'on' ? true : pref === 'off' ? false : emTemporada();
}

interface CenaProps {
  /** neve (padrão: sim) */ neve?: boolean;
  /** estrelas cintilantes + estrela cadente */ ceu?: boolean;
  /** cor do floco "r,g,b" — branco em fundo escuro, azul-acinzentado em fundo claro */ cor?: string;
  /** flocos por milhão de px² */ densidade?: number;
  /** se informado, renas correm sobre essa linha (y em px, relativo ao elemento pai) */ chao?: (host: HTMLElement) => number;
  /** dissolve o fim da camada de neve embaixo */ esmaecer?: boolean;
}

/** Camada decorativa (neve, estrelas e renas) que preenche o elemento pai (precisa ser `relative`). Nunca captura cliques. */
export function CenaNatal({ neve = true, ceu = false, cor = '255,255,255', densidade = 150, chao, esmaecer = false }: CenaProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const chaoRef = useRef(chao); chaoRef.current = chao;
  const temRenas = !!chao;
  useEffect(() => {
    const cv = ref.current!; const host = cv.parentElement!; const ctx = cv.getContext('2d')!;
    const reduzido = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const flocos = neve ? new Neve(cor) : null; const estrelas = ceu ? new Ceu() : null; const renas = temRenas && !reduzido ? new Renas() : null;
    let w = 0, h = 0, raf = 0, ultimo = performance.now(), t = 0;
    const pintar = () => {
      ctx.clearRect(0, 0, w, h);
      estrelas?.desenhar(ctx, t); flocos?.desenhar(ctx, 'fundo', .9); renas?.desenhar(ctx); flocos?.desenhar(ctx, 'frente', .55);
    };
    const ajustar = () => {
      w = host.clientWidth; h = host.clientHeight; if (!w || !h) return;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      flocos?.ajustar(w, h, reduzido, reduzido ? Math.min(60, densidade) : densidade);
      estrelas?.ajustar(w, h, 110, .85);
      if (renas) {
        const esc = Math.min(.58, Math.max(.46, (w / 1440) * .6));
        const y = chaoRef.current?.(host) ?? h - 20;
        renas.ajustar(w, h, { chao: Math.min(h - 2, Math.max(60, y)), esc, vel: 190 * (esc / .5), intervalo: [5, 12] });
      }
      if (reduzido) pintar();
    };
    const quadro = (agora: number) => {
      raf = requestAnimationFrame(quadro);
      const dt = Math.min(.05, (agora - ultimo) / 1000); ultimo = agora; t += dt;
      estrelas?.atualizar(dt); flocos?.atualizar(dt, t); renas?.atualizar(dt); pintar();
    };
    ajustar();
    if (!reduzido) raf = requestAnimationFrame(quadro);
    const ro = new ResizeObserver(ajustar); ro.observe(host);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [neve, ceu, cor, densidade, temRenas]);
  return <canvas ref={ref} aria-hidden="true" className={`nt-canvas${esmaecer ? ' nt-esmaecer' : ''}`} />;
}

const CORES = ['#ff5a5f', '#ffd166', '#4fd1c5', '#7ee081', '#b794f6', '#6ea8ff'];

/** Fio de pisca-pisca (SVG). `compacto` = versão baixa, que não invade o conteúdo de cabeçalhos. */
export function Luzes({ compacto = false }: { compacto?: boolean }) {
  const id = useId().replace(/:/g, '');
  const host = useRef<HTMLDivElement>(null);
  const [larg, setLarg] = useState(0);
  useEffect(() => {
    const el = host.current!; setLarg(el.clientWidth);
    const ro = new ResizeObserver(() => setLarg(el.clientWidth)); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const d = compacto ? { sag: 8, seg: 110, n: 4, glow: 7, rx: 1.9, ry: 2.9, haste: 2, alt: 20 } : { sag: 18, seg: 170, n: 5, glow: 11, rx: 2.8, ry: 4.2, haste: 3, alt: 34 };
  const { fios, lampadas } = useMemo(() => {
    const seg = Math.max(4, Math.round(larg / d.seg)), sw = larg / seg, cy = 3 + 2 * d.sag;
    const fios: string[] = []; const lampadas: { x: number; y: number; cor: number; g: number }[] = []; let k = 0;
    for (let i = 0; i < seg; i++) {
      const x0 = i * sw, x1 = x0 + sw, xm = (x0 + x1) / 2;
      fios.push(`M${x0},3 Q${xm},${cy} ${x1},3`);
      for (let j = 1; j <= d.n; j++) {
        const u = j / (d.n + 1), a = (1 - u) ** 2, b = 2 * (1 - u) * u, c = u * u;
        lampadas.push({ x: a * x0 + b * xm + c * x1, y: a * 3 + b * cy + c * 3, cor: k % CORES.length, g: k % 6 }); k++;
      }
    }
    return { fios, lampadas };
  }, [larg, d.seg, d.n, d.sag]);
  return (
    <div ref={host} className="nt-luzes" aria-hidden="true">
      {larg > 0 && (
        <svg width={larg} height={d.alt} viewBox={`0 0 ${larg} ${d.alt}`}>
          <defs>{CORES.map((c, i) => (
            <radialGradient id={`${id}h${i}`} key={c}><stop offset="0" stopColor={c} stopOpacity=".75" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>))}
          </defs>
          {fios.map((p, i) => <path key={i} d={p} fill="none" stroke="#0b1b33" strokeWidth="1.4" opacity=".8" />)}
          {[0, 1, 2, 3, 4, 5].map((g) => (
            <g key={g} className={`nt-l p${g % 3}`} style={{ animationDelay: `${(g >> 1) * .8}s` }}>
              {lampadas.filter((l) => l.g === g).map((l, i) => {
                const cy = l.y + d.haste + d.ry - .2;
                return (
                  <g key={i}>
                    <circle cx={l.x} cy={cy} r={d.glow} fill={`url(#${id}h${l.cor})`} />
                    <rect x={l.x - d.rx * .45} y={l.y} width={d.rx * .9} height={d.haste} fill="#0b1b33" />
                    <ellipse cx={l.x} cy={cy} rx={d.rx} ry={d.ry} fill={CORES[l.cor]} />
                    <ellipse cx={l.x - d.rx * .28} cy={cy - d.ry * .32} rx={d.rx * .28} ry={d.ry * .3} fill="#fff" opacity=".7" />
                  </g>
                );
              })}
            </g>))}
        </svg>
      )}
    </div>
  );
}

function Bola({ fio, r, c1, c2, faixa }: { fio: number; r: number; c1: string; c2: string; faixa?: boolean }) {
  const id = useId().replace(/:/g, '');
  const w = r * 2 + 8, h = fio + r * 2 + 12, cx = w / 2, cy = fio + 9 + r;
  return (
    <svg className="nt-bola" width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <defs><radialGradient id={id} cx=".34" cy=".3" r=".85"><stop offset="0" stopColor={c1} /><stop offset="1" stopColor={c2} /></radialGradient></defs>
      <line x1={cx} y1="0" x2={cx} y2={fio + 3} stroke="rgba(255,255,255,.45)" strokeWidth="1" />
      <rect x={cx - 3.6} y={fio + 2} width="7.2" height="7" rx="1.6" fill="#d9b25a" />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id})`} />
      {faixa && <path d={`M${cx - r * .9},${cy - r * .12} Q${cx},${cy + r * .38} ${cx + r * .9},${cy - r * .12}`} stroke="#f0d078" strokeWidth="2.4" fill="none" opacity=".9" />}
      <ellipse cx={cx - r * .34} cy={cy - r * .4} rx={r * .22} ry={r * .12} fill="#fff" opacity=".65" transform={`rotate(-32 ${cx - r * .34} ${cy - r * .4})`} />
    </svg>
  );
}

/** Bolas penduradas balançando devagar. Posicione com `className` (ex.: "left-[55%]"). */
export function Bolas({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`nt-bolas ${className}`}>
      <Bola fio={34} r={15} c1="#ff6b6b" c2="#9b1224" faixa />
      <Bola fio={62} r={19} c1="#f7dc8a" c2="#b78a22" />
      <Bola fio={26} r={13} c1="#bcd6ff" c2="#3d6fbf" faixa />
      <Bola fio={48} r={16} c1="#ff6b6b" c2="#9b1224" />
    </div>
  );
}

/** Gorro de Papai Noel para pôr sobre o canto de um logo (o pai deve ser `relative`). */
export function Gorro({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 34" className={`nt-gorro ${className}`}>
      <path d="M5 25 C6 9 18 2 28 4 C35 5 37 10 34 14 C31 17 31 21 32 25 Z" fill="#d7263d" />
      <path d="M5 25 C6 15 11 8 18 5 C14 11 13 18 15 25 Z" fill="#a8142a" opacity=".55" />
      <rect x="2" y="22" width="34" height="9" rx="4.5" fill="#fff" />
      <rect x="2" y="27" width="34" height="4" rx="2" fill="#dbe6f4" opacity=".7" />
      <circle cx="34" cy="13" r="4.6" fill="#fff" /><circle cx="33" cy="12" r="1.6" fill="#eef3fa" />
    </svg>
  );
}

/** Montinho de neve na base de uma cena (a rena corre sobre ele). */
export function MonteNeve() {
  return (
    <svg aria-hidden="true" className="nt-monte" viewBox="0 0 1200 60" preserveAspectRatio="none">
      <path d="M0 34 C80 18 160 40 260 28 C380 12 470 38 590 26 C720 12 800 40 920 28 C1030 16 1110 34 1200 24 L1200 60 L0 60 Z" />
    </svg>
  );
}
