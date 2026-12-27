import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ban, Clock, Info, LogIn, Repeat, Save, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/form';
import { Dialog, DialogBody, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { PessoaFields } from '@/components/shared/PessoaFields';
import { PacienteAutocomplete } from '@/components/shared/Autocomplete';
import { PainelPresentes } from '@/components/shared/PainelPresentes';
import { useData } from '@/context/DataContext';
import { useDialogs } from '@/features/DialogsProvider';
import { useForm } from '@/hooks/useForm';
import { SETORES, SETORES_ACOMPANHANTE, SETORES_SOMENTE_VISITA } from '@/lib/constants';
import { entradaSchema, erros as extrairErros } from '@/lib/schemas';
import { mesmoPaciente, normalizarProntuario } from '@/lib/paciente';
import { normalizar } from '@/lib/text';
import { indicePacientes, indicePessoas, leitosDoSetor, type SugPaciente } from '@/lib/sugestoes';
import { exibirDataHora } from '@/lib/datetime';
import { registrarEntrada, registrarVisita } from '@/services/registros';
import type { Registro } from '@/types';

const ULTIMO_SETOR = 'hrpi-ultimo-setor'; // preferência de uso (não é dado pessoal)
const lerSetor = () => { try { return localStorage.getItem(ULTIMO_SETOR) ?? ''; } catch { return ''; } };
const gravarSetor = (s: string) => { try { localStorage.setItem(ULTIMO_SETOR, s); } catch { /* sem armazenamento */ } };

const inicial = { nome: '', documento: '', telefone: '', parentesco: '', nomePaciente: '', prontuario: '', setor: '', leito: '', observacao: '' };

export default function RegistroForm({ tipo }: { tipo: 'acompanhante' | 'visita' }) {
  const visita = tipo === 'visita';
  const { presentes, todos, bloqueios, config } = useData();
  const hhmm = new Date().toTimeString().slice(0, 5);
  const foraDoHorario = tipo === 'visita' && !!config.visitaInicio && !!config.visitaFim && (hhmm < config.visitaInicio || hhmm > config.visitaFim);
  const nav = useNavigate();
  const dlg = useDialogs();
  const setores = visita ? SETORES : SETORES_ACOMPANHANTE;
  const f = useForm(inicial);
  // Memória de fluxo: reaproveita o último setor usado neste computador (recepção costuma atender o mesmo setor em sequência)
  useEffect(() => { const u = lerSetor(); if (u && (setores as readonly string[]).includes(u)) f.set('setor', u); }, [visita]); // eslint-disable-line react-hooks/exhaustive-deps
  const [chave, setChave] = useState(0);
  const [salvando, setSalvando] = useState(false);
  const [duplicado, setDuplicado] = useState<Registro | null>(null);
  const indicePac = useMemo(() => indicePacientes(todos), [todos]);
  const indicePes = useMemo(() => indicePessoas(todos), [todos]);
  const leitos = useMemo(() => leitosDoSetor(todos, f.valores.setor), [todos, f.valores.setor]);

  // Avisa sobre bloqueio de visita assim que o nome é digitado, antes de preencher o resto
  const bloqueio = visita ? bloqueios.find((x) => x.ativo && mesmoPaciente({ nomePaciente: x.paciente, prontuario: x.prontuario }, f.valores)) : undefined;

  // Prontuário e nome precisam apontar para a mesma pessoa: é o que evita confundir pacientes homônimos
  const numero = normalizarProntuario(f.valores.prontuario);
  const nomeDigitado = normalizar(f.valores.nomePaciente);
  const donos = numero ? indicePac.filter((p) => normalizarProntuario(p.prontuario) === numero) : [];
  const numeroDeOutro = nomeDigitado && donos.length && !donos.some((p) => normalizar(p.nome) === nomeDigitado) ? donos[0] : undefined;
  const homonimos = nomeDigitado ? indicePac.filter((p) => normalizar(p.nome) === nomeDigitado && p.prontuario && normalizarProntuario(p.prontuario) !== numero) : [];
  const confiraHomonimo = !numeroDeOutro && homonimos.length >= (numero ? 1 : 2);

  function preencherPeloProntuario() {
    if (!f.valores.nomePaciente.trim() && donos[0]) { f.set('nomePaciente', donos[0].nome); aoEscolherPaciente(donos[0]); }
  }

  /** Paciente conhecido: traz setor e leito do último registro (sem sobrescrever o que já foi escolhido). */
  function aoEscolherPaciente(p: SugPaciente) {
    if (p.prontuario) f.set('prontuario', p.prontuario);
    if (!f.valores.setor && (setores as readonly string[]).includes(p.setor)) f.set('setor', p.setor);
    if (!f.valores.leito && p.leito) f.set('leito', p.leito);
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const er = extrairErros(entradaSchema.safeParse(f.valores));
    if (Object.keys(er).length) { f.setErros(er); toast.error('Revise os campos destacados.'); return; }
    const v = f.valores;
    if (numeroDeOutro) { toast.error(`O prontuário ${v.prontuario} está cadastrado para ${numeroDeOutro.nome}. Confira o número ou o nome.`, { duration: 9000 }); return; }

    if (!visita) {
      if (SETORES_SOMENTE_VISITA.includes(v.setor)) { f.setErros({ setor: `${v.setor} permite apenas visitas.` }); toast.error(`${v.setor} permite apenas visitas — acompanhante fixo não é permitido.`); return; }
      const ativo = presentes.find((r) => r.tipo === 'acompanhante' && r.status === 'presente' && mesmoPaciente(r, v));
      if (ativo) { setDuplicado(ativo); return; }
    } else {
      if (bloqueio) { toast.error(`Visitas BLOQUEADAS para este paciente. Motivo: ${bloqueio.motivo}`, { duration: 9000 }); return; }
    }

    setSalvando(true);
    try {
      const dados = { nome: v.nome, documento: v.documento, telefone: v.telefone, parentesco: v.parentesco, nomePaciente: v.nomePaciente, prontuario: v.prontuario, setor: v.setor, leito: v.leito, observacao: v.observacao };
      const novo = visita ? await registrarVisita(dados) : await registrarEntrada(dados);
      toast.success(visita ? 'Visita registrada!' : 'Entrada registrada com sucesso!', {
        description: visita ? 'Saída automática em 1 hora.' : undefined,
        duration: 9000,
        action: { label: 'Imprimir crachá', onClick: () => dlg.cracha(novo.id) },
      });
      gravarSetor(v.setor);
      f.reset({ setor: v.setor }); setChave((c) => c + 1); // mantém o setor e volta o cursor ao primeiro campo
    } catch {
      toast.error('Não foi possível registrar. Verifique a conexão e tente novamente.');
    } finally { setSalvando(false); }
  }

  return (
    <>
      <PageHeader titulo={visita ? 'Registro de visita' : 'Entrada de acompanhante'} descricao={visita ? 'Registrar visita de curta duração' : 'Registrar novo acompanhante no hospital'} icone={visita ? <Clock className="h-5 w-5" /> : <LogIn className="h-5 w-5" />} />
      {foraDoHorario && <p role="alert" className="mb-4 flex items-center gap-2 rounded-lg border border-warning/30 bg-warning-soft px-4 py-2.5 text-sm font-medium text-warning"><TriangleAlert className="h-4 w-4 shrink-0" /> Fora do horário de visitas ({config.visitaInicio} às {config.visitaFim}). Confirme a autorização antes de registrar.</p>}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_24rem] 2xl:grid-cols-[minmax(0,1fr)_28rem]">
      <Card>
        <CardHeader title={visita ? 'Dados do visitante' : 'Dados do acompanhante'} description="Campos com * são obrigatórios." />
        <form key={chave} onSubmit={enviar} noValidate>
          <CardBody className="grid gap-x-5 gap-y-4 md:grid-cols-2">
            <PessoaFields v={f.valores} set={(k, val) => f.set(k, val)} erros={f.erros} indice={indicePes} autoFocus rotuloNome={visita ? 'Nome do visitante' : 'Nome do acompanhante'} />
            <Field label="Prontuário do paciente" hint="Diferencia pacientes com o mesmo nome.">{(id) => <Input id={id} value={f.valores.prontuario} onChange={(e) => f.set('prontuario', e.target.value)} onBlur={preencherPeloProntuario} placeholder="Nº do prontuário" autoComplete="off" maxLength={30} />}</Field>
            <Field label="Nome do paciente" required error={f.erros.nomePaciente}>{(id) => <PacienteAutocomplete id={id} value={f.valores.nomePaciente} onChange={(x) => f.set('nomePaciente', x)} indice={indicePac} onPick={aoEscolherPaciente} invalid={!!f.erros.nomePaciente} />}</Field>
            {numeroDeOutro && <p role="alert" className="flex items-start gap-2 rounded-md border border-danger/30 bg-danger-soft px-3 py-2.5 text-[13px] text-danger md:col-span-2"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /><span>O prontuário {f.valores.prontuario} está cadastrado para <strong>{numeroDeOutro.nome}</strong>. Confira antes de registrar.</span></p>}
            {confiraHomonimo && <p role="status" className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning-soft px-3 py-2.5 text-[13px] text-warning md:col-span-2"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /><span><strong>Atenção a homônimos:</strong> há paciente com este nome no(s) prontuário(s) {homonimos.map((p) => p.prontuario).join(', ')}. Confirme o prontuário antes de registrar.</span></p>}
            {bloqueio && <p role="alert" className="flex items-start gap-2 rounded-md border border-danger/30 bg-danger-soft px-3 py-2.5 text-[13px] text-danger md:col-span-2"><Ban className="mt-0.5 h-4 w-4 shrink-0" /><span><strong>Visitas bloqueadas para este paciente.</strong> Motivo: {bloqueio.motivo}</span></p>}
            <Field label="Setor" required error={f.erros.setor} hint={!visita ? 'UTI I e UTI II permitem apenas visitas.' : undefined}>{(id) => (
              <Select id={id} value={f.valores.setor} onChange={(e) => f.set('setor', e.target.value)} aria-invalid={!!f.erros.setor}><option value="">Selecione…</option>{setores.map((s) => <option key={s}>{s}</option>)}</Select>
            )}</Field>
            <Field label="Leito">{(id) => <><Input id={id} list={`${id}-leitos`} value={f.valores.leito} onChange={(e) => f.set('leito', e.target.value)} placeholder="Número do leito" autoComplete="off" maxLength={20} /><datalist id={`${id}-leitos`}>{leitos.map((l) => <option key={l} value={l} />)}</datalist></>}</Field>
            {visita ? (
              <Field label="Duração da visita">{(id) => <Input id={id} value="1 hora (saída automática)" disabled />}</Field>
            ) : (
              <Field label="Observação" className="md:col-span-2">{(id) => <Textarea id={id} rows={2} value={f.valores.observacao} onChange={(e) => f.set('observacao', e.target.value)} placeholder="Informações adicionais…" maxLength={500} />}</Field>
            )}
            {visita && <p className="flex items-start gap-2 text-[13px] text-muted-foreground md:col-span-2"><Info className="mt-0.5 h-4 w-4 shrink-0" />A saída de visitantes é registrada automaticamente 1 hora após a entrada. Não é necessário dar baixa manual.</p>}
          </CardBody>
          <div className="flex justify-end gap-2 border-t bg-muted/30 px-5 py-3.5">
            <Button variant="outline" onClick={() => f.reset()} disabled={salvando}>Limpar</Button>
            <Button type="submit" loading={salvando} disabled={!!bloqueio}><Save className="h-4 w-4" />{visita ? 'Registrar visita' : 'Registrar entrada'}</Button>
          </div>
        </form>
      </Card>
      <PainelPresentes presentes={presentes} titulo={visita ? 'Visitantes agora' : 'Acompanhantes agora'} filtro={(r) => r.tipo === tipo} />
      </div>

      <Dialog open={!!duplicado} onOpenChange={(o) => !o && setDuplicado(null)}>
        {duplicado && (
          <DialogContent tamanho="sm" titulo="Paciente já tem acompanhante" icone={<TriangleAlert className="h-5 w-5 text-warning" />}>
            <DialogBody className="space-y-3 text-sm">
              <div className="rounded-lg border border-warning/30 bg-warning-soft p-4">
                <p><strong>{duplicado.nomePaciente}</strong>{duplicado.prontuario ? ` (pront. ${duplicado.prontuario})` : ''} já possui um acompanhante presente:</p>
                <p className="mt-2"><span className="text-muted-foreground">Nome:</span> {duplicado.nomeAcompanhante}</p>
                <p><span className="text-muted-foreground">Setor:</span> {duplicado.setor}{duplicado.leito ? ` • Leito ${duplicado.leito}` : ''}</p>
                <p><span className="text-muted-foreground">Desde:</span> {exibirDataHora(duplicado.dataEntrada, duplicado.horaEntrada)}</p>
              </div>
              <p className="text-muted-foreground">Só é permitido <strong>um acompanhante ativo por paciente</strong>. Se este acompanhante está sendo substituído, use a Troca de acompanhante.</p>
            </DialogBody>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDuplicado(null)}>Cancelar</Button>
              <Button onClick={() => nav(`/troca?id=${duplicado.id}`)}><Repeat className="h-4 w-4" /> Ir para a troca</Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}

