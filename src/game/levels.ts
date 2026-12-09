import { ARENA_WIDTH, Brick, BrickKind, LevelDefinition } from './types';

/**
 * Legend for level ASCII maps:
 * '.' = empty
 * 'R' = Coral Red (1 HP)
 * 'A' = Amber Gold (1 HP)
 * 'E' = Emerald Jade (1 HP)
 * 'B' = Cobalt Blue (1 HP)
 * 'P' = Plum Violet (1 HP)
 * 'S' = Armored Steel (2 HP)
 * 'T' = Titanium Brass (3 HP)
 * 'X' = Explosive Prism Core (1 HP, 3x3 blast)
 * '#' = Solid Obsidian (indestructible)
 */
export const LEVELS: LevelDefinition[] = [
  {
    stage: 1,
    name: '序幕矩陣',
    subtitle: '標準棱鏡陣列，適合熱身與掌握反彈角度',
    layout: [
      'BBBBBBBBBB',
      'EEEEEEEEEE',
      'AAAAAAAAAA',
      'RRRRRRRRRR',
      '.PP.XX.PP.',
    ],
  },
  {
    stage: 2,
    name: '雙塔防線',
    subtitle: '裝甲鋼磚護衛核心，擊破引爆點打開缺口',
    layout: [
      'SSSS..SSSS',
      'RXXR..RXXR',
      'BBBB..BBBB',
      'EEEE..EEEE',
      'S..AAAA..S',
      'PP.SSSS.PP',
    ],
  },
  {
    stage: 3,
    name: '鑽石迴廊',
    subtitle: '菱形對稱結構，利用側壁反彈穿透後方',
    layout: [
      '....TT....',
      '...BXXB...',
      '..EEEEEE..',
      '.AA#SS#AA.',
      '..RRRRRR..',
      '...PPPP...',
      '....SS....',
    ],
  },
  {
    stage: 4,
    name: '堡壘核心',
    subtitle: '厚重鈦金前牆與隱藏的連鎖引爆核心',
    layout: [
      'PPPPPPPPPP',
      'B.X.SS.X.B',
      'E.BBBBBB.E',
      'A.RX##XR.A',
      'S.TTTTTT.S',
      '#..SSSS..#',
    ],
  },
  {
    stage: 5,
    name: '終極棱鏡',
    subtitle: '最終試煉：多層裝甲與高能核心的終章陣列',
    layout: [
      'TTTTTTTTTT',
      'S.X.PP.X.S',
      'SBBBBBBBBS',
      'SEEX..XEES',
      'SAAAAAAAA S'.replace(' ', ''),
      '#SSRRRRSS#',
      '..TTTTTT..',
    ],
  },
];

interface BrickStyle {
  kind: BrickKind;
  hp: number;
  color: string;
  highlightColor: string;
  points: number;
}

const CHAR_MAP: Record<string, BrickStyle> = {
  R: { kind: 'standard', hp: 1, color: '#F43F5E', highlightColor: '#FDA4AF', points: 100 },
  A: { kind: 'standard', hp: 1, color: '#F59E0B', highlightColor: '#FDE68A', points: 100 },
  E: { kind: 'standard', hp: 1, color: '#10B981', highlightColor: '#A7F3D0', points: 110 },
  B: { kind: 'standard', hp: 1, color: '#3B82F6', highlightColor: '#BFDBFE', points: 120 },
  P: { kind: 'standard', hp: 1, color: '#8B5CF6', highlightColor: '#DDD6FE', points: 130 },
  S: { kind: 'armored', hp: 2, color: '#64748B', highlightColor: '#CBD5E1', points: 220 },
  T: { kind: 'titanium', hp: 3, color: '#B45309', highlightColor: '#FCD34D', points: 360 },
  X: { kind: 'explosive', hp: 1, color: '#DC2626', highlightColor: '#FCA5A5', points: 250 },
  '#': { kind: 'solid', hp: 999, color: '#1E293B', highlightColor: '#475569', points: 0 },
};

export function buildStageBricks(stageNumber: number, startingId = 1): { bricks: Brick[]; breakableCount: number; nextId: number } {
  const index = Math.max(0, Math.min(LEVELS.length - 1, stageNumber - 1));
  const def = LEVELS[index];
  const cols = 10;
  const sideMargin = 44;
  const gapX = 6;
  const gapY = 7;
  const topOffset = 68;
  const totalPlayWidth = ARENA_WIDTH - sideMargin * 2;
  const brickWidth = (totalPlayWidth - gapX * (cols - 1)) / cols;
  const brickHeight = 26;

  const bricks: Brick[] = [];
  let id = startingId;
  let breakableCount = 0;

  def.layout.forEach((rowStr, rowIdx) => {
    for (let colIdx = 0; colIdx < Math.min(cols, rowStr.length); colIdx++) {
      const ch = rowStr[colIdx];
      const spec = CHAR_MAP[ch];
      if (!spec) continue;

      const x = sideMargin + colIdx * (brickWidth + gapX);
      const y = topOffset + rowIdx * (brickHeight + gapY);

      bricks.push({
        id: id++,
        x,
        y,
        width: brickWidth,
        height: brickHeight,
        kind: spec.kind,
        hp: spec.hp,
        maxHp: spec.hp,
        color: spec.color,
        highlightColor: spec.highlightColor,
        points: spec.points,
        hitFlash: 0,
        row: rowIdx,
        col: colIdx,
      });

      if (spec.kind !== 'solid') {
        breakableCount++;
      }
    }
  });

  return { bricks, breakableCount, nextId: id };
}
