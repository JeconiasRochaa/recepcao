import { baixar, cabecalho, COR, novoPdf, rodape, t } from './comum';
import { dataHoje, exibirDataHora, formatarDataHoraTs } from '@/lib/datetime';
import type { resumoPlantao } from '@/lib/plantao';

export interface OpcoesPlantao { usuario: string; periodo: string; observacoes: string; pendencias: string[][] }

/** Relatório de passagem de plantão. Documentos e telefones não são impressos (minimização LGPD). */
export async function gerarPdfPlantao(resumo: ReturnType<typeof resumoPlantao>, op: OpcoesPlantao) {
  const { doc, autoTable } = await novoPdf('portrait');
  let y = cabecalho(doc, 'Passagem de plantão', `Turno: ${op.periodo}`);
  const tabela = (titulo: string, head: string[], body: string[][]) => {
    if (y > 250) { doc.addPage(); y = 18; }
    doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(...COR.texto).text(t(`${titulo} (${body.length})`), 14, y);
    autoTable(doc, {
      startY: y + 2.5,
      margin: { left: 14, right: 14, bottom: 20 },
      head: [head],
      body: body.length ? body.map((l) => l.map(t)) : [[{ content: 'Nenhum registro no período', colSpan: head.length }]],
      styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.8, textColor: COR.texto, lineColor: COR.linha, lineWidth: 0.1 },
      headStyles: { fillColor: COR.primaria, textColor: 255, fontStyle: 'bold' },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  };
  const local = (s: string, l?: string) => `${s}${l ? ` / ${l}` : ''}`;
  tabela('Entradas', ['Quando', 'Tipo', 'Nome', 'Paciente', 'Setor / leito'], resumo.entradas.map((r) => [exibirDataHora(r.dataEntrada, r.horaEntrada), r.tipo === 'visita' ? 'Visita' : 'Acomp.', r.nomeAcompanhante, r.nomePaciente, local(r.setor, r.leito)]));
  tabela('Saídas', ['Quando', 'Tipo', 'Nome', 'Paciente', 'Setor / leito'], resumo.saidas.map((r) => [exibirDataHora(r.dataSaida, r.horaSaida), r.tipo === 'visita' ? 'Visita' : 'Acomp.', r.nomeAcompanhante, r.nomePaciente, local(r.setor, r.leito)]));
  tabela('Trocas', ['Quando', 'Saiu', 'Entrou', 'Paciente', 'Setor / leito'], resumo.trocas.map((r) => [exibirDataHora(r.dataSaida, r.horaSaida), r.nomeAcompanhante, r.trocas?.[r.trocas.length - 1]?.acompanhanteNovo ?? '-', r.nomePaciente, local(r.setor, r.leito)]));
  tabela('Transferências', ['Quando', 'Paciente', 'De', 'Para', 'Por'], resumo.transferencias.map((x) => [formatarDataHoraTs(x.ts).replaceAll('-', '/'), x.nomePaciente, local(x.deSetor, x.deLeito), local(x.paraSetor, x.paraLeito), x.por]));
  tabela('Pendências no momento', ['Pendência', 'Nome', 'Paciente', 'Setor / leito'], op.pendencias);
  if (op.observacoes.trim()) tabela('Observações do plantão', ['Texto'], [[op.observacoes.trim()]]);
  if (y > 250) { doc.addPage(); y = 18; }
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...COR.texto);
  doc.text('Entregue por: ______________________________', 14, y + 10);
  doc.text('Recebido por: ______________________________', 110, y + 10);
  rodape(doc, op.usuario);
  baixar(doc, `Passagem_de_plantao_${dataHoje()}.pdf`);
}
