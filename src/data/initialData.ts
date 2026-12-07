import { ProjectState, ImageBankItem, YearCell } from '../types';

// Helper to generate SVG Data URIs for premier league badges
function createBadgeSvg(name: string, bg: string, accent: string, text: string, iconSymbol: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
    <defs>
      <radialGradient id="grad-${name.replace(/\s+/g, '')}" cx="50%" cy="30%" r="70%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.3"/>
        <stop offset="100%" stop-color="${bg}"/>
      </radialGradient>
      <filter id="shadow-${name.replace(/\s+/g, '')}" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000" flood-opacity="0.4"/>
      </filter>
    </defs>
    <!-- Outer Shield / Circle -->
    <circle cx="100" cy="100" r="92" fill="url(#grad-${name.replace(/\s+/g, '')})" stroke="${accent}" stroke-width="6" filter="url(#shadow-${name.replace(/\s+/g, '')})"/>
    <circle cx="100" cy="100" r="82" fill="none" stroke="${accent}" stroke-width="1.5" stroke-dasharray="3,3" opacity="0.6"/>
    <!-- Central Icon/Symbol -->
    ${iconSymbol}
    <!-- Label -->
    <path id="curve-${name.replace(/\s+/g, '')}" d="M 30,100 A 70,70 0 0,0 170,100" fill="none"/>
    <text font-family="'Montserrat', sans-serif" font-size="13" font-weight="900" fill="#ffffff" letter-spacing="1.5">
      <textPath href="#curve-${name.replace(/\s+/g, '')}" startOffset="50%" text-anchor="middle">
        ${text.toUpperCase()}
      </textPath>
    </text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const INITIAL_IMAGE_BANK: ImageBankItem[] = [
  {
    id: 'man_united',
    name: 'Manchester United',
    originalFilename: 'manchester_united.png',
    url: createBadgeSvg(
      'man_united',
      '#DA291C',
      '#FBE122',
      'MAN UTD',
      `<g transform="translate(100, 92) scale(0.65)" text-anchor="middle">
        <path d="M-30,-20 C-30,-45 30,-45 30,-20 C30,30 0,55 -30,-20 Z" fill="#FBE122"/>
        <circle cx="0" cy="-5" r="14" fill="#DA291C"/>
        <!-- Devil Trident -->
        <path d="M-15,-25 L-15,-5 M15,-25 L15,-5 M0,-35 L0,20 M-15,-15 L15,-15" stroke="#FBE122" stroke-width="5" stroke-linecap="round"/>
        <polygon points="-8,25 0,40 8,25" fill="#DA291C"/>
      </g>`
    ),
    dateAdded: Date.now() - 60000,
  },
  {
    id: 'arsenal',
    name: 'Arsenal',
    originalFilename: 'arsenal.png',
    url: createBadgeSvg(
      'arsenal',
      '#EF0107',
      '#9C824A',
      'ARSENAL',
      `<g transform="translate(100, 95) scale(0.7)" text-anchor="middle">
        <!-- Cannon -->
        <rect x="-42" y="-12" width="70" height="24" rx="6" fill="#9C824A" stroke="#023474" stroke-width="3"/>
        <circle cx="-10" cy="18" r="22" fill="#023474" stroke="#9C824A" stroke-width="4"/>
        <circle cx="-10" cy="18" r="7" fill="#9C824A"/>
        <polygon points="26,-15 42,-12 42,12 26,15" fill="#9C824A"/>
      </g>`
    ),
    dateAdded: Date.now() - 50000,
  },
  {
    id: 'chelsea',
    name: 'Chelsea',
    originalFilename: 'chelsea.png',
    url: createBadgeSvg(
      'chelsea',
      '#034694',
      '#DBA111',
      'CHELSEA',
      `<g transform="translate(100, 96) scale(0.7)" text-anchor="middle">
        <!-- Lion Rampant -->
        <path d="M-15,35 C-25,10 -10,-10 5,-25 C15,-35 25,-25 20,-15 C15,-5 25,10 15,25 C5,40 -5,45 -15,35 Z" fill="#DBA111"/>
        <!-- Staff -->
        <line x1="-20" y1="-30" x2="-5" y2="40" stroke="#EE242C" stroke-width="5" stroke-linecap="round"/>
        <circle cx="-20" cy="-30" r="7" fill="#EE242C"/>
      </g>`
    ),
    dateAdded: Date.now() - 40000,
  },
  {
    id: 'man_city',
    name: 'Manchester City',
    originalFilename: 'manchester_city.png',
    url: createBadgeSvg(
      'man_city',
      '#6CABDD',
      '#1C2C5B',
      'MAN CITY',
      `<g transform="translate(100, 95) scale(0.7)" text-anchor="middle">
        <!-- Golden Ship and Rose -->
        <path d="M-35,-10 L35,-10 L25,15 L-25,15 Z" fill="#FFFFFF" stroke="#1C2C5B" stroke-width="3"/>
        <path d="M-2,-30 L-2,-10 M-2,-25 L18,-18 L-2,-12" fill="#FFFFFF" stroke="#1C2C5B" stroke-width="3"/>
        <!-- Red Rose of Lancashire -->
        <circle cx="0" cy="28" r="14" fill="#DA291C" stroke="#FFFFFF" stroke-width="2"/>
        <circle cx="0" cy="28" r="5" fill="#FBE122"/>
      </g>`
    ),
    dateAdded: Date.now() - 30000,
  },
  {
    id: 'liverpool',
    name: 'Liverpool',
    originalFilename: 'liverpool.png',
    url: createBadgeSvg(
      'liverpool',
      '#C8102E',
      '#00B2A9',
      'LIVERPOOL',
      `<g transform="translate(100, 95) scale(0.7)" text-anchor="middle">
        <!-- Liverbird -->
        <path d="M-12,30 C-20,10 -25,-10 -10,-28 C0,-35 15,-20 18,-5 C20,10 5,20 12,35 Z" fill="#F6EB61"/>
        <path d="M-10,-28 C-25,-25 -20,-15 -15,-10" stroke="#00B2A9" stroke-width="4" fill="none"/>
        <circle cx="-6" cy="-22" r="3" fill="#C8102E"/>
      </g>`
    ),
    dateAdded: Date.now() - 20000,
  },
  {
    id: 'blackburn',
    name: 'Blackburn Rovers',
    originalFilename: 'blackburn_rovers.png',
    url: createBadgeSvg(
      'blackburn',
      '#009FE3',
      '#E30613',
      'BLACKBURN',
      `<g transform="translate(100, 95) scale(0.7)" text-anchor="middle">
        <!-- Red Rose -->
        <circle cx="0" cy="0" r="28" fill="#E30613" stroke="#FFFFFF" stroke-width="3"/>
        <circle cx="0" cy="0" r="12" fill="#FFD100"/>
        <path d="M-18,-18 L-30,-25 M18,-18 L30,-25 M0,28 L0,42" stroke="#009245" stroke-width="5" stroke-linecap="round"/>
      </g>`
    ),
    dateAdded: Date.now() - 10000,
  },
  {
    id: 'leicester',
    name: 'Leicester City',
    originalFilename: 'leicester_city.png',
    url: createBadgeSvg(
      'leicester',
      '#003090',
      '#FDBE11',
      'LEICESTER',
      `<g transform="translate(100, 95) scale(0.7)" text-anchor="middle">
        <!-- Fox Head -->
        <polygon points="-30,-15 0,35 30,-15 15,-30 0,-15 -15,-30" fill="#FDBE11" stroke="#FFFFFF" stroke-width="2"/>
        <circle cx="-10" cy="-5" r="4" fill="#003090"/>
        <circle cx="10" cy="-5" r="4" fill="#003090"/>
        <polygon points="-4,22 0,28 4,22" fill="#003090"/>
      </g>`
    ),
    dateAdded: Date.now() - 5000,
  },
];

// Historical mapping for Premier League 1993 - 2026
const PREMIER_LEAGUE_CHAMPIONS: Record<number, string> = {
  1993: 'man_united',
  1994: 'man_united',
  1995: 'blackburn',
  1996: 'man_united',
  1997: 'man_united',
  1998: 'arsenal',
  1999: 'man_united',
  2000: 'man_united',
  2001: 'man_united',
  2002: 'arsenal',
  2003: 'man_united',
  2004: 'arsenal',
  2005: 'chelsea',
  2006: 'chelsea',
  2007: 'man_united',
  2008: 'man_united',
  2009: 'man_united',
  2010: 'chelsea',
  2011: 'man_united',
  2012: 'man_city',
  2013: 'man_united',
  2014: 'man_city',
  2015: 'chelsea',
  2016: 'leicester',
  2017: 'chelsea',
  2018: 'man_city',
  2019: 'man_city',
  2020: 'liverpool',
  2021: 'man_city',
  2022: 'man_city',
  2023: 'man_city',
  2024: 'man_city',
  2025: 'liverpool',
  2026: 'arsenal',
};

export function generateCells(startYear: number, endYear: number, step: number, existingBank: ImageBankItem[]): YearCell[] {
  const cells: YearCell[] = [];
  const bankMap = new Map(existingBank.map((item) => [item.id, item]));

  for (let year = startYear; year <= endYear; year += step) {
    const historicalBadgeId = PREMIER_LEAGUE_CHAMPIONS[year];
    const imageItem = historicalBadgeId ? bankMap.get(historicalBadgeId) : undefined;

    cells.push({
      id: `cell-${year}`,
      year: year,
      imageId: imageItem ? imageItem.id : null,
      championName: imageItem ? imageItem.name : undefined,
    });
  }
  return cells;
}

export const DEFAULT_PROJECT: ProjectState = {
  id: 'premier-league-champions',
  name: 'Campeões Premier League',
  canvas: {
    preset: '4:5',
    width: 1080,
    height: 1350,
    backgroundColor: '#0c0824',
    backgroundGradient: {
      enabled: true,
      type: 'linear',
      color1: '#110931',
      color2: '#060312',
      angle: 180,
    },
    headerBanner: {
      enabled: true,
      text: 'ESPN  |  PREMIER LEAGUE',
      textColor: '#94a3b8',
      backgroundColor: '#00000000',
      height: 38,
    },
  },
  title: {
    enabled: true,
    text: 'TODOS OS CAMPEÕES INGLESES',
    subtitle: 'DA ERA PREMIER LEAGUE',
    fontFamily: 'Anton',
    fontSize: 54,
    subtitleFontSize: 46,
    color: '#ffffff',
    subtitleColor: '#ffffff',
    letterSpacing: 1.5,
    lineHeight: 1.05,
    textAlign: 'center',
    xOffset: 0,
    yOffset: 48,
    textShadow: true,
    shadowColor: 'rgba(0, 0, 0, 0.85)',
    shadowBlur: 16,
  },
  grid: {
    startYear: 1993,
    endYear: 2026,
    yearStep: 1,
    columns: 6,
    gapX: 18,
    gapY: 16,
    marginTop: 210,
    marginBottom: 40,
    marginHorizontal: 40,
    cellWidth: 145,
    cellHeight: 135,
    cellBorderRadius: 10,
    cellBorderWidth: 1.5,
    cellBorderColor: 'rgba(255, 255, 255, 0.16)',
    cellBackgroundColor: 'rgba(255, 255, 255, 0.03)',
    imageScale: 78,
    imagePadding: 8,
    yearFontFamily: 'Anton',
    yearFontSize: 20,
    yearFontWeight: '700',
    yearColor: '#ffffff',
    yearPosition: 'bottom',
    centerLastRow: true,
    yearSpacing: 6,
    yearLetterSpacing: 1,
  },
  cells: generateCells(1993, 2026, 1, INITIAL_IMAGE_BANK),
  imageBank: INITIAL_IMAGE_BANK,
  snapMagnetic: true,
  snapTolerance: 10,
  createdAt: Date.now(),
  updatedAt: Date.now(),
};
