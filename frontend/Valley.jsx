import React from "react";

// A fixed seed keeps the tree line still when tasks update.
function seed() {
  let value = 373;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}
const random = seed();
function ridge(points, noise) {
  const path = [];
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [to, end] = points[i];
    for (let j = x; j < to; j += 3) {
      path.push(
        j +
          "," +
          (
            y +
            ((end - y) * (j - x)) / (to - x) +
            noise * (random() - 0.5)
          ).toFixed(1),
      );
    }
  }
  return "M" + path.join(" ") + "L1220 280H0V270Z";
}
const ranges = [
  [
    "#c3e1c6",
    [
      [0, 154],
      [270, 124],
      [346, 132],
      [437, 102],
      [481, 108],
      [567, 65],
      [582, 70],
      [610, 52],
      [642, 76],
      [707, 98],
      [759, 86],
      [823, 110],
      [894, 79],
      [930, 90],
      [1024, 45],
      [1056, 60],
      [1132, 29],
      [1220, 68],
    ],
  ],
  [
    "#95c9a8",
    [
      [0, 182],
      [280, 136],
      [395, 153],
      [517, 116],
      [548, 124],
      [614, 104],
      [698, 132],
      [738, 115],
      [776, 124],
      [826, 144],
      [889, 132],
      [938, 103],
      [955, 105],
      [1046, 76],
      [1094, 41],
      [1134, 64],
      [1220, 55],
    ],
  ],
  [
    "#6aaa89",
    [
      [0, 200],
      [320, 154],
      [442, 177],
      [520, 142],
      [558, 150],
      [613, 132],
      [674, 146],
      [727, 159],
      [802, 174],
      [903, 154],
      [949, 125],
      [984, 129],
      [1065, 97],
      [1111, 88],
      [1172, 59],
      [1220, 77],
    ],
  ],
].map(([fill, points]) => ({ fill, d: ridge(points, 4) }));
function pine() {
  let d = "M0 0";
  const sides = [[], []];
  for (let i = 1; i < 17; i++) {
    const y = i * 5.75,
      w = (i + 1) * 1.18;
    for (let j = 0; j < 2; j++) {
      let s = j ? 1 : -1;
      sides[j].push(
        [s * w * 0.48, y - 6],
        [s * w * (0.78 + 0.36 * random()), y + random() * 3],
        [s * w * 0.73, y],
        [s * w * 0.82, y + 2],
        [s * w * 0.45, y - 0.8],
      );
    }
  }
  return (
    d +
    "L" +
    [...sides[0], [-1, 90], [-1, 100], [1, 100], [1, 90], ...sides[1].reverse()]
      .map(([x, y]) => x.toFixed(1) + " " + y.toFixed(1))
      .join(" ") +
    "Z"
  );
}
const pines = Array.from({ length: 4 }, pine);
function wood(start, end, spacing, ground, height) {
  const trees = [];
  for (let x = start; x < end; x += spacing * (0.55 + random())) {
    const size = height(x) * (0.35 + random() * 0.75);
    trees.push(
      <use
        key={x}
        href={"#pine" + Math.floor(random() * 4)}
        transform={
          "translate(" +
          x.toFixed(1) +
          " " +
          (ground(x) - size + 2).toFixed(1) +
          ") scale(" +
          (size / 100).toFixed(3) +
          ")"
        }
      />,
    );
  }
  return trees;
}
const woods = [
  wood(
    425,
    837,
    3,
    (x) => 176 - (837 - x) * 0.11 + 6 * Math.sin(x * 0.037),
    (x) => 13 + (837 - x) * 0.06,
  ),
  wood(
    859,
    1210,
    3,
    (x) => 175 - (x - 859) * 0.25 + 4 * Math.sin(x * 0.053),
    (x) => 10 + (x - 859) * 0.115,
  ),
  wood(
    455,
    734,
    7,
    (x) => 185 - (734 - x) * 0.15,
    (x) => 26 + (734 - x) * 0.2,
  ),
  wood(
    944,
    1200,
    7,
    (x) => 185 - (x - 944) * 0.19,
    (x) => 34 + (x - 944) * 0.24,
  ),
  wood(
    1080,
    1220,
    12,
    (x) => 237 - (x - 1080) * 0.17,
    (x) => 80 + (x - 1080) * 0.68,
  ),
  wood(
    344,
    626,
    8,
    (x) => 225 + (x - 626) * 0.1,
    (x) => 58 + (626 - x) * 0.27,
  ),
];
const ripples = Array.from({ length: 96 }, (_, i) => {
  const x = 635 + random() * 390,
    y = 174 + random() * 70;
  return (
    <path
      key={i}
      d={"M" + x + " " + y + "h" + (random() * 32 + 2)}
      stroke={Math.abs(x - 837) < 56 ? "#ffffdc" : "#ebffe3"}
      opacity={0.2 + random() * 0.7}
      strokeWidth={random() * 1.7}
    />
  );
});
const grass = Array.from({ length: 270 }, (_, i) => {
  const x = i < 130 ? random() * 700 : 926 + random() * 287,
    y =
      (x < 700 ? 241 - (700 - x) * 0.09 : 263 - (x - 926) * 0.19) +
      random() * 42;
  const size = random() * 12 + 3;
  return (
    <g
      key={i}
      transform={
        "translate(" + x + " " + y + ") rotate(" + (random() * 60 - 30) + ")"
      }
    >
      <path
        d={"M0 0q-4 -6 -1 -" + size + "Q1 -4 0 0"}
        fill={["#a6d788", "#d9ec96", "#559f69", "#226951"][i % 4]}
      />
      {i % 4 === 0 && (
        <circle
          cy={-size}
          r={1 + random() * 2}
          fill={i % 8 ? "#fffbd8" : "#ffda77"}
        />
      )}
    </g>
  );
});
export const Valley = React.memo(function Valley() {
  return (
    <svg
      className="valley"
      viewBox="0 0 1200 260"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#b8ebd6" />
          <stop offset=".65" stopColor="#fff8d3" />
        </linearGradient>
        <linearGradient id="lake" x2=".1" y2="1">
          <stop stopColor="#fff9cb" />
          <stop offset=".36" stopColor="#b1e6c8" />
          <stop offset="1" stopColor="#5bbeaa" />
        </linearGradient>
        <linearGradient id="meadow" x2=".1" y2="1">
          <stop stopColor="#d3e983" />
          <stop offset=".45" stopColor="#83c46b" />
          <stop offset="1" stopColor="#287c58" />
        </linearGradient>
        <linearGradient id="fog">
          <stop stopColor="#e1f6df" />
          <stop offset=".21" stopColor="#e1f6df" stopOpacity=".99" />
          <stop offset=".392" stopColor="#e1f6df" stopOpacity=".945" />
          <stop offset=".49" stopColor="#e1f6df" stopOpacity=".55" />
          <stop offset=".62" stopColor="#e1f6df" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="light">
          <stop stopColor="#fff9be" stopOpacity=".95" />
          <stop offset="1" stopColor="#fff4bf" stopOpacity="0" />
        </radialGradient>
        <filter id="texture">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".65"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        {pines.map((d, i) => (
          <path key={i} d={d} id={"pine" + i} />
        ))}
        <path
          id="cloud"
          d="M0 0q11-7 25-6 10-14 24-9 9-20 35-18 21 1 28 20 18-2 24 6 20 0 27 7Z"
        />
      </defs>
      <path d="M0 0H1200V260H0Z" fill="url(#sky)" />
      <ellipse cx="837" cy="107" rx="218" ry="148" fill="url(#light)" />
      <circle cx="837" cy="96" r="49" fill="#ffffdf" />
      <g fill="#fffef1" opacity=".75" className="drift">
        <use href="#cloud" transform="translate(436 65) scale(.93 .78)" />
        <use href="#cloud" transform="translate(935 55) scale(.74 .61)" />
        <use href="#cloud" transform="translate(681 82) scale(.88 .36)" />
      </g>
      {ranges.map((a, i) => (
        <path key={i} {...a} />
      ))}
      <g fill="#458e76">
        {woods[0]}
        {woods[1]}
      </g>
      <path d="M0 175q400-65 820-2l65-1 315-84v172H0Z" fill="#498e75" />
      <path d="M494 175H1114L1200 260H454Z" fill="url(#lake)" />
      {ripples}
      <g fill="#25765d">
        {woods[2]}
        {woods[3]}
        <path d="M441 125Q592 178 735 184L441 207ZM942 185l264-62v93Z" />
      </g>
      <path
        d="M831 193c126-16 185-8 369-61V260H872c55-38 167-31 187-46q32-14-228-21"
        fill="url(#meadow)"
      />
      <path
        d="M0 155q452-22 804 52c-151 11-210 5-66 34l98 19H0Z"
        fill="url(#meadow)"
      />
      <g fill="#165d49">
        {woods[5]}
        {woods[4]}
        <use href="#pine1" transform="translate(546 85) scale(1.37)" />
        <use href="#pine0" transform="translate(1121 51) scale(1.72)" />
      </g>
      <g transform="translate(960 157)">
        <path d="M0 29V9L13-2l17 12v19Z" fill="#f7c47a" />
        <path d="M27 10h36v19H27Z" fill="#965d40" />
        <path d="M-6 12 12-5h36l19 17H26L12 0 0 12Z" fill="#ac5631" />
        <path d="M-6 12 12-5l18 17h-5L12 0 0 12Z" fill="#6b4839" />
        <path d="M40-6v-6h6v10M5 29V16h8v13M17 16h6v6h-6" fill="#654333" />
        <path d="M33 16h8v7h-8m14-7h8v7h-8" fill="#ffde8e" />
      </g>
      <path
        d="M927 193q156-37 277 5v68H922q77-38 147-41t-142-32"
        fill="url(#meadow)"
      />
      <path d="M0 178q437-9 697 83H0Z" fill="#428d54" />
      <path d="M1200 180q-101 31-168 80h168Z" fill="#21694b" />
      {grass}
      <g
        fill="none"
        stroke="#275c48"
        strokeWidth="2"
        strokeLinecap="round"
        className="flock"
      >
        <path d="M675 43q8-2 13 5 4-10 15-10m10 22q6-1 10 4 3-7 10-8m5-29q5 0 8 4 3-6 9-6" />
      </g>
      <path d="M0 0H1200V260H0Z" fill="url(#fog)" />
      <rect
        width="100%"
        height="100%"
        filter="url(#texture)"
        opacity=".105"
        style={{ mixBlendMode: "multiply" }}
      />
    </svg>
  );
});
