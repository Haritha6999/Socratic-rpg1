import React, { useEffect, useState } from "react";
import { Shield } from "lucide-react";
import { getBossArtUrl, type BossArtKey, type UserGender } from "../../shared/types.ts";

interface BossPortraitProps {
  artKey: BossArtKey;
  userGender?: UserGender;
  bossName: string;
  bossTitle: string;
  hp: number;
  maxHp: number;
  animState?: "idle" | "hit" | "attack";
  floatingDelta?: { id: string; text: string; kind: "damage" | "counter" } | null;
  compact?: boolean;
}

export const BossPortrait: React.FC<BossPortraitProps> = ({
  artKey,
  userGender,
  bossName,
  bossTitle,
  hp,
  maxHp,
  animState = "idle",
  floatingDelta,
  compact = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const src = getBossArtUrl(artKey, userGender);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);
  const animClass =
    animState === "hit"
      ? "animate-boss-hit"
      : animState === "attack"
      ? "animate-boss-attack"
      : "";

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-line bg-[#111625] ${
        compact ? "aspect-[4/3]" : "aspect-[16/10] sm:aspect-[4/3] lg:aspect-[16/11]"
      } ${animClass}`}
    >
      {!imgFailed ? (
        <img
          src={src}
          alt={`${bossName}, ${bossTitle}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-center transition-transform duration-300"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#171D30] via-[#111625] to-[#0B0F1A] p-6 text-center">
          <Shield className="mb-3 h-10 w-10 text-[#D99B3A]" strokeWidth={1.5} />
          <p className="font-display text-xl text-[#F4F2EC]">{bossName}</p>
          <p className="mt-1 text-sm text-[#A9AFC2]">{bossTitle}</p>
        </div>
      )}

      {/* Always-dark measured scrim so foreground caption stays high-contrast on dark artwork in every theme */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0F1A]/90 via-[#0B0F1A]/20 to-transparent" />

      {hp <= 0 && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0B0F1A]/65 backdrop-blur-[2px]">
          <p className="font-display text-2xl font-semibold tracking-tight text-[#2EBD85]">
            Defeated
          </p>
        </div>
      )}

      {floatingDelta && (
        <div
          key={floatingDelta.id}
          className={`animate-damage-float pointer-events-none absolute left-1/2 top-1/3 z-20 font-mono text-2xl font-semibold tabular-nums drop-shadow-md ${
            floatingDelta.kind === "damage" ? "text-[#2EBD85]" : "text-[#E05263]"
          }`}
        >
          {floatingDelta.text}
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-5">
        <div className="min-w-0">
          <h3 className="truncate font-display text-xl font-semibold text-[#F4F2EC] sm:text-2xl">
            {bossName}
          </h3>
          <p className="truncate text-sm text-[#A9AFC2]">{bossTitle}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-mono text-sm font-medium text-[#F4F2EC] tabular-nums sm:text-base">
            {hp} / {maxHp} HP
          </p>
        </div>
      </div>
    </div>
  );
};
