import { useEffect, useState } from 'react';
import * as T from '@radix-ui/react-tabs';
import { Clock, Database, Settings, ShieldCheck, Trash2, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/form';
import { useConfirm } from '@/components/ui/confirm';
import { useData } from '@/context/DataContext';
import { CONFIG } from '@/lib/constants';
import { salvarConfig } from '@/services/config';
import { limparLogsAntigos } from '@/services/logs';
import { limparRegistrosAntigos, otimizarRegistrosLegado } from '@/services/registros';

const ABAS = [
  { id: 'lgpd', rotulo: 'LGPD e encarregado', icone: ShieldCheck },
  { id: 'retencao', rotulo: 'Retenção de dados', icone: Database },
  { id: 'manutencao', rotulo: 'Manutenção', icone: Zap },
];

export default function Configuracoes() {
  const { config, configPronta } = useData();
  const confirmar = useConfirm();
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [regDias, setRegDias] = useState(String(config.retencaoRegistrosDias ?? CONFIG.RETENCAO_REGISTROS_DIAS_PADRAO));
  const [logDias, setLogDias] = useState(String(config.retencaoLogsDias ?? CONFIG.RETENCAO_LOGS_DIAS_PADRAO));
  const [vIni, setVIni] = useState(config.visitaInicio ?? '');
  const [vFim, setVFim] = useState(config.visitaFim ?? '');
  const [ctrl, setCtrl] = useState(config.controlador ?? '');
  const [dpoN, setDpoN] = useState(config.encarregadoNome ?? '');
  const [dpoE, setDpoE] = useState(config.encarregadoEmail ?? '');

  // Se a tela abrir antes de as configurações chegarem, preenche os campos quando chegarem (evita salvar vazio por cima)
  useEffect(() => {
    if (!configPronta) return;
    setRegDias(String(config.retencaoRegistrosDias ?? CONFIG.RETENCAO_REGISTROS_DIAS_PADRAO));
    setLogDias(String(config.retencaoLogsDias ?? CONFIG.RETENCAO_LOGS_DIAS_PADRAO));
    setCtrl(config.controlador ?? '');
    setDpoN(config.encarregadoNome ?? '');
    setDpoE(config.encarregadoEmail ?? '');
  }, [configPronta]); // eslint-disable-line react-hooks/exhaustive-deps

  async function tarefa(chave: string, fn: () => Promise<void>, erro = 'Não foi possível concluir a ação.') {
    setOcupado(chave);
    try { await fn(); } catch { toast.error(erro); } finally { setOcupado(null); }
  }

  return (
    <>
      <PageHeader titulo="Configurações" descricao="LGPD, retenção de dados e manutenção" icone={<Settings className="h-5 w-5" />} />
      <T.Root defaultValue="lgpd">
        <T.List aria-label="Seções das configurações" className="mb-5 flex gap-1 overflow-x-auto rounded-lg border bg-card p-1.5 shadow-card">
          {ABAS.map(({ id, rotulo, icone: Icone }) => (
            <T.Trigger key={id} value={id} className="inline-flex shrink-0 items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Icone className="h-4 w-4" aria-hidden /> {rotulo}
            </T.Trigger>
          ))}
        </T.List>
        <div className="max-w-4xl">
        <T.Content value="lgpd" className="outline-none">
        <Card>
          <CardHeader title="Controlador e encarregado (LGPD)" description="Exibidos na página de privacidade." icon={<Settings className="h-[18px] w-[18px]" />} />
          <CardBody className="space-y-4">
            <Field label="Controlador dos dados">{(id) => <Input id={id} value={ctrl} onChange={(e) => setCtrl(e.target.value)} placeholder="Ex.: Hospital Regional de Palmeira dos Índios" maxLength={150} />}</Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Encarregado (DPO)">{(id) => <Input id={id} value={dpoN} onChange={(e) => setDpoN(e.target.value)} maxLength={120} />}</Field>
              <Field label="E-mail do encarregado">{(id) => <Input id={id} type="email" value={dpoE} onChange={(e) => setDpoE(e.target.value)} maxLength={120} />}</Field>
            </div>
            <Button loading={ocupado === 'dpo'} onClick={() => tarefa('dpo', async () => { await salvarConfig({ controlador: ctrl.trim(), encarregadoNome: dpoN.trim(), encarregadoEmail: dpoE.trim() }, 'Dados do controlador/encarregado atualizados.'); toast.success('Salvo.'); })}>Salvar</Button>
          </CardBody>
        </Card>
        </T.Content>
        <T.Content value="retencao" className="outline-none">
        <Card>
          <CardHeader title="Retenção de dados" description="Princípio da necessidade (LGPD): dados são eliminados após o prazo." icon={<Database className="h-[18px] w-[18px]" />} />
          <CardBody className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Registros encerrados — manter por (dias)" hint="Registros ‘saiu’/‘trocado’ mais antigos são removidos pela rotina de retenção.">{(id) => <Input id={id} type="number" min={7} max={3650} value={regDias} onChange={(e) => setRegDias(e.target.value)} />}</Field>
              <Field label="Logs de auditoria — manter por (dias)" hint={`Mínimo ${CONFIG.RETENCAO_LOGS_DIAS_MIN} dias (imposto pelas regras do banco).`}>{(id) => <Input id={id} type="number" min={CONFIG.RETENCAO_LOGS_DIAS_MIN} max={3650} value={logDias} onChange={(e) => setLogDias(e.target.value)} />}</Field>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button loading={ocupado === 'ret'} onClick={() => {
                const a = Math.max(7, parseInt(regDias, 10) || 0); const b = Math.max(CONFIG.RETENCAO_LOGS_DIAS_MIN, parseInt(logDias, 10) || 0);
                void tarefa('ret', async () => { await salvarConfig({ retencaoRegistrosDias: a, retencaoLogsDias: b }, `Política de retenção atualizada (registros ${a} d, logs ${b} d).`); setRegDias(String(a)); setLogDias(String(b)); toast.success('Política de retenção salva.'); });
              }}>Salvar política</Button>
              <Button variant="outline" loading={ocupado === 'run'} onClick={async () => {
                if (!(await confirmar({ titulo: 'Executar retenção agora?', descricao: 'Registros encerrados e logs além do prazo serão apagados permanentemente.', perigo: true, confirmar: 'Executar' }))) return;
                void tarefa('run', async () => {
                  const r = await limparRegistrosAntigos(config.retencaoRegistrosDias ?? CONFIG.RETENCAO_REGISTROS_DIAS_PADRAO);
                  const l = await limparLogsAntigos(config.retencaoLogsDias ?? CONFIG.RETENCAO_LOGS_DIAS_PADRAO);
                  await salvarConfig({ ultimaLimpeza: Date.now() });
                  toast.success(`Retenção executada: ${r} registro(s) e ${l} log(s) removidos.`);
                });
              }}><Trash2 className="h-4 w-4" /> Executar agora</Button>
            </div>
          </CardBody>
        </Card>
        </T.Content>
        <T.Content value="manutencao" className="outline-none">
        <Card>
          <CardHeader title="Horário de visitas" description="Fora desse horário, a tela de visita mostra um aviso (não bloqueia o registro)." icon={<Clock className="h-[18px] w-[18px]" />} />
          <CardBody className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Início">{(id) => <Input id={id} type="time" value={vIni} onChange={(e) => setVIni(e.target.value)} />}</Field>
              <Field label="Fim">{(id) => <Input id={id} type="time" value={vFim} onChange={(e) => setVFim(e.target.value)} />}</Field>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" disabled={!config.visitaInicio && !config.visitaFim} loading={ocupado === 'vis0'} onClick={() => tarefa('vis0', async () => { await salvarConfig({ visitaInicio: undefined, visitaFim: undefined }, 'Horário de visitas removido.'); setVIni(''); setVFim(''); toast.success('Horário removido.'); })}>Remover</Button>
              <Button disabled={!vIni || !vFim || vIni >= vFim} loading={ocupado === 'vis'} onClick={() => tarefa('vis', async () => { await salvarConfig({ visitaInicio: vIni, visitaFim: vFim }, `Horário de visitas definido (${vIni} às ${vFim}).`); toast.success('Horário de visitas salvo.'); })}>Salvar horário</Button>
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Otimizar dados antigos" description="Cria o índice de data nos registros anteriores à v3 (deixa consultas e retenção mais rápidas)." icon={<Zap className="h-[18px] w-[18px]" />} />
          <CardBody><Button variant="outline" loading={ocupado === 'otm'} onClick={() => tarefa('otm', async () => { const n = await otimizarRegistrosLegado(); toast.success(n ? `${n} registro(s) otimizado(s).` : 'Nada a otimizar — tudo em dia.'); })}><Zap className="h-4 w-4" /> Otimizar agora</Button></CardBody>
        </Card>
        </T.Content>
        </div>
      </T.Root>
    </>
  );
}
