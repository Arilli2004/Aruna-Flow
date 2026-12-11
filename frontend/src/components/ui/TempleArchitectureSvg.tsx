/**
 * Original architectural vector illustrations inspired by Arulmigu Arunachaleswarar
 * Temple's 11-tier Eastern Rajagopuram (~217 ft / 66 m) and 5 concentric prakarams.
 * Used strictly as architectural visual context—never as fabricated official seals.
 */

export function RajagopuramElevationSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Architectural line illustration of an 11-tier South Indian Rajagopuram silhouette"
    >
      {/* Subtle Annamalai Hill horizon arc behind the gopuram */}
      <path
        d="M10 278 Q105 130 180 122 Q255 130 350 278"
        stroke="#B38B45"
        strokeOpacity="0.28"
        strokeWidth="1.25"
        strokeDasharray="4 4"
      />
      {/* Plinth / Granite Base (Adhishthana) */}
      <rect x="64" y="254" width="232" height="24" stroke="#B38B45" strokeWidth="1.5" fill="#351317" fillOpacity="0.55" />
      <rect x="78" y="220" width="204" height="34" stroke="#B38B45" strokeWidth="1.25" fill="#351317" fillOpacity="0.45" />
      {/* Central Gateway Opening */}
      <rect x="160" y="228" width="40" height="50" stroke="#F2E2BC" strokeOpacity="0.7" strokeWidth="1.25" />
      {/* 11 Stepping Gopuram Tiers */}
      {[
        { y: 204, w: 184 },
        { y: 188, w: 168 },
        { y: 172, w: 152 },
        { y: 156, w: 136 },
        { y: 140, w: 120 },
        { y: 125, w: 104 },
        { y: 110, w: 88 },
        { y: 96, w: 74 },
        { y: 82, w: 60 },
        { y: 69, w: 48 },
        { y: 57, w: 36 },
      ].map((tier, idx) => {
        const x = (360 - tier.w) / 2;
        return (
          <g key={tier.y}>
            <rect
              x={x}
              y={tier.y}
              width={tier.w}
              height={13}
              stroke="#B38B45"
              strokeOpacity={0.75 - idx * 0.02}
              strokeWidth="1.15"
              fill="#5A1F25"
              fillOpacity={0.45}
            />
            {/* Kudu / Niche cadence markers */}
            <line
              x1={180}
              y1={tier.y}
              x2={180}
              y2={tier.y + 13}
              stroke="#F2E2BC"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
          </g>
        );
      })}
      {/* Sala Shikhara & Kalasams */}
      <path d="M158 57 Q180 38 202 57 Z" stroke="#F2E2BC" strokeWidth="1.25" fill="#B38B45" fillOpacity="0.3" />
      {[166, 173, 180, 187, 194].map((cx) => (
        <line key={cx} x1={cx} y1="36" x2={cx} y2="46" stroke="#F2E2BC" strokeWidth="1.25" />
      ))}
      {/* Ground line */}
      <line x1="20" y1="278" x2="340" y2="278" stroke="#B38B45" strokeOpacity="0.65" strokeWidth="1.5" />
    </svg>
  );
}

export function PrakaramZoneDiagramSvg({
  activeZone,
  onSelectZone,
}: {
  activeZone: 'Z1' | 'Z2' | 'Z3' | 'Z4';
  onSelectZone?: (zone: 'Z1' | 'Z2' | 'Z3' | 'Z4') => void;
}) {
  const zones: Array<{
    id: 'Z1' | 'Z2' | 'Z3' | 'Z4';
    label: string;
    sub: string;
    x: number;
    y: number;
    w: number;
    h: number;
  }> = [
    { id: 'Z1', label: 'Z1: Outer Holding', sub: '5th Prakaram / Rajagopuram Entry', x: 16, y: 16, w: 488, h: 268 },
    { id: 'Z2', label: 'Z2: Intermediate Queue', sub: '4th Prakaram / Mandapam', x: 56, y: 48, w: 408, h: 204 },
    { id: 'Z3', label: 'Z3: Inner Approach', sub: '3rd & 2nd Prakarams', x: 96, y: 80, w: 328, h: 140 },
    { id: 'Z4', label: 'Z4: Sanctum Threshold', sub: '1st Prakaram / Garbhagriha Funnel', x: 148, y: 114, w: 224, h: 72 },
  ];

  return (
    <svg
      viewBox="0 0 520 300"
      className="w-full h-auto"
      role="img"
      aria-label="Conceptual schematic of concentric temple enclosures mapped to four logical queue monitoring zones Z1 through Z4"
    >
      <rect x="0" y="0" width="520" height="300" rx="8" fill="#F7F4ED" />
      {zones.map((z) => {
        const selected = activeZone === z.id;
        return (
          <g
            key={z.id}
            onClick={() => onSelectZone?.(z.id)}
            className={onSelectZone ? 'cursor-pointer' : undefined}
          >
            <rect
              x={z.x}
              y={z.y}
              width={z.w}
              height={z.h}
              rx="4"
              fill={selected ? '#5A1F25' : '#EAE5D9'}
              fillOpacity={selected ? 0.14 : 0.72}
              stroke={selected ? '#5A1F25' : '#B38B45'}
              strokeWidth={selected ? 2.2 : 1.2}
            />
            <text
              x={z.x + 12}
              y={z.y + 18}
              fill={selected ? '#351317' : '#57534E'}
              fontSize="11.5"
              fontWeight={selected ? '700' : '600'}
              fontFamily="Inter, sans-serif"
            >
              {z.label}
            </text>
            {z.id !== 'Z4' && (
              <text
                x={z.x + 12}
                y={z.y + 32}
                fill="#57534E"
                fontSize="10"
                fontFamily="Inter, sans-serif"
              >
                {z.sub}
              </text>
            )}
          </g>
        );
      })}
      {/* Sanctum core marker */}
      <rect x="234" y="138" width="52" height="34" rx="3" fill="#5A1F25" />
      <text
        x="260"
        y="159"
        textAnchor="middle"
        fill="#F7F4ED"
        fontSize="10"
        fontWeight="700"
        fontFamily="Inter, sans-serif"
      >
        SANCTUM
      </text>
      {/* East Rajagopuram inflow arrow */}
      <path d="M472 150 L512 150" stroke="#5A1F25" strokeWidth="2.5" />
      <polygon points="468,150 478,144 478,156" fill="#5A1F25" />
      <text
        x="485"
        y="140"
        textAnchor="middle"
        fill="#351317"
        fontSize="9.5"
        fontWeight="700"
        fontFamily="Inter, sans-serif"
      >
        INFLOW
      </text>
    </svg>
  );
}
