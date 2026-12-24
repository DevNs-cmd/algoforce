import {
  MAGIC_CHARACTERS,
  MAGIC_DECORATIONS,
  MAGIC_FORMATS,
  selectAutoComposition,
} from './christmasMagicData'

export default function MagicCardPreview({
  selectedCharacters = ['santa'],
  selectedDecorations = ['tree', 'gift'],
  senderName = '',
  recipientName = '',
  message = '',
  format = 'story',
  compositionOverride = null,
  className = '',
}) {
  const fmt = MAGIC_FORMATS[format] || MAGIC_FORMATS.story
  const comp = compositionOverride || selectAutoComposition(selectedCharacters, selectedDecorations)
  const isDark = comp.id === 'magical-night'

  const chars = selectedCharacters
    .slice(0, 3)
    .map((id) => MAGIC_CHARACTERS.find((c) => c.id === id))
    .filter(Boolean)

  const decs = selectedDecorations
    .slice(0, 3)
    .map((id) => MAGIC_DECORATIONS.find((d) => d.id === id))
    .filter(Boolean)

  return (
    <div
      style={{ backgroundColor: comp.bgColor, color: comp.textColor }}
      className={`relative w-full mx-auto overflow-hidden rounded-3xl shadow-[0_24px_60px_-14px_rgba(27,67,50,0.28)] border border-stone-200 select-none ${
        fmt.aspectClass
      } ${format === 'story' ? 'max-w-[330px]' : 'max-w-[420px]'} ${className}`}
    >
      {/* Optional Snowy Village Backdrop */}
      {comp.useVillageHeader && (
        <img
          src="/christmas/village-scene.jpg"
          alt=""
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 w-full h-1/2 object-cover pointer-events-none ${
            isDark ? 'opacity-30' : 'opacity-20'
          }`}
        />
      )}

      {/* Gold & Festive Inner Frame */}
      <div
        style={{ borderColor: comp.goldColor }}
        className="absolute inset-3 sm:inset-4 rounded-2xl border-2 pointer-events-none"
      />
      <div
        style={{ borderColor: comp.accentColor }}
        className="absolute inset-5 sm:inset-6 rounded-xl border opacity-35 pointer-events-none"
      />

      {/* Top Decorations Safe Row */}
      <div className="relative z-10 flex items-center justify-around px-8 pt-7 sm:pt-8">
        {decs.map((d) => (
          <img
            key={d.id}
            src={d.image}
            alt={d.name}
            className={`w-12 h-12 sm:w-14 sm:h-14 object-contain ${
              d.hasWhiteBackdrop && !isDark ? 'mix-blend-multiply' : 'rounded-xl'
            }`}
          />
        ))}
      </div>

      {/* Centered Personalized Greeting */}
      <div className="relative z-10 px-7 sm:px-9 text-center flex flex-col items-center justify-center mt-3 sm:mt-4">
        <h3
          style={{ color: comp.accentColor }}
          className="text-lg sm:text-xl font-extrabold tracking-tight font-['Outfit',sans-serif]"
        >
          MERRY CHRISTMAS!
        </h3>
        <p
          style={{ color: comp.goldColor }}
          className="text-xs sm:text-sm font-serif font-semibold mt-1"
        >
          To {recipientName.trim() || 'Someone Special'},
        </p>
        <p className="text-xs sm:text-[13px] leading-relaxed mt-2.5 max-w-[270px] opacity-95">
          &ldquo;{message.trim()}&rdquo;
        </p>
        <p style={{ color: comp.accentColor }} className="text-[11px] font-serif font-semibold mt-3">
          With warm wishes,
        </p>
        <p className="text-xs sm:text-sm font-bold mt-0.5">
          {senderName.trim() || 'A Friend'}
        </p>
      </div>

      {/* Bottom 3D Characters Stage */}
      <div className="absolute bottom-9 left-5 right-5 z-10 flex items-end justify-center gap-2">
        {chars.map((c) => (
          <img
            key={c.id}
            src={c.image}
            alt={c.name}
            className={`${
              chars.length === 1
                ? format === 'story'
                  ? 'w-36 h-36'
                  : 'w-28 h-28'
                : chars.length === 2
                  ? 'w-24 h-24'
                  : 'w-20 h-20'
            } object-contain ${c.hasWhiteBackdrop && !isDark ? 'mix-blend-multiply' : 'rounded-xl'}`}
          />
        ))}
      </div>

      {/* Subtle AlgoForce Brand Signature */}
      <div className="absolute bottom-4 left-0 right-0 text-center z-10">
        <span
          className={`text-[9px] font-semibold tracking-wide ${
            isDark ? 'text-white/70' : 'text-[#0A2A43]/60'
          }`}
        >
          Created with AlgoForce Christmas Magic
        </span>
      </div>
    </div>
  )
}
