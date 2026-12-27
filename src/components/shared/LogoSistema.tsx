import clara from '@/assets/logo-tema-claro.png?inline';
import escura from '@/assets/logo-tema-escuro.png?inline';
import simboloClaro from '@/assets/logo-tema-claro-simbolo.png?inline';
import simboloEscuro from '@/assets/logo-tema-escuro-simbolo.png?inline';
import { cn } from '@/lib/utils';

/**
 * Logo fixa do sistema, embutida no código. São duas versões: a azul-escura para fundos claros e a de letras
 * brancas para fundos escuros. `sobreEscuro` força a segunda, independentemente do tema.
 */
export function LogoSistema({ className, simbolo, sobreEscuro }: { className?: string; simbolo?: boolean; sobreEscuro?: boolean }) {
  const c = simbolo ? simboloClaro : clara;
  const e = simbolo ? simboloEscuro : escura;
  if (sobreEscuro) return <img src={e} alt="ExaGestão" className={cn('object-contain', className)} />;
  return (
    <>
      <img src={c} alt="ExaGestão" className={cn('object-contain dark:hidden', className)} />
      <img src={e} alt="ExaGestão" className={cn('hidden object-contain dark:block', className)} />
    </>
  );
}
