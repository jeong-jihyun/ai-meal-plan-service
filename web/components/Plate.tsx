import { GROUPS } from "@/lib/menus";
import type { Group } from "@/lib/menus";

const R = 23;
const at = (deg: number) => {
  const t = ((deg - 90) * Math.PI) / 180;
  return `${(32 + R * Math.cos(t)).toFixed(2)} ${(32 + R * Math.sin(t)).toFixed(2)}`;
};

/** 접시 그림: 메뉴에 든 식품군만큼 접시를 나눠 칠한다. 뜻은 글자로도 함께 알려 준다. */
export function Plate({ groups, size = 56 }: { groups: Group[]; size?: number }) {
  const step = 360 / groups.length;
  return (
    <svg className="plate" width={size} height={size} viewBox="0 0 64 64" role="img"
      aria-label={"식품군: " + GROUPS.filter((g) => groups.includes(g.id)).map((g) => g.name).join(", ")}>
      <circle cx="32" cy="32" r="31" className="plate-rim" />
      {groups.length === 1
        ? <circle cx="32" cy="32" r={R} className={"g-" + groups[0]} />
        : groups.map((g, i) => (
          <path key={g} className={"g-" + g}
            d={`M32 32L${at(i * step)}A${R} ${R} 0 0 1 ${at((i + 1) * step)}Z`} />
        ))}
    </svg>
  );
}
