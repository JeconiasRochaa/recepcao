import { useState } from 'react';
import { ArrowRightLeft, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogBody, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/form';
import { useData } from '@/context/DataContext';
import { SETORES, SETORES_SOMENTE_VISITA } from '@/lib/constants';
import { criarChaveador } from '@/lib/paciente';
import { normalizar } from '@/lib/text';
import { transferirPaciente } from '@/services/registros';

/** Muda o paciente de setor/leito; acompanhante e visitantes presentes acompanham. */
export default function TransferirDialog({ registroId, onClose }: { registroId: string; onClose: () => void }) {
  const { porId, presentes } = useData();
  const r = porId(registroId);
  const [setor, setSetor] = useState(r?.setor ?? '');
  const [leito, setLeito] = useState(r?.leito ?? '');
  const [motivo, setMotivo] = useState('');
  const [salvando, setSalvando] = useState(false);
  if (!r) return null;

  // Chaveador (e não só o nome): com homônimos presentes, um registro sem prontuário não arrasta o outro paciente junto
  const chave = criarChaveador(presentes);
  const meu = chave(r);
  const junto = presentes.filter((x) => chave(x) === meu);
  const ocupante = leito.trim() ? presentes.find((x) => chave(x) !== meu && x.setor === setor && normalizar(x.leito) === normalizar(leito)) : undefined;
  const soVisita = SETORES_SOMENTE_VISITA.includes(setor) && junto.some((x) => x.tipo === 'acompanhante');
  const mudou = !!setor && (setor !== r.setor || normalizar(leito) !== normalizar(r.leito));

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!mudou) return;
    if (!junto.length) { toast.warning('Este paciente não tem mais ninguém registrado no hospital.'); onClose(); return; }
    setSalvando(true);
    try {
      await transferirPaciente(junto, { setor, leito, motivo });
      toast.success(`Transferido para ${setor}${leito.trim() ? ` · Leito ${leito.trim()}` : ''}.`);
      onClose();
    } catch { toast.error('Não foi possível transferir. Verifique a permissão e a conexão.'); setSalvando(false); }
  }

  const aviso = (texto: string) => (
    <p role="alert" className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning-soft px-3 py-2 text-[13px] text-warning sm:col-span-2"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{texto}</p>
  );

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent tamanho="md" titulo="Transferir de setor / leito" icone={<ArrowRightLeft className="h-5 w-5" />}>
        <form onSubmit={enviar} className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border bg-muted/50 p-4 text-sm sm:col-span-2">
              <p className="font-semibold">{r.nomePaciente}{r.prontuario ? ` · Pront. ${r.prontuario}` : ''}</p>
              <p className="text-muted-foreground">Hoje em: {r.setor}{r.leito ? ` · Leito ${r.leito}` : ''} · {junto.length} pessoa(s) acompanhando ou visitando</p>
            </div>
            <Field label="Novo setor" required>{(id) => <Select id={id} value={setor} onChange={(e) => setSetor(e.target.value)} autoFocus>{SETORES.map((s) => <option key={s}>{s}</option>)}</Select>}</Field>
            <Field label="Novo leito">{(id) => <Input id={id} value={leito} onChange={(e) => setLeito(e.target.value)} maxLength={20} autoComplete="off" />}</Field>
            <Field label="Motivo" className="sm:col-span-2">{(id) => <Input id={id} value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={200} placeholder="Opcional" autoComplete="off" />}</Field>
            {ocupante && aviso(`Este leito aparece ocupado por ${ocupante.nomePaciente}. Confira antes de transferir.`)}
            {soVisita && aviso(`${setor} permite apenas visitas. A transferência será registrada e o acompanhante vai aparecer na Central de pendências para a recepção dar a saída.`)}
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={!mudou} loading={salvando}>Transferir</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
