import { useId } from "react";

function Sparkle({
  cx,
  cy,
  r = 4,
  opacity = 0.85,
  color = "#e9d5ff",
}: {
  cx: number;
  cy: number;
  r?: number;
  opacity?: number;
  color?: string;
}) {
  const inner = r * 0.24;
  const d = [
    `M ${cx} ${cy - r}`,
    `Q ${cx + inner} ${cy - inner} ${cx + r} ${cy}`,
    `Q ${cx + inner} ${cy + inner} ${cx} ${cy + r}`,
    `Q ${cx - inner} ${cy + inner} ${cx - r} ${cy}`,
    `Q ${cx - inner} ${cy - inner} ${cx} ${cy - r}`,
    "Z",
  ].join(" ");
  return <path d={d} fill={color} opacity={opacity} />;
}

function LeafCluster({
  idPrefix,
  transform,
  opacity = 0.45,
}: {
  idPrefix: string;
  transform: string;
  opacity?: number;
}) {
  return (
    <g transform={transform} opacity={opacity}>
      <path
        d="M 24 72 Q 16 40 34 8 Q 48 42 24 72 Z"
        fill={`url(#${idPrefix}-leafA)`}
      />
      <path
        d="M 24 72 Q 2 52 2 22 Q 24 38 24 72 Z"
        fill={`url(#${idPrefix}-leafB)`}
      />
      <path
        d="M 24 72 Q 44 54 56 28 Q 34 40 24 72 Z"
        fill={`url(#${idPrefix}-leafA)`}
      />
      <path
        d="M 24 72 Q 46 68 62 52 Q 40 54 24 72 Z"
        fill={`url(#${idPrefix}-leafB)`}
      />
    </g>
  );
}

function OpenBookArt({ idPrefix }: { idPrefix: string }) {
  return (
    <g>
      {/* Orbital halo */}
      <ellipse
        cx="0"
        cy="-18"
        rx="68"
        ry="15"
        fill="none"
        stroke={`url(#${idPrefix}-orbit)`}
        strokeWidth="1.2"
        transform="rotate(-4)"
      />

      {/* Dark book cover base */}
      <path
        d="M -68 18 L -4 34 L 68 14 L 54 -6 L -4 8 L -54 -4 Z"
        fill={`url(#${idPrefix}-cover)`}
      />
      <path
        d="M -68 18 L -66 23 L -4 38 L 68 18 L 68 14 L -4 34 Z"
        fill="#13103a"
      />

      {/* Page stack thickness */}
      <path
        d="M -61 14 Q -32 20 -4 30 Q 26 18 61 11 L 58 4 Q 26 12 -4 24 Q -32 14 -58 7 Z"
        fill={`url(#${idPrefix}-stack)`}
      />

      {/* Left page */}
      <path
        d="M -58 8 Q -30 -4 -4 14 L -4 26 Q -30 12 -60 15 Z"
        fill={`url(#${idPrefix}-pageLeft)`}
      />
      <path
        d="M -52 -4 Q -26 -14 -4 8 L -4 23 Q -28 8 -58 10 Z"
        fill={`url(#${idPrefix}-pageTopLeft)`}
      />

      {/* Right page */}
      <path
        d="M 58 6 Q 30 -6 4 14 L 4 26 Q 30 10 60 12 Z"
        fill={`url(#${idPrefix}-pageRight)`}
      />
      <path
        d="M 50 -7 Q 25 -16 4 8 L 4 23 Q 28 7 58 8 Z"
        fill={`url(#${idPrefix}-pageTopRight)`}
      />

      {/* Spine crease */}
      <path
        d="M -4 8 Q 0 11 4 8 L 4 24 Q 0 27 -4 24 Z"
        fill={`url(#${idPrefix}-spine)`}
      />
      <ellipse cx="0" cy="27" rx="6" ry="3.2" fill="#0f0c2e" />

      {/* Subtle page lines */}
      <g stroke="#7c6be6" strokeWidth="1.2" strokeLinecap="round" opacity="0.28">
        <path d="M -42 -2 Q -25 -5 -12 5" fill="none" />
        <path d="M -44 3 Q -27 0 -13 10" fill="none" />
        <path d="M 12 4 Q 25 -6 41 -4" fill="none" />
        <path d="M 13 9 Q 27 0 43 1" fill="none" />
      </g>
    </g>
  );
}

/**
 * Full-popup atmospheric dark indigo/purple wave backdrop matching the ReadTrack welcome aesthetic.
 */
export function PopupBackdrop() {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
      preserveAspectRatio="none"
      viewBox="0 0 400 600"
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#121433" />
          <stop offset="45%" stopColor="#0c0e23" />
          <stop offset="100%" stopColor="#090a1a" />
        </linearGradient>
        <radialGradient id={`${uid}-glowTop`} cx="58%" cy="18%" r="55%">
          <stop offset="0%" stopColor="#6d3df5" stopOpacity="0.22" />
          <stop offset="55%" stopColor="#3b228c" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#0c0e23" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-glowBot`} cx="22%" cy="88%" r="48%">
          <stop offset="0%" stopColor="#4338ca" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#090a1a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-wave1`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#261c5c" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#121233" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id={`${uid}-leafA`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#4f6ef7" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#1e1b5e" stopOpacity="0.15" />
        </linearGradient>
        <linearGradient id={`${uid}-leafB`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6366f1" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#1b164d" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      <rect width="400" height="600" fill={`url(#${uid}-bg)`} />
      <rect width="400" height="600" fill={`url(#${uid}-glowTop)`} />
      <rect width="400" height="600" fill={`url(#${uid}-glowBot)`} />

      {/* Sweeping organic waves */}
      <path
        d="M -20 130 Q 130 60 270 120 T 430 75 L 430 0 L -20 0 Z"
        fill={`url(#${uid}-wave1)`}
        opacity="0.45"
      />
      <path
        d="M -20 510 Q 110 435 235 485 T 425 430 L 425 620 L -20 620 Z"
        fill={`url(#${uid}-wave1)`}
        opacity="0.7"
      />
      <path
        d="M -20 555 Q 150 490 290 540 T 425 505 L 425 620 L -20 620 Z"
        fill="#151238"
        opacity="0.65"
      />

      {/* Corner botanical accent */}
      <LeafCluster idPrefix={uid} opacity={0.42} transform="translate(322, 512) scale(1.15)" />
    </svg>
  );
}

/**
 * Centerpiece glowing open book illustration for the signed-out Welcome / Account view.
 */
export function WelcomeBookIllustration() {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      aria-hidden="true"
      className="mx-auto block h-[156px] w-[300px] select-none overflow-visible"
      viewBox="0 0 300 156"
    >
      <defs>
        <radialGradient id={`${uid}-halo`} cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.58" />
          <stop offset="42%" stopColor="#6340e8" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#121433" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-bookGlow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.7" />
          <stop offset="65%" stopColor="#7c3aed" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-orbit`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.08" />
          <stop offset="28%" stopColor="#ddd6fe" stopOpacity="0.7" />
          <stop offset="72%" stopColor="#a78bfa" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#6366f1" stopOpacity="0.06" />
        </linearGradient>
        <linearGradient id={`${uid}-cover`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2c1f6e" />
          <stop offset="100%" stopColor="#121036" />
        </linearGradient>
        <linearGradient id={`${uid}-stack`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#5b46d9" />
          <stop offset="50%" stopColor="#8b74ff" />
          <stop offset="100%" stopColor="#4c38c7" />
        </linearGradient>
        <linearGradient id={`${uid}-pageLeft`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#a994ff" />
          <stop offset="100%" stopColor="#6a51e6" />
        </linearGradient>
        <linearGradient id={`${uid}-pageRight`} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#947dff" />
          <stop offset="100%" stopColor="#5941d8" />
        </linearGradient>
        <linearGradient id={`${uid}-pageTopLeft`} x1="10%" y1="0%" x2="95%" y2="95%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#e9ddff" />
          <stop offset="100%" stopColor="#9b82ff" />
        </linearGradient>
        <linearGradient id={`${uid}-pageTopRight`} x1="90%" y1="0%" x2="5%" y2="95%">
          <stop offset="0%" stopColor="#f5efff" />
          <stop offset="55%" stopColor="#d7c4ff" />
          <stop offset="100%" stopColor="#886df5" />
        </linearGradient>
        <linearGradient id={`${uid}-spine`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#6d52eb" />
          <stop offset="100%" stopColor="#2c1d73" />
        </linearGradient>
        <linearGradient id={`${uid}-leafA`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#4f6ef7" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#1b1854" stopOpacity="0.15" />
        </linearGradient>
        <linearGradient id={`${uid}-leafB`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6366f1" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#171447" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      {/* Soft wave shelf under the book */}
      <ellipse cx="150" cy="116" rx="138" ry="28" fill="#181542" opacity="0.55" />
      <ellipse cx="150" cy="70" rx="115" ry="70" fill={`url(#${uid}-halo)`} />

      {/* Leaves behind right side of book */}
      <LeafCluster idPrefix={uid} opacity={0.55} transform="translate(216, 76) scale(0.9)" />

      {/* Book glow + OpenBook */}
      <ellipse cx="150" cy="74" rx="76" ry="38" fill={`url(#${uid}-bookGlow)`} />
      <g transform="translate(150, 86) scale(1.22)">
        <OpenBookArt idPrefix={uid} />
      </g>

      {/* Sparkles */}
      <Sparkle cx={72} cy={30} r={4.5} color="#93c5fd" opacity={0.8} />
      <Sparkle cx={142} cy={42} r={3.5} color="#f5d0fe" opacity={0.9} />
      <Sparkle cx={185} cy={52} r={3.8} color="#fde6ff" opacity={0.95} />
      <Sparkle cx={225} cy={28} r={4.5} color="#c4b5fd" opacity={0.85} />
      <circle cx="96" cy="54" r="1.3" fill="#c4b5fd" opacity="0.6" />
      <circle cx="206" cy="40" r="1.2" fill="#e9d5ff" opacity="0.7" />
    </svg>
  );
}

/**
 * Reading Timer card background: deep indigo-violet wave + glowing open book, orbit, sparkles, and leaves.
 */
export function TimerBookBackground() {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
      preserveAspectRatio="xMaxYMid slice"
      viewBox="0 0 364 164"
    >
      <defs>
        <linearGradient id={`${uid}-base`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1f1e6b" />
          <stop offset="48%" stopColor="#161645" />
          <stop offset="100%" stopColor="#121138" />
        </linearGradient>
        <radialGradient id={`${uid}-tlGlow`} cx="8%" cy="10%" r="48%">
          <stop offset="0%" stopColor="#6342f5" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#1f1e6b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-bookBloom`} cx="80%" cy="68%" r="42%">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.52" />
          <stop offset="55%" stopColor="#4f46e5" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#121138" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-waveBack`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#262478" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#3c2294" stopOpacity="0.7" />
        </linearGradient>
        <linearGradient id={`${uid}-waveFront`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#1a1a52" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#291d70" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id={`${uid}-scrim`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0f122b" stopOpacity="0.52" />
          <stop offset="55%" stopColor="#0f122b" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#0f122b" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-orbit`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.1" />
          <stop offset="30%" stopColor="#e9d5ff" stopOpacity="0.78" />
          <stop offset="75%" stopColor="#818cf8" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#6366f1" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id={`${uid}-cover`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2f2278" />
          <stop offset="100%" stopColor="#13103b" />
        </linearGradient>
        <linearGradient id={`${uid}-stack`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#5b46d9" />
          <stop offset="50%" stopColor="#947eff" />
          <stop offset="100%" stopColor="#4c38c7" />
        </linearGradient>
        <linearGradient id={`${uid}-pageLeft`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#b09eff" />
          <stop offset="100%" stopColor="#6a51e6" />
        </linearGradient>
        <linearGradient id={`${uid}-pageRight`} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#9b85ff" />
          <stop offset="100%" stopColor="#5941d8" />
        </linearGradient>
        <linearGradient id={`${uid}-pageTopLeft`} x1="10%" y1="0%" x2="95%" y2="95%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#ede2ff" />
          <stop offset="100%" stopColor="#9f87ff" />
        </linearGradient>
        <linearGradient id={`${uid}-pageTopRight`} x1="90%" y1="0%" x2="5%" y2="95%">
          <stop offset="0%" stopColor="#f5efff" />
          <stop offset="55%" stopColor="#dac8ff" />
          <stop offset="100%" stopColor="#886df5" />
        </linearGradient>
        <linearGradient id={`${uid}-spine`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#7258f2" />
          <stop offset="100%" stopColor="#2c1d73" />
        </linearGradient>
        <linearGradient id={`${uid}-leafA`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#4f6ef7" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#1b1854" stopOpacity="0.25" />
        </linearGradient>
        <linearGradient id={`${uid}-leafB`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6366f1" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#171447" stopOpacity="0.2" />
        </linearGradient>
      </defs>

      <rect width="364" height="164" fill={`url(#${uid}-base)`} />
      <rect width="364" height="164" fill={`url(#${uid}-tlGlow)`} />
      <rect width="364" height="164" fill={`url(#${uid}-bookBloom)`} />

      {/* Top-left subtle glowing arc */}
      <circle
        cx="-6"
        cy="-10"
        r="76"
        fill="none"
        stroke="#a78bfa"
        strokeOpacity="0.26"
        strokeWidth="1.2"
      />

      {/* Sweeping wave hills */}
      <path
        d="M -10 168 Q 55 102 140 132 T 280 96 T 380 28 L 380 168 Z"
        fill={`url(#${uid}-waveBack)`}
      />
      <path
        d="M -10 168 Q 85 112 185 144 T 380 118 L 380 168 Z"
        fill={`url(#${uid}-waveFront)`}
      />

      {/* Leaves flanking the book */}
      <LeafCluster idPrefix={uid} opacity={0.7} transform="translate(216, 102) scale(0.68)" />
      <LeafCluster idPrefix={uid} opacity={0.78} transform="translate(322, 76) scale(0.95)" />

      {/* Open glowing book */}
      <g transform="translate(286, 114) scale(0.84)">
        <OpenBookArt idPrefix={uid} />
      </g>

      {/* Sparkles */}
      <Sparkle cx={224} cy={82} r={4.2} color="#e9d5ff" opacity={0.9} />
      <Sparkle cx={268} cy={46} r={3.6} color="#c4b5fd" opacity={0.85} />
      <Sparkle cx={280} cy={78} r={3.4} color="#ffffff" opacity={0.9} />
      <Sparkle cx={312} cy={60} r={3.2} color="#f5d0fe" opacity={0.95} />
      <Sparkle cx={326} cy={40} r={4.5} color="#ffffff" opacity={0.9} />
      <circle cx="248" cy="64" r="1.2" fill="#c4b5fd" opacity="0.7" />
      <circle cx="344" cy="70" r="1.4" fill="#ddd6fe" opacity="0.75" />

      {/* Readability scrim on the left side */}
      <rect width="364" height="164" fill={`url(#${uid}-scrim)`} />
    </svg>
  );
}

/**
 * Pomodoro card background: indigo-plum gradient, left leaves, magenta hill, and 3D-shaded pink tomato with teal stem.
 */
export function PomodoroTomatoBackground() {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
      preserveAspectRatio="xMaxYMid slice"
      viewBox="0 0 364 164"
    >
      <defs>
        <linearGradient id={`${uid}-base`} x1="0%" y1="0%" x2="100%" y2="85%">
          <stop offset="0%" stopColor="#1e1554" />
          <stop offset="50%" stopColor="#2d145c" />
          <stop offset="100%" stopColor="#4d145e" />
        </linearGradient>
        <radialGradient id={`${uid}-pinkGlow`} cx="82%" cy="62%" r="42%">
          <stop offset="0%" stopColor="#ec4899" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#4d145e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-hill`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7a1b7a" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#3a104f" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id={`${uid}-leafLeft`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#4338ca" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#1e1554" stopOpacity="0.1" />
        </linearGradient>
        <radialGradient id={`${uid}-tomatoBody`} cx="36%" cy="34%" r="68%">
          <stop offset="0%" stopColor="#f43f8e" />
          <stop offset="48%" stopColor="#c8166b" />
          <stop offset="100%" stopColor="#700b47" />
        </radialGradient>
        <radialGradient id={`${uid}-tomatoShine`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fbcfe8" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#f43f8e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-calyx`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3b82b6" />
          <stop offset="100%" stopColor="#1d4475" />
        </linearGradient>
        <linearGradient id={`${uid}-scrim`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#120e33" stopOpacity="0.5" />
          <stop offset="55%" stopColor="#120e33" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#120e33" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="364" height="164" fill={`url(#${uid}-base)`} />
      <rect width="364" height="164" fill={`url(#${uid}-pinkGlow)`} />

      {/* Bottom-left translucent leaves */}
      <g transform="translate(26, 86)" opacity="0.72">
        <path d="M 32 78 Q 22 42 54 6 Q 66 44 32 78 Z" fill={`url(#${uid}-leafLeft)`} />
        <path d="M 32 78 Q 4 56 0 22 Q 30 38 32 78 Z" fill={`url(#${uid}-leafLeft)`} />
        <path d="M 32 78 Q 52 62 66 42 Q 44 50 32 78 Z" fill={`url(#${uid}-leafLeft)`} />
      </g>

      {/* Subtle sweeping arc and magenta hill */}
      <circle
        cx="315"
        cy="132"
        r="128"
        fill="none"
        stroke="#e879f9"
        strokeOpacity="0.13"
        strokeWidth="1.2"
      />
      <path
        d="M 196 168 Q 230 92 296 96 Q 345 100 370 144 L 370 168 Z"
        fill={`url(#${uid}-hill)`}
      />

      {/* Stylized 3D Tomato */}
      <g transform="translate(306, 118)">
        {/* Soft drop shadow */}
        <ellipse cx="-2" cy="40" rx="46" ry="12" fill="#200733" opacity="0.5" />
        {/* Tomato main body */}
        <path
          d="M 0 -46 C 32 -46 52 -24 52 6 C 52 34 30 52 0 52 C -30 52 -52 34 -52 6 C -52 -24 -32 -46 0 -46 Z"
          fill={`url(#${uid}-tomatoBody)`}
        />
        {/* Specular highlight */}
        <ellipse cx="-16" cy="-16" rx="22" ry="18" fill={`url(#${uid}-tomatoShine)`} />
        {/* Subtle dimple shading */}
        <ellipse cx="0" cy="-35" rx="14" ry="6" fill="#6b0a42" opacity="0.45" />

        {/* 5-leaf teal-blue calyx */}
        <g fill={`url(#${uid}-calyx)`}>
          <path d="M 0 -36 Q 4 -54 14 -64 Q 14 -44 4 -34 Z" />
          <path d="M 0 -35 Q 20 -46 34 -42 Q 18 -30 2 -32 Z" />
          <path d="M 0 -35 Q -20 -48 -32 -42 Q -16 -30 -2 -32 Z" />
          <path d="M 2 -34 Q 16 -22 24 -12 Q 6 -18 0 -32 Z" />
          <path d="M -2 -34 Q -16 -22 -22 -14 Q -6 -18 0 -32 Z" />
        </g>
      </g>

      <rect width="364" height="164" fill={`url(#${uid}-scrim)`} />
    </svg>
  );
}

/**
 * Stopwatch card background: deep royal-cobalt gradient, diagonal light rays, and 3D-shaded stopwatch.
 */
export function StopwatchBackground() {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
      preserveAspectRatio="xMaxYMid slice"
      viewBox="0 0 364 164"
    >
      <defs>
        <linearGradient id={`${uid}-base`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0e2a8a" />
          <stop offset="52%" stopColor="#0b1b61" />
          <stop offset="100%" stopColor="#081242" />
        </linearGradient>
        <radialGradient id={`${uid}-watchGlow`} cx="82%" cy="62%" r="42%">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#081242" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-ray`} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-bezel`} x1="20%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="38%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#142d85" />
        </linearGradient>
        <radialGradient id={`${uid}-dial`} cx="45%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#0f256e" />
          <stop offset="100%" stopColor="#07123d" />
        </radialGradient>
        <linearGradient id={`${uid}-scrim`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#081136" stopOpacity="0.52" />
          <stop offset="55%" stopColor="#081136" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#081136" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="364" height="164" fill={`url(#${uid}-base)`} />
      <rect width="364" height="164" fill={`url(#${uid}-watchGlow)`} />

      {/* Diagonal light rays */}
      <polygon points="245,-10 295,-10 185,174 140,174" fill={`url(#${uid}-ray)`} />
      <polygon points="305,-10 330,-10 215,174 196,174" fill={`url(#${uid}-ray)`} opacity="0.7" />
      <line x1="276" y1="-8" x2="164" y2="170" stroke="#60a5fa" strokeOpacity="0.14" strokeWidth="1" />

      {/* Stylized 3D Cobalt Stopwatch */}
      <g transform="translate(304, 114) rotate(12)">
        {/* Top crown */}
        <rect x="-10" y="-76" width="20" height="10" rx="3" fill={`url(#${uid}-bezel)`} />
        <rect x="-5" y="-66" width="10" height="8" fill="#1d4ed8" />
        {/* Side pushers */}
        <g transform="rotate(-38)">
          <rect x="-7" y="-70" width="14" height="8" rx="2.5" fill={`url(#${uid}-bezel)`} />
          <rect x="-4" y="-62" width="8" height="7" fill="#1e40af" />
        </g>
        <g transform="rotate(38)">
          <rect x="-7" y="-70" width="14" height="8" rx="2.5" fill="#2563eb" />
          <rect x="-4" y="-62" width="8" height="7" fill="#1e3a8a" />
        </g>

        {/* Outer metallic bevel */}
        <circle cx="0" cy="0" r="58" fill={`url(#${uid}-bezel)`} />
        <circle cx="0" cy="0" r="50" fill="#0b1b59" />
        <circle cx="0" cy="0" r="46" fill={`url(#${uid}-dial)`} />

        {/* Dial ticks */}
        <g stroke="#2563eb" strokeWidth="2.4" strokeLinecap="round" opacity="0.78">
          <line x1="0" y1="-40" x2="0" y2="-33" />
          <line x1="20" y1="-34.6" x2="16.5" y2="-28.6" />
          <line x1="34.6" y1="-20" x2="28.6" y2="-16.5" />
          <line x1="40" y1="0" x2="33" y2="0" />
          <line x1="34.6" y1="20" x2="28.6" y2="16.5" />
          <line x1="20" y1="34.6" x2="16.5" y2="28.6" />
          <line x1="0" y1="40" x2="0" y2="33" />
          <line x1="-20" y1="34.6" x2="-16.5" y2="28.6" />
          <line x1="-34.6" y1="20" x2="-28.6" y2="16.5" />
          <line x1="-40" y1="0" x2="-33" y2="0" />
          <line x1="-34.6" y1="-20" x2="-28.6" y2="-16.5" />
          <line x1="-20" y1="-34.6" x2="-16.5" y2="-28.6" />
        </g>

        {/* Hand and hub */}
        <polygon points="-2.5,0 2.5,0 0.8,-34 -0.8,-34" fill="#93c5fd" />
        <circle cx="0" cy="0" r="6.5" fill="#2563eb" />
        <circle cx="0" cy="0" r="3" fill="#60a5fa" />
      </g>

      <rect width="364" height="164" fill={`url(#${uid}-scrim)`} />
    </svg>
  );
}

/**
 * Streak Banner card background: violet sky, soft clouds, glowing moon/sun, layered mountain peaks & flag.
 */
export function StreakBannerBackground() {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 364 84"
    >
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2e187a" />
          <stop offset="55%" stopColor="#4c28ad" />
          <stop offset="100%" stopColor="#6935db" />
        </linearGradient>
        <radialGradient id={`${uid}-moonGlow`} cx="68%" cy="48%" r="36%">
          <stop offset="0%" stopColor="#e9d5ff" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#8b5cf6" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#4c28ad" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-scrim`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#1b1047" stopOpacity="0.62" />
          <stop offset="60%" stopColor="#1b1047" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#1b1047" stopOpacity="0.05" />
        </linearGradient>
      </defs>

      <rect width="364" height="84" fill={`url(#${uid}-sky)`} />
      <rect width="364" height="84" fill={`url(#${uid}-moonGlow)`} />

      {/* Soft clouds */}
      <g fill="#7c52f5" opacity="0.34">
        <circle cx="16" cy="54" r="18" />
        <circle cx="38" cy="58" r="14" />
        <circle cx="56" cy="64" r="11" />
        <circle cx="350" cy="48" r="18" />
        <circle cx="330" cy="56" r="13" />
      </g>

      {/* Distant rounded ridge */}
      <path d="M -10 86 Q 95 44 195 86 Z" fill="#3a208c" opacity="0.72" />

      {/* Glowing moon / sun behind peaks */}
      <circle
        cx="248"
        cy="42"
        r="34"
        fill="none"
        stroke="#ddd6fe"
        strokeOpacity="0.14"
        strokeWidth="1"
      />
      <circle cx="248" cy="45" r="13" fill="#e9d5ff" opacity="0.82" />

      {/* Layered mountain peaks */}
      <polygon points="154,86 204,46 250,86" fill="#2a166e" />
      <polygon points="204,46 218,86 250,86" fill="#180c47" opacity="0.65" />

      <polygon points="198,86 248,38 298,86" fill="#351b85" />
      <polygon points="248,38 262,86 298,86" fill="#1a0d4d" opacity="0.72" />

      {/* Tallest peak with flag */}
      <polygon points="222,86 278,30 336,86" fill="#241263" />
      <polygon points="278,30 296,86 336,86" fill="#13083b" opacity="0.78" />
      <polygon points="278,30 264,54 276,58" fill="#522bc4" opacity="0.45" />

      {/* Summit flag */}
      <line x1="278" y1="30" x2="278" y2="15" stroke="#221159" strokeWidth="1.6" />
      <path d="M 278 15 L 290 18 L 288 23 L 278 22 Z" fill="#2b1670" />

      {/* Far-right low peak */}
      <polygon points="300,86 334,54 368,86" fill="#1d0f52" />

      <rect width="364" height="84" fill={`url(#${uid}-scrim)`} />
    </svg>
  );
}
