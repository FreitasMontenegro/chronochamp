import { ProjectState, YearCell } from '../types';

export interface CsvChampionRow {
  year: string | number;
  championName: string;
}

/**
 * Exports project editions and champions to an Excel-friendly UTF-8 CSV file.
 */
export function exportProjectToCsv(project: ProjectState): void {
  const imageBankMap = new Map(project.imageBank.map((img) => [img.id, img]));

  // CSV Header
  const headers = ['Ano', 'Campeão', 'Status', 'ID_Escudo', 'Arquivo_Origem'];
  const rows: string[] = [headers.join(';')];

  project.cells.forEach((cell) => {
    const bankItem = cell.imageId ? imageBankMap.get(cell.imageId) : undefined;
    const championName = bankItem?.name || cell.championName || '';
    const status = championName ? 'Definido' : 'Pendente';
    const imageId = cell.imageId || '';
    const originalFile = bankItem?.originalFilename || '';

    // Escape fields containing semicolons, quotes or linebreaks
    const escapeCsv = (val: string | number) => {
      const str = String(val ?? '');
      if (str.includes(';') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    rows.push(
      [
        escapeCsv(cell.year),
        escapeCsv(championName),
        escapeCsv(status),
        escapeCsv(imageId),
        escapeCsv(originalFile),
      ].join(';')
    );
  });

  // Prepend UTF-8 BOM so Microsoft Excel opens accented characters (São Paulo, Grêmio, etc.) properly
  const bom = '\uFEFF';
  const csvContent = bom + rows.join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const cleanName = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.download = `${cleanName}-planilha-campeoes.csv`;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Parses CSV text content into year-champion pairs.
 * Supports comma (,) and semicolon (;) delimiters, handles headers and quotes.
 */
export function parseCsvToYearAssignments(csvText: string): CsvChampionRow[] {
  // Remove BOM if present
  let cleanText = csvText;
  if (cleanText.charCodeAt(0) === 0xfeff) {
    cleanText = cleanText.slice(1);
  }

  const lines = cleanText.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return [];

  // Determine delimiter: semicolon or comma
  const firstLine = lines[0];
  const delimiter = firstLine.includes(';') ? ';' : ',';

  const rows: CsvChampionRow[] = [];

  // Helper to split row respecting quotes
  const splitRow = (line: string, delim: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === delim && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headerParts = splitRow(lines[0], delimiter).map((h) => h.toLowerCase());
  let yearColIdx = 0;
  let champColIdx = 1;

  // Check if first row is a header
  const isHeader =
    headerParts.some((h) => h.includes('ano') || h.includes('year') || h.includes('temporada') || h.includes('edição')) ||
    headerParts.some((h) => h.includes('campe') || h.includes('time') || h.includes('vencedor') || h.includes('winner'));

  let startIndex = 0;
  if (isHeader) {
    startIndex = 1;
    const foundYear = headerParts.findIndex((h) => h.includes('ano') || h.includes('year') || h.includes('edição'));
    const foundChamp = headerParts.findIndex((h) => h.includes('campe') || h.includes('time') || h.includes('vencedor') || h.includes('winner'));
    if (foundYear >= 0) yearColIdx = foundYear;
    if (foundChamp >= 0) champColIdx = foundChamp;
  }

  for (let i = startIndex; i < lines.length; i++) {
    const cols = splitRow(lines[i], delimiter);
    if (cols.length === 0) continue;

    const rawYear = cols[yearColIdx] !== undefined ? cols[yearColIdx] : '';
    const rawChamp = cols[champColIdx] !== undefined ? cols[champColIdx] : '';

    if (rawYear) {
      rows.push({
        year: rawYear,
        championName: rawChamp,
      });
    }
  }

  return rows;
}

/**
 * Applies parsed CSV assignments to project cells, matching with imageBank where possible.
 */
export function applyCsvAssignments(
  project: ProjectState,
  assignments: CsvChampionRow[]
): { updatedProject: ProjectState; matchedCount: number; unmatchedCount: number } {
  let matchedCount = 0;
  let unmatchedCount = 0;

  // Create lookup map of assignments by year (string and number normalized)
  const assignMap = new Map<string, string>();
  assignments.forEach((a) => {
    assignMap.set(String(a.year).trim(), a.championName.trim());
  });

  const updatedCells: YearCell[] = project.cells.map((cell) => {
    const yearKey = String(cell.year).trim();
    if (!assignMap.has(yearKey)) return cell;

    const championName = assignMap.get(yearKey)!;
    if (!championName) {
      // Clear champion if blank in CSV
      return {
        ...cell,
        imageId: null,
        championName: undefined,
        customImageUrl: undefined,
      };
    }

    // Try to find matching image in imageBank (case-insensitive)
    const match = project.imageBank.find(
      (img) =>
        img.name.toLowerCase() === championName.toLowerCase() ||
        img.originalFilename.toLowerCase().replace(/\.[^/.]+$/, '') === championName.toLowerCase()
    );

    if (match) {
      matchedCount++;
      return {
        ...cell,
        imageId: match.id,
        championName: match.name,
        customImageUrl: match.url,
      };
    } else {
      unmatchedCount++;
      return {
        ...cell,
        imageId: null,
        championName: championName,
        customImageUrl: undefined,
      };
    }
  });

  return {
    updatedProject: {
      ...project,
      cells: updatedCells,
      updatedAt: Date.now(),
    },
    matchedCount,
    unmatchedCount,
  };
}
