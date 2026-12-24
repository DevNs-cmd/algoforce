// AlgoForce Christmas Magic 2026 — 3D Characters, Decorations, Compositions & Greeting Moods

const svgToDataUrl = (svg) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

const SNOWMAN_3D_SVG = svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 260">
  <defs>
    <radialGradient id="snowBall" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="65%" stop-color="#EEF4FA"/>
      <stop offset="100%" stop-color="#CBD8E6"/>
    </radialGradient>
    <linearGradient id="scarfRed" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#D62828"/>
      <stop offset="100%" stop-color="#8E1616"/>
    </linearGradient>
    <linearGradient id="hatDark" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#2B3A35"/>
      <stop offset="100%" stop-color="#0F1F1A"/>
    </linearGradient>
  </defs>
  <ellipse cx="120" cy="242" rx="64" ry="12" fill="rgba(15,40,30,0.12)"/>
  <circle cx="120" cy="182" r="56" fill="url(#snowBall)"/>
  <circle cx="120" cy="110" r="40" fill="url(#snowBall)"/>
  <circle cx="120" cy="166" r="5" fill="#1B4332"/>
  <circle cx="120" cy="188" r="5" fill="#1B4332"/>
  <path d="M84 134 Q120 150 156 134 L152 150 Q120 165 88 150 Z" fill="url(#scarfRed)"/>
  <rect x="132" y="140" width="16" height="36" rx="7" fill="url(#scarfRed)"/>
  <circle cx="107" cy="103" r="4.5" fill="#1D2B24"/>
  <circle cx="133" cy="103" r="4.5" fill="#1D2B24"/>
  <polygon points="120,111 144,117 120,122" fill="#F77F00"/>
  <rect x="86" y="72" width="68" height="10" rx="5" fill="url(#hatDark)"/>
  <rect x="96" y="34" width="48" height="40" rx="8" fill="url(#hatDark)"/>
  <rect x="96" y="64" width="48" height="8" fill="#D62828"/>
</svg>`)

const GINGERBREAD_3D_SVG = svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 260">
  <defs>
    <radialGradient id="cookieGrad" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#D99B66"/>
      <stop offset="65%" stop-color="#B87339"/>
      <stop offset="100%" stop-color="#8A4F22"/>
    </radialGradient>
  </defs>
  <ellipse cx="120" cy="242" rx="58" ry="11" fill="rgba(40,20,10,0.14)"/>
  <path d="M120 34 C94 34 78 52 78 76 C78 90 85 102 95 109 L56 122 C44 126 42 144 54 149 L86 156 L78 214 C76 228 96 236 106 224 L120 198 L134 224 C144 236 164 228 162 214 L154 156 L186 149 C198 144 196 126 184 122 L145 109 C155 102 162 90 162 76 C162 52 146 34 120 34 Z" fill="url(#cookieGrad)"/>
  <circle cx="107" cy="70" r="5" fill="#2D1B12"/>
  <circle cx="133" cy="70" r="5" fill="#2D1B12"/>
  <path d="M107 84 Q120 96 133 84" stroke="#FFFDF8" stroke-width="4.5" stroke-linecap="round" fill="none"/>
  <circle cx="120" cy="130" r="7" fill="#D62828"/>
  <circle cx="120" cy="154" r="7" fill="#1B4332"/>
  <path d="M106 112 L134 118 L134 106 Z" fill="#D62828"/>
  <path d="M134 112 L106 118 L106 106 Z" fill="#D62828"/>
</svg>`)

const STAR_3D_SVG = svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <defs>
    <radialGradient id="goldStar" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#FFF3B0"/>
      <stop offset="50%" stop-color="#F4C44E"/>
      <stop offset="100%" stop-color="#B8821B"/>
    </radialGradient>
  </defs>
  <polygon points="100,18 124,72 182,76 137,114 152,172 100,140 48,172 63,114 18,76 76,72" fill="url(#goldStar)" stroke="#FFF8D6" stroke-width="3" stroke-linejoin="round"/>
</svg>`)

const BELLS_3D_SVG = svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <defs>
    <linearGradient id="bellGold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFE89C"/>
      <stop offset="55%" stop-color="#DDA12B"/>
      <stop offset="100%" stop-color="#9A6810"/>
    </linearGradient>
  </defs>
  <path d="M62 62 C62 40 94 40 94 62 L104 128 L52 128 Z" transform="rotate(-14 78 90)" fill="url(#bellGold)"/>
  <path d="M106 62 C106 40 138 40 138 62 L148 128 L96 128 Z" transform="rotate(14 122 90)" fill="url(#bellGold)"/>
  <circle cx="100" cy="48" r="14" fill="#B91C1C"/>
  <path d="M74 44 C82 32 96 42 100 48 C104 42 118 32 126 44 C118 58 104 54 100 50 C96 54 82 58 74 44 Z" fill="#D62828"/>
</svg>`)

const CANDY_CANE_3D_SVG = svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <path d="M76 168 L76 74 C76 42 126 42 126 74" fill="none" stroke="#FFFFFF" stroke-width="26" stroke-linecap="round"/>
  <path d="M76 168 L76 74 C76 42 126 42 126 74" fill="none" stroke="#C81E1E" stroke-width="26" stroke-dasharray="18 18" stroke-linecap="round"/>
</svg>`)

const SNOWFLAKES_3D_SVG = svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <defs>
    <linearGradient id="iceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#E0F2FE"/>
      <stop offset="100%" stop-color="#60A5FA"/>
    </linearGradient>
  </defs>
  <g stroke="url(#iceGrad)" stroke-width="10" stroke-linecap="round">
    <line x1="100" y1="22" x2="100" y2="178"/>
    <line x1="32" y1="61" x2="168" y2="139"/>
    <line x1="168" y1="61" x2="32" y2="139"/>
  </g>
  <circle cx="100" cy="100" r="14" fill="#FFFFFF" stroke="#60A5FA" stroke-width="5"/>
</svg>`)

export const MAGIC_CHARACTERS = [
  {
    id: 'santa',
    name: 'Santa Claus',
    tag: 'Classic Cheer',
    image: '/christmas/santa-claus.jpg',
    hasWhiteBackdrop: true,
  },
  {
    id: 'snowman',
    name: 'Snowman',
    tag: 'Winter Joy',
    image: SNOWMAN_3D_SVG,
    hasWhiteBackdrop: false,
  },
  {
    id: 'reindeer',
    name: 'Reindeer',
    tag: 'Golden Bell',
    image: '/christmas/reindeer-3d.jpg',
    hasWhiteBackdrop: true,
  },
  {
    id: 'gingerbread',
    name: 'Gingerbread Man',
    tag: 'Sweet Magic',
    image: GINGERBREAD_3D_SVG,
    hasWhiteBackdrop: false,
  },
  {
    id: 'elf',
    name: 'Christmas Elf',
    tag: 'Workshop Helper',
    image: '/christmas/christmas-elf.jpg',
    hasWhiteBackdrop: true,
  },
]

export const MAGIC_DECORATIONS = [
  {
    id: 'tree',
    name: 'Christmas Tree',
    image: '/christmas/christmas-tree-3d.jpg',
    hasWhiteBackdrop: true,
  },
  {
    id: 'gift',
    name: 'Gift Box',
    image: '/christmas/gift-box-3d.jpg',
    hasWhiteBackdrop: true,
  },
  {
    id: 'star',
    name: 'Golden Star',
    image: STAR_3D_SVG,
    hasWhiteBackdrop: false,
  },
  {
    id: 'bells',
    name: 'Christmas Bells',
    image: BELLS_3D_SVG,
    hasWhiteBackdrop: false,
  },
  {
    id: 'candy',
    name: 'Candy Cane',
    image: CANDY_CANE_3D_SVG,
    hasWhiteBackdrop: false,
  },
  {
    id: 'snowflakes',
    name: 'Snowflakes',
    image: SNOWFLAKES_3D_SVG,
    hasWhiteBackdrop: false,
  },
]

export const MAGIC_MOODS = [
  {
    id: 'heartwarming',
    label: 'Heartwarming',
    message:
      'May your Christmas be filled with happiness, laughter, unforgettable memories and beautiful surprises.',
  },
  {
    id: 'playful',
    label: 'Fun & Playful',
    message:
      'Wishing you extra cookies, cozy blankets, sparkling lights, and a holiday season full of joyful surprises!',
  },
  {
    id: 'elegant',
    label: 'Short & Elegant',
    message:
      'Wishing you peace, warmth, and bright moments with everyone who matters most this Christmas.',
  },
]

export const MAGIC_FORMATS = {
  story: {
    id: 'story',
    label: 'Portrait 9:16 (Instagram Story)',
    shortLabel: 'Story 9:16',
    width: 1080,
    height: 1920,
    aspectClass: 'aspect-[9/16]',
  },
  square: {
    id: 'square',
    label: 'Square 1:1 (Social Post)',
    shortLabel: 'Square 1:1',
    width: 1080,
    height: 1080,
    aspectClass: 'aspect-square',
  },
}

export const MAGIC_COMPOSITIONS = [
  {
    id: 'santa-gift',
    name: 'Santa and Gift Surprise',
    bgColor: '#FCF8F0',
    accentColor: '#9E2A2B',
    forestColor: '#1B4332',
    goldColor: '#C59B27',
    textColor: '#1B2D24',
    useVillageHeader: false,
  },
  {
    id: 'wonderland',
    name: 'Christmas Wonderland',
    bgColor: '#F3F7FB',
    accentColor: '#1D4E89',
    forestColor: '#1B4332',
    goldColor: '#C59B27',
    textColor: '#0F243E',
    useVillageHeader: true,
  },
  {
    id: 'cozy',
    name: 'Cozy Christmas',
    bgColor: '#FAF3E8',
    accentColor: '#8B2635',
    forestColor: '#2D4A3E',
    goldColor: '#B8860B',
    textColor: '#2E1E16',
    useVillageHeader: false,
  },
  {
    id: 'magical-night',
    name: 'Magical Night',
    bgColor: '#112A22',
    accentColor: '#E9C46A',
    forestColor: '#1B4332',
    goldColor: '#E9C46A',
    textColor: '#FFFDF8',
    useVillageHeader: true,
  },
  {
    id: 'festive-celebration',
    name: 'Festive Celebration',
    bgColor: '#FFFDF9',
    accentColor: '#B91C1C',
    forestColor: '#166534',
    goldColor: '#D97706',
    textColor: '#1F2937',
    useVillageHeader: false,
  },
]

export function selectAutoComposition(characterIds = [], decorationIds = []) {
  if (characterIds.includes('snowman') || decorationIds.includes('snowflakes')) {
    return MAGIC_COMPOSITIONS[1] // Christmas Wonderland
  }
  if (characterIds.includes('reindeer') && decorationIds.includes('star')) {
    return MAGIC_COMPOSITIONS[3] // Magical Night
  }
  if (characterIds.includes('gingerbread') || decorationIds.includes('candy')) {
    return MAGIC_COMPOSITIONS[2] // Cozy Christmas
  }
  if (decorationIds.includes('tree') && decorationIds.includes('bells')) {
    return MAGIC_COMPOSITIONS[4] // Festive Celebration
  }
  return MAGIC_COMPOSITIONS[0] // Santa and Gift Surprise
}
