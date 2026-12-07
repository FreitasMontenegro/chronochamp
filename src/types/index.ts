export interface ImageBankItem {
  id: string;
  name: string; // Stored without file extension, e.g. "Manchester United" instead of "manchester_united.png"
  originalFilename: string;
  url: string; // Base64 or object URL
  dimensions?: { width: number; height: number };
  dateAdded: number;
}

export type AspectRatioPreset =
  | '4:5' // Poster / Instagram (1080x1350) - Matches reference!
  | '9:16' // Vertical Story (1080x1920)
  | '1:1' // Square (1200x1200)
  | '16:9' // Widescreen (1920x1080)
  | 'A4' // Print A4 (2480x3508)
  | 'A3' // Print A3 (3508x4960)
  | 'custom';

export interface CanvasConfig {
  preset: AspectRatioPreset;
  width: number;
  height: number;
  backgroundColor: string;
  backgroundGradient: {
    enabled: boolean;
    type: 'linear' | 'radial';
    color1: string;
    color2: string;
    angle: number; // in degrees
  };
  backgroundImage?: {
    url: string;
    opacity: number;
    blur: number;
    fit: 'cover' | 'contain';
  };
  headerBanner?: {
    enabled: boolean;
    text: string;
    logoUrl?: string;
    textColor: string;
    backgroundColor: string;
    height: number;
  };
}

export interface TitleConfig {
  enabled: boolean;
  text: string;
  subtitle: string;
  fontFamily: string;
  fontSize: number;
  subtitleFontSize: number;
  color: string;
  subtitleColor: string;
  letterSpacing: number;
  lineHeight: number;
  textAlign: 'center' | 'left' | 'right';
  xOffset: number;
  yOffset: number;
  textShadow: boolean;
  shadowColor: string;
  shadowBlur: number;
  topBadgeLogo?: string;
}

export interface YearCell {
  id: string;
  year: string | number;
  imageId: string | null; // ID of ImageBankItem
  customImageUrl?: string;
  championName?: string;
  // Individual override properties (when user tweaks a specific item)
  override?: {
    yearText?: string;
    xOffset?: number;
    yOffset?: number;
    yearFontSize?: number;
    yearColor?: string;
    yearFontFamily?: string;
    imageScale?: number;
    borderColor?: string;
    backgroundColor?: string;
  };
}

export interface GridConfig {
  startYear: number;
  endYear: number;
  yearStep: number;
  columns: number;
  gapX: number;
  gapY: number;
  // Margins
  marginTop: number;
  marginBottom: number;
  marginHorizontal: number;
  // Cell styling
  cellWidth: number;
  cellHeight: number;
  cellBorderRadius: number;
  cellBorderWidth: number;
  cellBorderColor: string;
  cellBackgroundColor: string;
  imageScale: number; // 10% to 100% of cell
  imagePadding: number;
  // Year Typography
  yearFontFamily: string;
  yearFontSize: number;
  yearFontWeight: 'normal' | '600' | '700' | '900';
  yearColor: string;
  yearPosition: 'bottom' | 'top';
  centerLastRow?: boolean; // Center the last row if it has fewer items than columns
  yearSpacing: number;
  yearLetterSpacing: number;
}

export interface SnapGuide {
  type: 'horizontal' | 'vertical';
  position: number;
  start: number;
  end: number;
}

export interface ProjectFolder {
  id: string;
  name: string;
  color?: string; // hex or tailwind color hint
  createdAt: number;
  description?: string;
}

export interface ChampionProjectTrophy {
  projectId: string;
  projectName: string;
  count: number;
  years: (string | number)[];
}

export interface ChampionRanking {
  imageId: string | null;
  name: string;
  url: string;
  count: number;
  years: (string | number)[];
  projectBreakdown?: ChampionProjectTrophy[];
}

export interface ProjectState {
  id: string;
  name: string;
  folderId?: string; // ID of ProjectFolder (or undefined for Default/Geral)
  canvas: CanvasConfig;
  title: TitleConfig;
  grid: GridConfig;
  cells: YearCell[];
  imageBank: ImageBankItem[];
  snapMagnetic: boolean;
  snapTolerance: number;
  createdAt: number;
  updatedAt: number;
}

