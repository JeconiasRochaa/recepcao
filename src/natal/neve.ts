/** Neve em 3 camadas de profundidade (parallax), com vento suave e rajadas. Sprites pré-renderizados = leve para PCs simples. */
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** `rgb` = "r,g,b" do floco (branco sobre fundo escuro; azul-acinzentado sobre fundo claro). */
function sprite(tam: number, suave: boolean, rgb: string): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = tam;
  const g = c.getContext('2d')!; const r = tam / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  if (suave) { grad.addColorStop(0, `rgba(${rgb},.55)`); grad.addColorStop(.55, `rgba(${rgb},.28)`); grad.addColorStop(1, `rgba(${rgb},0)`); }
  else { grad.addColorStop(0, `rgba(${rgb},1)`); grad.addColorStop(.38, `rgba(${rgb},.85)`); grad.addColorStop(1, `rgba(${rgb},0)`); }
  g.fillStyle = grad; g.fillRect(0, 0, tam, tam);
  return c;
}

type Faixa = [number, number];
interface Camada { peso: number; r: Faixa; v: Faixa; a: Faixa; bal: Faixa; prof: number; frente: boolean }
interface Floco { ci: number; x: number; y: number; r: number; v: number; a: number; bal: number; f: number; fase: number }

// peso = fatia do total · r = raio · v = queda px/s · a = opacidade · bal = balanço lateral px/s · prof = quanto o vento afeta
const CAMADAS: Camada[] = [
  { peso: .48, r: [.7, 1.4], v: [22, 42], a: [.35, .65], bal: [4, 10], prof: .35, frente: false },
  { peso: .36, r: [1.4, 2.6], v: [48, 85], a: [.5, .85], bal: [8, 18], prof: .7, frente: false },
  { peso: .16, r: [3.5, 7], v: [115, 175], a: [.25, .5], bal: [14, 30], prof: 1.1, frente: true },
];

export class Neve {
  private nitido: HTMLCanvasElement;
  private suave: HTMLCanvasElement;
  private flocos: Floco[] = [];
  private w = 0; private h = 0; private base = 150; private vento = 0;

  constructor(rgb = '255,255,255') { this.nitido = sprite(32, false, rgb); this.suave = sprite(48, true, rgb); }

  /** `base` = flocos por milhão de px² (padrão 150; 40 com movimento reduzido). */
  ajustar(w: number, h: number, reduzido = false, base?: number) {
    this.w = w; this.h = h; this.base = base ?? (reduzido ? 40 : 150); this.recriar();
  }
  private recriar() {
    const total = Math.max(30, Math.min(420, (this.w * this.h) / 1e6 * this.base));
    this.flocos = [];
    CAMADAS.forEach((c, ci) => {
      const n = Math.round(total * c.peso);
      for (let i = 0; i < n; i++) this.flocos.push({
        ci, x: rand(0, this.w), y: rand(0, this.h), r: rand(...c.r), v: rand(...c.v), a: rand(...c.a),
        bal: rand(...c.bal), f: rand(.5, 1.6), fase: rand(0, 6.28),
      });
    });
  }
  atualizar(dt: number, t: number) {
    const raj = Math.max(0, Math.sin(t * .05)) ** 3;
    this.vento = 12 * Math.sin(t * .11) + 8 * Math.sin(t * .37 + 1.3) + 22 * raj;
    const { w, h } = this;
    for (const f of this.flocos) {
      const c = CAMADAS[f.ci];
      f.y += f.v * dt;
      f.x += (this.vento * c.prof + Math.cos(t * f.f + f.fase) * f.bal) * dt;
      if (f.y > h + 12) { f.y = -12; f.x = rand(0, w); }
      if (f.x > w + 20) f.x = -20; else if (f.x < -20) f.x = w + 20;
    }
  }
  /** 'fundo' = flocos distantes · 'frente' = flocos grandes e desfocados */
  desenhar(ctx: CanvasRenderingContext2D, camada: 'fundo' | 'frente', mult = 1) {
    const frente = camada === 'frente';
    for (const f of this.flocos) {
      if (CAMADAS[f.ci].frente !== frente) continue;
      const d = f.r * 3;
      ctx.globalAlpha = f.a * mult;
      ctx.drawImage(frente ? this.suave : this.nitido, f.x - d, f.y - d, d * 2, d * 2);
    }
    ctx.globalAlpha = 1;
  }
}
