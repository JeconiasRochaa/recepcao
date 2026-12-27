import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogBody, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Field, Select } from '@/components/ui/form';
import { useData } from '@/context/DataContext';
import { MOTIVOS_SAIDA } from '@/lib/constants';
import { exibirDataHora } from '@/lib/datetime';
import { registrarSaida } from '@/services/registros';

/** Saída rápida a partir da lista, sem precisar ir à tela de saída e buscar de novo. */
export default function SaidaDialog({ registroId, onClose }: { registroId: string; onClose: () => void }) {
  const { porId } = useData();
  const [motivo, setMotivo] = useState('');
  const [salvando, setSalvando] = useState(false);
  const r = porId(registroId);

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    if (!r || !motivo) return;
    if (r.status !== 'presente') { toast.warning('A saída já havia sido registrada.'); onClose(); return; }
    setSalvando(true);
    try { await registrarSaida(r, motivo); toast.success(`Saída de ${r.nomeAcompanhante} registrada.`); onClose(); }
    catch { toast.error('Não foi possível registrar a saída.'); setSalvando(false); }
  }

  if (!r) return null;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent tamanho="sm" titulo="Registrar saída" icone={<LogOut className="h-5 w-5" />}>
        <form onSubmit={confirmar}>
          <DialogBody className="space-y-4 text-sm">
            <div className="rounded-lg border bg-muted/50 p-4">
              <p className="font-semibold">{r.nomeAcompanhante}</p>
              <p className="text-muted-foreground">Paciente: {r.nomePaciente} · {r.setor}{r.leito ? ` · Leito ${r.leito}` : ''}</p>
              <p className="text-muted-foreground">Entrada: {exibirDataHora(r.dataEntrada, r.horaEntrada)}</p>
            </div>
            <Field label="Motivo da saída" required>{(id) => (
              <Select id={id} value={motivo} onChange={(e) => setMotivo(e.target.value)} autoFocus><option value="">Selecione o motivo…</option>{MOTIVOS_SAIDA.map((m) => <option key={m}>{m}</option>)}</Select>
            )}</Field>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" variant="danger" disabled={!motivo} loading={salvando}>Registrar saída</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
