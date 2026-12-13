import { memo } from "react";
const paths = {
  Home: "M3 11l9-8 9 8 M5 9v10q0 2 2 2h3v-6h4v6h3q2 0 2-2V9",
  Tasks: "M21 11v8q0 2-2 2H5q-2 0-2-2V5q0-2 2-2h11 M8 11l4 4L22 4",
  Goals:
    "M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9 M17 12a5 5 0 1 1-5-5 5 5 0 0 1 5 5 M12 12h.1",
  Calendar:
    "M3 7q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2z M3 10h18 M8 3v4 M16 3v4",
  Settings:
    "M10 2h4l.7 2.7 2 .9 2.6-1.1 2 3.5-2 2v3.5l2 2-2 3.5-2.6-1-2 .9L14 22h-4l-.8-3.1-2-.9-2.6 1-2-3.5 2-2V10l-2-2 2-3.5 2.6 1.1 2-.9z M15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0",
  plus: "M12 5v14M5 12h14",
  dots: "M5 12h.01 M12 12h.01 M19 12h.01",
  repeat:
    "M17 2l4 4-4 4 M3 11V9a3 3 0 0 1 3-3h15 M7 22l-4-4 4-4 M21 13v2a3 3 0 0 1-3 3H3",
  close: "M6 6l12 12M6 18L18 6",
  right: "M9 6l6 6-6 6",
  left: "M15 6l-6 6 6 6",
  down: "M6 9l6 6 6-6",
  check: "M5 12l5 5L20 6",
  panel: "M3 5q0-1 2-1h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2z M9 4v16",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6",
  chart: "M5 20V10 M12 20V4 M19 20v-7",
  flag: "M5 21V4Q9 1 13 4T21 4V14Q17 17 13 14T5 14",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  trash: "M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7m4-7v7",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l4 2",
  user: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21q0-7 8-7t8 7",
};
export function I({ n, size = 19 }: { n: keyof typeof paths; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={n === "check" ? 2.6 : 1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[n]} />
    </svg>
  );
}

// A deterministic pen landscape. Each contour follows the same ridge with a slight shift.
export const Skyline = memo(function Skyline() {
  let seed = 317;
  function rnd() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  return (
    <svg
      className="sky"
      aria-hidden="true"
      viewBox="0 0 760 200"
      preserveAspectRatio="xMaxYMax meet"
    >
      <defs>
        <linearGradient id="fade">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".46" stopColor="white" />
        </linearGradient>
        <mask id="haze">
          <rect width="760" height="200" fill="url(#fade)" />
        </mask>
        <linearGradient id="moon" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".5" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".15" />
        </linearGradient>
      </defs>
      <g mask="url(#haze)">
        {Array.from({ length: 110 }, (_, i) => (
          <circle
            key={i}
            cx={rnd() * 760}
            cy={rnd() * 151}
            r={rnd() * 0.95 + 0.2}
            fill="currentColor"
            opacity={0.25 + rnd() * 0.7}
          />
        ))}
        <circle cx="528" cy="98" r="53" fill="url(#moon)" />
        <ellipse
          cx="525"
          cy="96"
          rx="207"
          ry="46"
          transform="rotate(-18 525 96)"
          fill="none"
          stroke="currentColor"
          opacity=".55"
          strokeWidth=".8"
        />
        <circle cx="679" cy="22" r="4" fill="currentColor" />
        {[
          [357, 62],
          [619, 52],
          [268, 104],
          [734, 77],
        ].map(([x, y]) => (
          <path
            key={x}
            transform={"translate(" + x + " " + y + ")"}
            fill="currentColor"
            d="M0-6 1-1 5 0 1 1 0 6-1 1-5 0-1-1Z"
          />
        ))}
        {[0, 1, 2].map((k) => {
          const points = Array.from({ length: 165 }, (_, i) => {
            const x = i * 5;
            return (
              148 +
              15 * k +
              17 * Math.sin(x * 0.014 + k * 3) +
              9 * Math.sin(x * 0.032 + k) +
              3 * Math.sin(x * 0.08) -
              Math.max(x - 540, 0) * 0.21 +
              rnd() * 3
            );
          });
          return (
            <g key={k}>
              <path
                fill="var(--base)"
                d={
                  "M0 200 " +
                  points.map((y, i) => "L" + i * 5 + " " + y).join(" ") +
                  "V200Z"
                }
              />
              {Array.from({ length: 36 }, (_, j) => (
                <polyline
                  key={j}
                  fill="none"
                  stroke="currentColor"
                  opacity={0.76 - j * 0.017}
                  strokeWidth=".85"
                  points={points
                    .map(
                      (y, i) =>
                        i * 5 -
                        j * 1.2 +
                        "," +
                        (y + j * (2.6 + 0.55 * Math.sin(i * 0.08 + k))),
                    )
                    .join(" ")}
                />
              ))}
            </g>
          );
        })}
      </g>
    </svg>
  );
});
