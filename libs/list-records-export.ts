import { SUPPORTED_LOCALES, type SupportedLocale } from '@/shared/constants/locale';
import { msg } from '@/libs/api';

/**
 * Teto de linhas por exportação.
 *
 * O export monta a planilha inteira em memória (ExcelJS + buffer). Sem teto,
 * qualquer usuário aprovado podia pedir a tabela toda e estourar a memória do
 * container — derrubando o app para todo mundo. A estimativa (export-estimate)
 * informa o limite antes, e a rota de export recusa com 413 se ele for excedido.
 * Para volumes maiores, o caminho é streaming (`ExcelJS.stream.xlsx.WorkbookWriter`)
 * ou um job assíncrono que gera o arquivo e avisa quando estiver pronto.
 */
export const MAX_EXPORT_ROWS = 50_000;

export const EXPORT_TOO_LARGE = msg(
  `A exportação passa do limite de ${MAX_EXPORT_ROWS.toLocaleString('pt-BR')} registros. Aplique filtros para reduzir o volume.`,
  `La exportación supera el límite de ${MAX_EXPORT_ROWS.toLocaleString('es-MX')} registros. Aplica filtros para reducir el volumen.`,
  `The export exceeds the limit of ${MAX_EXPORT_ROWS.toLocaleString('en-US')} records. Apply filters to reduce it.`,
);

const SHEET_NAME: Record<SupportedLocale, string> = {
  'pt-br': 'Lista',
  'es-mx': 'Lista',
  'en-us': 'List',
};

const FILE_PREFIX: Record<SupportedLocale, string> = {
  'pt-br': 'lista',
  'es-mx': 'lista',
  'en-us': 'list',
};

export function resolveExportLocale(value: string | null): SupportedLocale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value ?? '') ? (value as SupportedLocale) : 'pt-br';
}

export function exportSheetName(locale: SupportedLocale) {
  return SHEET_NAME[locale];
}

export function exportFileName(locale: SupportedLocale, now = new Date()) {
  return `${FILE_PREFIX[locale]}-${now.toISOString().slice(0, 10)}-${now.getTime()}.xlsx`;
}
