import React, { useEffect, useState } from 'react';
import {
  Play,
  Square,
  RotateCcw,
  Bot,
  Radar,
  Droplets,
  Sparkles,
} from 'lucide-react';
import { pickText } from '../../data/languages';
import { LanguageCode, LocalizedText } from '../../types/curriculum';
import { tr } from '../../data/uiTranslations';

interface Props {
  language: LanguageCode;
  bridgeMode: boolean;
}

type RoverCommand = 'FWD' | 'LEFT' | 'RIGHT' | 'SCAN' | 'WATER';
type Direction = 'E' | 'S' | 'W' | 'N';

const COLS = 6;
const ROWS = 4;
const OBSTACLES = [
  { x: 2, y: 1 },
  { x: 3, y: 3 },
];
const CROPS = [
  { x: 4, y: 1 },
  { x: 5, y: 2 },
];

const CMD_LABELS: Record<RoverCommand, LocalizedText> = {
  FWD: { en: 'Move Forward', ha: 'Matsa Gaba', yo: 'Lọ Síwájú', ig: 'Gaa n’Ihu', pcm: 'Go Front' },
  LEFT: { en: 'Turn Left', ha: 'Juya Hagu', yo: 'Yí sí Òsì', ig: 'Tụgharịa Ekpe', pcm: 'Turn Left' },
  RIGHT: { en: 'Turn Right', ha: 'Juya Dama', yo: 'Yí sí Ọ̀tún', ig: 'Tụgharịa Nri', pcm: 'Turn Right' },
  SCAN: { en: 'Scan Sensor', ha: 'Bincika da Sensor', yo: 'Ṣàyẹ̀wò Sẹ́ńsọ̀', ig: 'Nyochaa Sensọ', pcm: 'Check Sensor' },
  WATER: { en: 'Water Crop', ha: 'Ba Shuka Ruwa', yo: 'Bomi Rin Ọ̀gbìn', ig: 'Gbaa Ihe Ubi Mmiri', pcm: 'Pour Crop Wota' },
};

const PRESET_AVOID_OBSTACLE: RoverCommand[] = [
  'FWD',
  'SCAN',
  'RIGHT',
  'FWD',
  'LEFT',
  'FWD',
  'FWD',
  'FWD',
  'LEFT',
  'FWD',
  'WATER',
];

const PRESET_IRRIGATION: RoverCommand[] = [
  'FWD',
  'RIGHT',
  'FWD',
  'LEFT',
  'FWD',
  'FWD',
  'FWD',
  'FWD',
  'WATER',
];

function stepDelta(dir: Direction): { dx: number; dy: number } {
  switch (dir) {
    case 'E':
      return { dx: 1, dy: 0 };
    case 'S':
      return { dx: 0, dy: 1 };
    case 'W':
      return { dx: -1, dy: 0 };
    case 'N':
      return { dx: 0, dy: -1 };
  }
}

function rotateDir(dir: Direction, turn: 'LEFT' | 'RIGHT'): Direction {
  const order: Direction[] = ['N', 'E', 'S', 'W'];
  const idx = order.indexOf(dir);
  return order[(idx + (turn === 'RIGHT' ? 1 : 3)) % 4];
}

function isObstacle(x: number, y: number): boolean {
  return OBSTACLES.some((o) => o.x === x && o.y === y);
}

export const RoboticsDemoLab: React.FC<Props> = ({ language, bridgeMode }) => {
  const [program, setProgram] = useState<RoverCommand[]>(PRESET_AVOID_OBSTACLE);
  const [pos, setPos] = useState({ x: 0, y: 1 });
  const [dir, setDir] = useState<Direction>('E');
  const [stepIdx, setStepIdx] = useState<number>(-1);
  const [isRunning, setIsRunning] = useState(false);
  const [wateredKeys, setWateredKeys] = useState<string[]>([]);
  const [statusLog, setStatusLog] = useState<string>('');

  const { dx, dy } = stepDelta(dir);
  const frontX = pos.x + dx;
  const frontY = pos.y + dy;
  const frontBlocked =
    frontX < 0 ||
    frontX >= COLS ||
    frontY < 0 ||
    frontY >= ROWS ||
    isObstacle(frontX, frontY);

  const resetRover = () => {
    setIsRunning(false);
    setStepIdx(-1);
    setPos({ x: 0, y: 1 });
    setDir('E');
    setWateredKeys([]);
    setStatusLog(
      pickText(
        {
          en: 'Rover ready at Start (0,1). Press Run Demonstration!',
          ha: 'Robot yana shiri a (0,1). Danna Gudanar da Gwaji!',
          yo: 'Róbọ́ọ̀tì ti ṣetán ní (0,1). Tẹ Ṣe Àfihàn Ìṣe!',
          ig: 'Rọbọtị dị njikere na (0,1). Pịa Gbaa Nlereanya!',
          pcm: 'Rover don ready for Start (0,1). Press Run Demo!',
        },
        language
      )
    );
  };

  useEffect(() => {
    if (!isRunning) return;
    if (stepIdx >= program.length - 1) {
      setIsRunning(false);
      return;
    }

    const timer = window.setTimeout(() => {
      const nextIdx = stepIdx + 1;
      const cmd = program[nextIdx];
      setStepIdx(nextIdx);

      if (cmd === 'LEFT' || cmd === 'RIGHT') {
        setDir((prev) => rotateDir(prev, cmd));
        setStatusLog(`${pickText(CMD_LABELS[cmd], language)} → Heading updated`);
      } else if (cmd === 'FWD') {
        setPos((prev) => {
          const d = stepDelta(dir);
          const nx = prev.x + d.dx;
          const ny = prev.y + d.dy;
          if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS || isObstacle(nx, ny)) {
            setStatusLog(
              pickText(
                {
                  en: 'Safety Stop! Ultrasonic sensor prevented collision.',
                  ha: 'Tsayawar Tsaro! Sensor ya hana karo da dutse.',
                  yo: 'Ìdádúró Ààbò! Sẹ́ńsọ̀ dènà ìkọlù.',
                  ig: 'Nkwụsị Nchekwa! Sensọ gbochiri nkụkọ.',
                  pcm: 'Safety Stop! Sensor see stone make rover no jam!',
                },
                language
              )
            );
            return prev;
          }
          setStatusLog(`${pickText(CMD_LABELS.FWD, language)} → (${nx}, ${ny})`);
          return { x: nx, y: ny };
        });
      } else if (cmd === 'SCAN') {
        setStatusLog(
          frontBlocked
            ? pickText(
                {
                  en: 'Ultrasonic Scan: Obstacle detected 1 cell ahead!',
                  ha: 'Binciken Sensor: An gano cikas a gaba!',
                  yo: 'Àyẹ̀wò Sẹ́ńsọ̀: A rí ìdènà níwájú!',
                  ig: 'Nnyocha Sensọ: Ahụrụ ihe mgbochi n’ihu!',
                  pcm: 'Sensor Eye: Stone or block dey front!',
                },
                language
              )
            : pickText(
                {
                  en: 'Ultrasonic Scan: Path ahead is clear.',
                  ha: 'Binciken Sensor: Hanyar gaba a buɗe take.',
                  yo: 'Àyẹ̀wò Sẹ́ńsọ̀: Ọ̀nà iwájú ṣí sílẹ̀.',
                  ig: 'Nnyocha Sensọ: Ụzọ ihu dị mma.',
                  pcm: 'Sensor Eye: Road for front clear.',
                },
                language
              )
        );
      } else if (cmd === 'WATER') {
        const key = `${pos.x},${pos.y}`;
        setWateredKeys((prev) => (prev.includes(key) ? prev : [...prev, key]));
        setStatusLog(
          pickText(
            {
              en: `Pump Activated! Watering plot (${pos.x}, ${pos.y}).`,
              ha: `An kunna famfo! Ana shayar da shuka a (${pos.x}, ${pos.y}).`,
              yo: `Pọ́ọ̀ǹpù Ṣiṣẹ́! Bomi rin oko ní (${pos.x}, ${pos.y}).`,
              ig: `Pọmpụ Na-arụ! Na-agba ubi mmiri na (${pos.x}, ${pos.y}).`,
              pcm: `Pump Don On! Pouring wota on crop at (${pos.x}, ${pos.y}).`,
            },
            language
          )
        );
      }
    }, 620);

    return () => window.clearTimeout(timer);
  }, [isRunning, stepIdx, program, dir, pos, frontBlocked, language]);

  const startDemo = () => {
    setPos({ x: 0, y: 1 });
    setDir('E');
    setWateredKeys([]);
    setStepIdx(-1);
    setIsRunning(true);
  };

  const title = pickText(
    {
      en: 'Live Robotics Demonstration: Autonomous Solar Agri-Bot',
      ha: 'Gwajin Robot Kai Tsaye: Motar Gona Mai Aiki da Rana',
      yo: 'Àfihàn Róbọ́ọ̀tì Lọ́wọ́lọ́wọ́: Ẹ̀rọ Oko Oòrùn Aládàáṣe',
      ig: 'Nlereanya Robotics Dị Ndụ: Igwe Ubi Anyanwụ',
      pcm: 'Live Robot Demo: Smart Solar Farm-Bot',
    },
    language
  );

  const dirArrow = dir === 'E' ? '→' : dir === 'S' ? '↓' : dir === 'W' ? '←' : '↑';

  return (
    <div className="space-y-4 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="flex items-center gap-2 font-semibold text-stone-900">
            <Bot className="h-5 w-5 text-emerald-700" />
            <span>{title}</span>
          </h4>
          {bridgeMode && language !== 'en' && (
            <p className="text-xs text-stone-500">
              {tr('englishExamBridgePrefix', language)}: Live Robotics Sensor → Algorithm → Actuator Simulation
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setProgram(PRESET_AVOID_OBSTACLE);
              resetRover();
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {pickText(
              {
                en: 'Auto-Avoid Obstacle Demo',
                ha: 'Gwajin Guje wa Cikas',
                yo: 'Àpẹẹrẹ Yíyẹra fún Ìdènà',
                ig: 'Nlereanya Izere Ihe Mgbochi',
                pcm: 'Auto-Dodge Stone Demo',
              },
              language
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setProgram(PRESET_IRRIGATION);
              resetRover();
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            <Droplets className="h-3.5 w-3.5" />
            {pickText(
              {
                en: 'Solar Irrigation Path',
                ha: 'Hanyar Shayar da Shuka',
                yo: 'Ọ̀nà Bíbomi Rin Oko',
                ig: 'Ụzọ Ịgba Ihe Ubi Mmiri',
                pcm: 'Solar Farm Water Road',
              },
              language
            )}
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Arena Stage */}
        <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
          <div className="grid grid-cols-6 gap-1.5 rounded-xl bg-amber-50/70 p-2.5 border border-amber-200">
            {Array.from({ length: ROWS * COLS }).map((_, i) => {
              const x = i % COLS;
              const y = Math.floor(i / COLS);
              const isRover = pos.x === x && pos.y === y;
              const hasObstacle = isObstacle(x, y);
              const isCrop = CROPS.some((c) => c.x === x && c.y === y);
              const isWatered = wateredKeys.includes(`${x},${y}`);
              const isSensorCell = frontX === x && frontY === y;

              return (
                <div
                  key={`${x}-${y}`}
                  className={`relative flex h-14 items-center justify-center rounded-lg border text-xs font-bold transition-all ${
                    isRover
                      ? 'border-emerald-700 bg-emerald-700 text-white shadow-sm'
                      : hasObstacle
                        ? 'border-stone-500 bg-stone-600 text-white'
                        : isWatered
                          ? 'border-cyan-500 bg-cyan-100 text-cyan-900'
                          : isCrop
                            ? 'border-emerald-400 bg-emerald-100 text-emerald-900'
                            : isSensorCell
                              ? 'border-amber-400 bg-amber-100/80 text-amber-900'
                              : 'border-amber-200/70 bg-white text-stone-400'
                  }`}
                >
                  {isRover ? (
                    <div className="flex flex-col items-center leading-none">
                      <Bot className="h-5 w-5" />
                      <span className="text-[10px]">{dirArrow}</span>
                    </div>
                  ) : hasObstacle ? (
                    <span>🪨</span>
                  ) : isCrop ? (
                    <span>{isWatered ? '💧🌱' : '🌱'}</span>
                  ) : isSensorCell ? (
                    <Radar className="h-4 w-4 text-amber-600 animate-pulse" />
                  ) : (
                    <span className="text-[10px]">
                      {x},{y}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Live Sensor & Telemetry */}
          <div className="grid grid-cols-3 gap-2 rounded-lg bg-stone-50 p-2.5 text-center text-xs">
            <div>
              <div className="text-stone-500">
                {pickText({ en: 'Position', ha: 'Matsayi', yo: 'Ipò', ig: 'Ọnọdụ', pcm: 'Place' }, language)}
              </div>
              <div className="font-bold text-stone-900">
                ({pos.x}, {pos.y}) {dirArrow}
              </div>
            </div>
            <div>
              <div className="text-stone-500">
                {pickText({ en: 'Ultrasonic Sensor', ha: 'Na’urar Sensor', yo: 'Sẹ́ńsọ̀', ig: 'Sensọ', pcm: 'Eye Sensor' }, language)}
              </div>
              <div className={`font-bold ${frontBlocked ? 'text-rose-700' : 'text-emerald-700'}`}>
                {frontBlocked
                  ? pickText({ en: 'Obstacle!', ha: 'Cikas!', yo: 'Ìdènà!', ig: 'Mgbochi!', pcm: 'Block!' }, language)
                  : pickText({ en: 'Clear', ha: 'A Buɗe', yo: 'Ṣí Sílẹ̀', ig: 'Dị Mma', pcm: 'Clear' }, language)}
              </div>
            </div>
            <div>
              <div className="text-stone-500">
                {pickText({ en: 'Watered', ha: 'An Shayar', yo: 'Tí a Bomi', ig: 'Agbara Mmiri', pcm: 'Wota Pour' }, language)}
              </div>
              <div className="font-bold text-blue-700">{wateredKeys.length}</div>
            </div>
          </div>

          {statusLog && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
              {statusLog}
            </div>
          )}
        </div>

        {/* Command Builder & Live Execution Queue */}
        <div className="flex flex-col justify-between space-y-3 rounded-xl border border-stone-200 bg-white p-4">
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wide text-stone-500">
              {pickText(
                {
                  en: '1. Add Robot Commands (Algorithm Blocks)',
                  ha: '1. Ƙara Umarnin Robot (Algorithm)',
                  yo: '1. Fi Àṣẹ Róbọ́ọ̀tì Kún (Algorithm)',
                  ig: '1. Tinye Iwu Rọbọtị (Algorithm)',
                  pcm: '1. Add Robot Order (Algorithm)',
                },
                language
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['FWD', 'LEFT', 'RIGHT', 'SCAN', 'WATER'] as RoverCommand[]).map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  disabled={isRunning}
                  onClick={() => setProgram((prev) => [...prev, cmd])}
                  className="rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-stone-800 hover:bg-emerald-50 hover:border-emerald-300 disabled:opacity-50"
                >
                  + {pickText(CMD_LABELS[cmd], language)}
                </button>
              ))}
            </div>

            <div className="text-xs font-bold uppercase tracking-wide text-stone-500 pt-1">
              {pickText(
                {
                  en: '2. Execution Sequence',
                  ha: '2. Jerin Aikin Robot',
                  yo: '2. Ìtẹ̀léra Àṣẹ',
                  ig: '2. Usoro Mmegharị',
                  pcm: '2. Step Line-Up',
                },
                language
              )}{' '}
              ({program.length})
            </div>

            <div className="flex flex-wrap gap-1.5 rounded-xl border border-stone-200 bg-stone-50 p-3 min-h-[76px]">
              {program.map((cmd, idx) => (
                <button
                  key={`${cmd}-${idx}`}
                  type="button"
                  disabled={isRunning}
                  onClick={() => setProgram((prev) => prev.filter((_, i) => i !== idx))}
                  title="Click to remove"
                  className={`rounded-md px-2 py-1 text-xs font-bold transition ${
                    idx === stepIdx
                      ? 'bg-amber-400 text-stone-950 ring-2 ring-amber-600'
                      : idx < stepIdx
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-white border border-stone-300 text-stone-700'
                  }`}
                >
                  {idx + 1}. {pickText(CMD_LABELS[cmd], language)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-stone-100 pt-3">
            {!isRunning ? (
              <button
                type="button"
                disabled={program.length === 0}
                onClick={startDemo}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-40"
              >
                <Play className="h-3.5 w-3.5" />
                {tr('runDemoBtn', language)}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsRunning(false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                <Square className="h-3.5 w-3.5" />
                {tr('stopDemoBtn', language)}
              </button>
            )}
            <button
              type="button"
              onClick={resetRover}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {tr('resetBtn', language)}
            </button>
            <button
              type="button"
              disabled={isRunning}
              onClick={() => setProgram([])}
              className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 disabled:opacity-40"
            >
              {pickText({ en: 'Clear Steps', ha: 'Share Matakai', yo: 'Pa Àṣẹ Rẹ́', ig: 'Hichaa', pcm: 'Clear Steps' }, language)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
