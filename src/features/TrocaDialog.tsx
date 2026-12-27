import { useMemo, useState } from 'react';
import { Repeat } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogBody, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PessoaFields } from '@/components/shared/PessoaFields';
import { useData } from '@/context/DataContext';
import { useForm } from '@/hooks/useForm';
import { erros as extrairErros, pessoaSchema } from '@/lib/schemas';
import { indicePessoas } from '@/lib/sugestoes';
import { registrarTroca } from '@/services/registros';

/** Troca rápida: o paciente já vem selecionado, só falta informar o novo acompanhante. */
export default function TrocaDialog({ registroId, onClose }: { registroId: string; onClose: () => void }) {
  const { porId, todos } = useData();
  const atual = porId(registroId);
  const indice = useMemo(() => indicePessoas(todos), [todos]);
  const f = useForm({ nome: '', documento: '', telefone: '', parentesco: '' });
  const [salvando, setSalvando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!atual) return;
    if (atual.status !== 'presente') { toast.warning('O acompanhante não está mais presente.'); onClose(); return; }
    const er = extrairErros(pessoaSchema.safeParse(f.valores));
    if (Object.keys(er).length) return f.setErros(er);
    setSalvando(true);
    try {
      await registrarTroca(atual, f.valores);
      toast.success('Troca registrada.', { description: `${atual.nomeAcompanhante} → ${f.valores.nome}` });
      onClose();
    } catch { toast.error('Não foi possível registrar a troca.'); setSalvando(false); }
  }

  if (!atual) return null;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent tamanho="md" titulo="Trocar acompanhante" icone={<Repeat className="h-5 w-5" />}>
        <form onSubmit={enviar} className="flex min-h-0 flex-1 flex-col" noValidate>
          <DialogBody className="space-y-4">
            <div className="rounded-lg border bg-muted/50 p-4 text-sm">
              <p className="font-semibold">Paciente: {atual.nomePaciente}{atual.prontuario ? ` · Pront. ${atual.prontuario}` : ''}</p>
              <p className="text-muted-foreground">{atual.setor}{atual.leito ? ` · Leito ${atual.leito}` : ''} · Sai: {atual.nomeAcompanhante}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2"><PessoaFields v={f.valores} set={(k, v) => f.set(k, v)} erros={f.erros} indice={indice} rotuloNome="Nome do novo acompanhante" autoFocus /></div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" loading={salvando}>Registrar troca</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
