import type { RefPaciente } from '@/lib/paciente';
import { createContext, lazy, Suspense, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

const HistoricoPacienteDialog = lazy(() => import('./HistoricoPacienteDialog'));
const HistoricoPessoaDialog = lazy(() => import('./HistoricoPessoaDialog'));
const EditarRegistroDialog = lazy(() => import('./EditarRegistroDialog'));
const CrachaDialog = lazy(() => import('./CrachaDialog'));
const SaidaDialog = lazy(() => import('./SaidaDialog'));
const TrocaDialog = lazy(() => import('./TrocaDialog'));
const TransferirDialog = lazy(() => import('./TransferirDialog'));

interface Api {
  historicoPaciente: (paciente: RefPaciente) => void;
  historicoPessoa: (registroId: string) => void;
  editar: (registroId: string) => void;
  cracha: (registroId: string) => void;
  saida: (registroId: string) => void;
  troca: (registroId: string) => void;
  transferir: (registroId: string) => void;
  fechar: () => void;
}
const Ctx = createContext<Api | null>(null);

type Estado = { k: 'paciente'; v: RefPaciente } | { k: 'pessoa'; v: string } | { k: 'editar'; v: string } | { k: 'cracha'; v: string } | { k: 'saida'; v: string } | { k: 'troca'; v: string } | { k: 'transferir'; v: string } | null;

/** Hospeda os diálogos "globais" (carregados sob demanda) para que qualquer tela possa abri-los. */
export function DialogsProvider({ children }: { children: ReactNode }) {
  const [e, setE] = useState<Estado>(null);
  const fechar = useCallback(() => setE(null), []);
  const api = useMemo<Api>(() => ({
    historicoPaciente: ({ nomePaciente, prontuario }) => setE({ k: 'paciente', v: { nomePaciente, prontuario } }),
    historicoPessoa: (v) => setE({ k: 'pessoa', v }),
    editar: (v) => setE({ k: 'editar', v }),
    cracha: (v) => setE({ k: 'cracha', v }),
    saida: (v) => setE({ k: 'saida', v }),
    troca: (v) => setE({ k: 'troca', v }),
    transferir: (v) => setE({ k: 'transferir', v }),
    fechar,
  }), [fechar]);
  return (
    <Ctx.Provider value={api}>
      {children}
      <Suspense fallback={null}>
        {e?.k === 'paciente' && <HistoricoPacienteDialog paciente={e.v} onClose={fechar} />}
        {e?.k === 'pessoa' && <HistoricoPessoaDialog registroId={e.v} onClose={fechar} />}
        {e?.k === 'editar' && <EditarRegistroDialog registroId={e.v} onClose={fechar} />}
        {e?.k === 'cracha' && <CrachaDialog registroId={e.v} onClose={fechar} />}
        {e?.k === 'saida' && <SaidaDialog registroId={e.v} onClose={fechar} />}
        {e?.k === 'troca' && <TrocaDialog registroId={e.v} onClose={fechar} />}
        {e?.k === 'transferir' && <TransferirDialog registroId={e.v} onClose={fechar} />}
      </Suspense>
    </Ctx.Provider>
  );
}

export function useDialogs() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useDialogs fora do DialogsProvider');
  return c;
}
