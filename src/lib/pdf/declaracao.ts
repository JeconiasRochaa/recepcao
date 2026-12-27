import { baixar, cabecalho, COR, novoPdf, rodape, t } from './comum';
import { dataHoje, exibirData } from '@/lib/datetime';
import { iniciais } from '@/lib/text';
import type { DadosDeclaracao } from '@/lib/declaracao';

export interface OpcoesDeclaracao {
  emitidoPor: string;
  incluirNomePaciente: boolean;
  finalidade?: string;
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** Declaração de acompanhamento para apresentar ao empregador ou à escola. Não traz documento, telefone nem informação clínica. */
export async function gerarPdfDeclaracao(d: DadosDeclaracao, op: OpcoesDeclaracao) {
  const { doc, autoTable } = await novoPdf('portrait');
  const w = doc.internal.pageSize.getWidth();
  let y = cabecalho(doc, 'Declaração', '');
  y += 8;

  doc.setFont('helvetica', 'bold').setFontSize(15).setTextColor(...COR.texto);
  doc.text('DECLARAÇÃO DE ACOMPANHAMENTO', w / 2, y, { align: 'center' });
  y += 14;

  const visita = d.periodos.every((p) => p.tipo === 'visita');
  const condicao = visita ? 'visitante' : 'acompanhante';
  const parentesco = d.parentesco ? ` (${d.parentesco.toLowerCase()})` : '';
  const paciente = op.incluirNomePaciente ? d.paciente : `paciente de iniciais ${iniciais(d.paciente)}`;
  const primeira = d.periodos[0];
  const ultima = d.periodos[d.periodos.length - 1];
  const periodo = d.presente
    ? `desde ${exibirData(primeira.entrada.split(' ')[0])}, permanecendo na unidade até a data de emissão deste documento`
    : ultima.saida && ultima.saida.split(' ')[0] !== primeira.entrada.split(' ')[0]
      ? `no período de ${exibirData(primeira.entrada.split(' ')[0])} a ${exibirData(ultima.saida.split(' ')[0])}`
      : `em ${exibirData(primeira.entrada.split(' ')[0])}`;

  const texto = `Declaramos, para os devidos fins, que ${d.acompanhante.toUpperCase()}${parentesco} esteve neste hospital na condição de ${condicao} do(a) ${paciente}, internado(a) no setor ${primeira.setor}, ${periodo}.`
    + (op.finalidade ? ` A presente declaração é emitida para fins de ${op.finalidade.trim()}.` : '');
  doc.setFont('helvetica', 'normal').setFontSize(11).setTextColor(...COR.texto);
  const linhas = doc.splitTextToSize(t(texto), w - 36) as string[];
  doc.text(linhas, 18, y, { lineHeightFactor: 1.6 });
  y += linhas.length * 7.2 + 6;

  if (d.periodos.length > 0) {
    autoTable(doc, {
      startY: y, margin: { left: 18, right: 18 },
      head: [['Entrada', 'Saída', 'Setor']],
      body: d.periodos.map((p) => [`${exibirData(p.entrada.split(' ')[0])} ${p.entrada.split(' ')[1] ?? ''}`, p.saida ? `${exibirData(p.saida.split(' ')[0])} ${p.saida.split(' ')[1] ?? ''}` : 'Presente', t(p.setor)]),
      styles: { font: 'helvetica', fontSize: 9.5, cellPadding: 2.4, textColor: COR.texto, lineColor: COR.linha, lineWidth: 0.1 },
      headStyles: { fillColor: COR.primaria, textColor: 255 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
  }

  const hoje = new Date();
  doc.setFont('helvetica', 'normal').setFontSize(11).setTextColor(...COR.texto);
  doc.text(t(`Palmeira dos Índios/AL, ${hoje.getDate()} de ${MESES[hoje.getMonth()]} de ${hoje.getFullYear()}.`), w - 18, y, { align: 'right' });
  y += 34;
  doc.setDrawColor(...COR.suave).setLineWidth(0.3).line(w / 2 - 45, y, w / 2 + 45, y);
  doc.setFontSize(9.5).setTextColor(...COR.suave);
  doc.text(t(op.emitidoPor), w / 2, y + 5, { align: 'center' });
  doc.text('Secretaria Hospitalar', w / 2, y + 10, { align: 'center' });

  rodape(doc, op.emitidoPor);
  baixar(doc, `Declaracao_${d.acompanhante.split(' ')[0]}_${dataHoje()}.pdf`);
}
