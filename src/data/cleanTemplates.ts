import { ProjectState } from '../types';
import { INITIAL_IMAGE_BANK, generateCells } from './initialData';

export interface CleanTemplateDef {
  id: string;
  name: string;
  tagline: string;
  category: 'Futebol Nacional' | 'Internacional' | 'Pôster Geral' | 'Copas & Torneios';
  aspectRatio: '4:5' | '9:16' | '1:1' | '16:9' | 'A4';
  width: number;
  height: number;
  startYear: number;
  endYear: number;
  yearStep: number;
  columns: number;
  headerBannerText: string;
  title: string;
  subtitle: string;
  fontFamily: string;
  titleFontSize: number;
  subtitleFontSize: number;
  titleColor: string;
  subtitleColor: string;
  bgGradient: {
    color1: string;
    color2: string;
  };
}

export const CLEAN_TEMPLATES: CleanTemplateDef[] = [
  {
    id: 'clean_dark_poster_45',
    name: 'Pôster Premier Dark (Virgem)',
    tagline: 'Layout 4:5 estilo ESPN/Sky Sports escuro, pronto para preencher',
    category: 'Internacional',
    aspectRatio: '4:5',
    width: 1080,
    height: 1350,
    startYear: 1993,
    endYear: 2026,
    yearStep: 1,
    columns: 6,
    headerBannerText: 'CHAMPIONS ARCHIVE  |  HISTÓRIA DO TORNEIO',
    title: 'TODOS OS CAMPEÕES',
    subtitle: 'ERA MODERNA DO CAMPEONATO',
    fontFamily: 'Anton',
    titleFontSize: 54,
    subtitleFontSize: 44,
    titleColor: '#ffffff',
    subtitleColor: '#e2e8f0',
    bgGradient: {
      color1: '#110931',
      color2: '#060312',
    },
  },
  {
    id: 'clean_points_league',
    name: 'Liga de Pontos Corridos',
    tagline: 'Ideal para Brasileirão, La Liga, Serie A ou ligas nacionais (24 edições)',
    category: 'Futebol Nacional',
    aspectRatio: '4:5',
    width: 1080,
    height: 1350,
    startYear: 2003,
    endYear: 2026,
    yearStep: 1,
    columns: 6,
    headerBannerText: 'GALERIA HISTÓRICA  |  PONTOS CORRIDOS',
    title: 'CAMPEÕES DA PRIMEIRA DIVISÃO',
    subtitle: 'HISTÓRICO OFICIAL DAS TEMPORADAS',
    fontFamily: 'Bebas Neue',
    titleFontSize: 60,
    subtitleFontSize: 46,
    titleColor: '#ffffff',
    subtitleColor: '#38bdf8',
    bgGradient: {
      color1: '#071d2b',
      color2: '#020b12',
    },
  },
  {
    id: 'clean_world_cups',
    name: 'Torneio Quadrienal (Copas do Mundo)',
    tagline: 'Salto a cada 4 anos (1930 a 2026), 25 edições em 5 colunas harmoniosas',
    category: 'Copas & Torneios',
    aspectRatio: '4:5',
    width: 1080,
    height: 1350,
    startYear: 1930,
    endYear: 2026,
    yearStep: 4,
    columns: 5,
    headerBannerText: 'HISTÓRIA DAS COPAS  |  QUADRIENAL',
    title: 'TODOS OS CAMPEÕES DO MUNDO',
    subtitle: 'O MAIOR TROFÉU DO PLANETA',
    fontFamily: 'Anton',
    titleFontSize: 52,
    subtitleFontSize: 42,
    titleColor: '#ffffff',
    subtitleColor: '#facc15',
    bgGradient: {
      color1: '#082b1c',
      color2: '#02120a',
    },
  },
  {
    id: 'clean_emerald_classic',
    name: 'Esmeralda Prestige',
    tagline: 'Fundo verde profundo de gramado com dourado metálico para copas continentais',
    category: 'Copas & Torneios',
    aspectRatio: '4:5',
    width: 1080,
    height: 1350,
    startYear: 2000,
    endYear: 2026,
    yearStep: 1,
    columns: 6,
    headerBannerText: 'GLÓRIA ETERNA  |  CONTINENTAL CUP',
    title: 'CONQUISTADORES DA GLÓRIA',
    subtitle: 'A TABELA DOS GRANDES CAMPEÕES',
    fontFamily: 'Oswald',
    titleFontSize: 50,
    subtitleFontSize: 40,
    titleColor: '#ffffff',
    subtitleColor: '#4ade80',
    bgGradient: {
      color1: '#064e3b',
      color2: '#022118',
    },
  },
  {
    id: 'clean_crimson_dynasty',
    name: 'Dinastia Carmesim & Ouro',
    tagline: 'Vermelho escuro imponente, perfeito para basquete, futsal e copas nacionais',
    category: 'Pôster Geral',
    aspectRatio: '4:5',
    width: 1080,
    height: 1350,
    startYear: 2005,
    endYear: 2026,
    yearStep: 1,
    columns: 6,
    headerBannerText: 'HALL OF FAME  |  CAMPEÕES NACIONAIS',
    title: 'DINASTIA DOS CAMPEÕES',
    subtitle: 'REGISTRO DE TODAS AS CONQUISTAS',
    fontFamily: 'Bebas Neue',
    titleFontSize: 58,
    subtitleFontSize: 44,
    titleColor: '#ffffff',
    subtitleColor: '#fbbf24',
    bgGradient: {
      color1: '#4c0519',
      color2: '#1c0209',
    },
  },
  {
    id: 'clean_story_mobile_916',
    name: 'Story / Reel Vertical (9:16)',
    tagline: '1080×1920 pixels perfeito para postar nos stories do Instagram e TikTok',
    category: 'Pôster Geral',
    aspectRatio: '9:16',
    width: 1080,
    height: 1920,
    startYear: 1995,
    endYear: 2026,
    yearStep: 1,
    columns: 4,
    headerBannerText: 'ARQUIVO DIGITAL  |  MOBILE EDITION',
    title: 'LISTA DE CAMPEÕES',
    subtitle: 'TODAS AS TEMPORADAS DISPUTADAS',
    fontFamily: 'Anton',
    titleFontSize: 54,
    subtitleFontSize: 42,
    titleColor: '#ffffff',
    subtitleColor: '#38bdf8',
    bgGradient: {
      color1: '#0f172a',
      color2: '#020617',
    },
  },
];

export function buildProjectFromCleanTemplate(tmpl: CleanTemplateDef): ProjectState {
  const cells = [];
  for (let year = tmpl.startYear; year <= tmpl.endYear; year += tmpl.yearStep) {
    cells.push({
      id: `cell-${year}`,
      year: year,
      imageId: null, // strictly clean! No predefined champions
    });
  }

  // Calculate cell sizes based on aspect ratio & columns
  const is916 = tmpl.aspectRatio === '9:16';
  const cellW = is916 ? 210 : 145;
  const cellH = is916 ? 175 : 135;
  const gapX = is916 ? 22 : 18;
  const gapY = is916 ? 20 : 16;
  const marginTop = is916 ? 280 : 210;

  // Auto center horizontal margin
  const totalGridW = tmpl.columns * cellW + (tmpl.columns - 1) * gapX;
  const marginH = Math.max(30, Math.floor((tmpl.width - totalGridW) / 2));

  return {
    id: 'proj_' + tmpl.id + '_' + Date.now(),
    name: tmpl.name,
    canvas: {
      preset: tmpl.aspectRatio,
      width: tmpl.width,
      height: tmpl.height,
      backgroundColor: tmpl.bgGradient.color2,
      backgroundGradient: {
        enabled: true,
        type: 'linear',
        color1: tmpl.bgGradient.color1,
        color2: tmpl.bgGradient.color2,
        angle: 180,
      },
      headerBanner: {
        enabled: true,
        text: tmpl.headerBannerText,
        textColor: '#94a3b8',
        backgroundColor: '#00000000',
        height: 38,
      },
    },
    title: {
      enabled: true,
      text: tmpl.title,
      subtitle: tmpl.subtitle,
      fontFamily: tmpl.fontFamily,
      fontSize: tmpl.titleFontSize,
      subtitleFontSize: tmpl.subtitleFontSize,
      color: tmpl.titleColor,
      subtitleColor: tmpl.subtitleColor,
      letterSpacing: 1.5,
      lineHeight: 1.05,
      textAlign: 'center',
      xOffset: 0,
      yOffset: is916 ? 70 : 48,
      textShadow: true,
      shadowColor: 'rgba(0, 0, 0, 0.85)',
      shadowBlur: 16,
    },
    grid: {
      startYear: tmpl.startYear,
      endYear: tmpl.endYear,
      yearStep: tmpl.yearStep,
      columns: tmpl.columns,
      gapX,
      gapY,
      marginTop,
      marginBottom: 40,
      marginHorizontal: marginH,
      cellWidth: cellW,
      cellHeight: cellH,
      cellBorderRadius: 10,
      cellBorderWidth: 1.5,
      cellBorderColor: 'rgba(255, 255, 255, 0.16)',
      cellBackgroundColor: 'rgba(255, 255, 255, 0.03)',
      imageScale: 78,
      imagePadding: 8,
      yearFontFamily: tmpl.fontFamily,
      yearFontSize: is916 ? 24 : 20,
      yearFontWeight: '700',
      yearColor: '#ffffff',
      yearPosition: 'bottom',
      centerLastRow: true,
      yearSpacing: 6,
      yearLetterSpacing: 1,
    },
    cells,
    imageBank: INITIAL_IMAGE_BANK, // Keep the stock bank ready for user convenience
    snapMagnetic: true,
    snapTolerance: 10,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}
