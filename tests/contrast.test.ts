import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import test from "node:test";

import { VIZ_PALETTES } from "../lib/theme";

/*
 * NS-A01 / NS-A02 guardrail.
 *
 * The light theme previously reused the dark theme's pastel profit/loss/warning
 * hues, which fall to ~1.3:1 on white, and destructive callouts rendered pale
 * rose text on pale rose backgrounds. These tests read the real token values out
 * of app/globals.css and assert WCAG ratios against the surfaces each token is
 * actually painted on — so a future palette tweak cannot silently regress.
 */

type Rgb = [number, number, number];

const root = process.cwd();
const css = readFileSync(path.join(root, "app", "globals.css"), "utf8");

/** Pull `--name: r g b;` declarations out of one top-level block. */
function readBlock(source: string, selector: RegExp): Record<string, string> {
  const match = selector.exec(source);
  assert.ok(match, `missing ${selector} block in globals.css`);
  const start = match.index;
  assert.ok(start >= 0, `missing ${selector} block in globals.css`);
  const open = source.indexOf("{", start);
  let depth = 0;
  let end = open;
  for (let index = open; index < source.length; index += 1) {
    if (source[index] === "{") depth += 1;
    if (source[index] === "}") {
      depth -= 1;
      if (depth === 0) {
        end = index;
        break;
      }
    }
  }
  const body = source.slice(open + 1, end);
  const tokens: Record<string, string> = {};
  for (const match of body.matchAll(/--([\w-]+):\s*([\d]+)\s+([\d]+)\s+([\d]+)\s*;/g)) {
    tokens[match[1]] = `${match[2]} ${match[3]} ${match[4]}`;
  }
  return tokens;
}

const dark = readBlock(css, /\n {2}\.dark \{/);
const light = readBlock(css, /\n {2}\.light \{/);

function rgb(value: string): Rgb {
  const parts = value.split(" ").map(Number);
  assert.equal(parts.length, 3, `expected an rgb triplet, received "${value}"`);
  return [parts[0], parts[1], parts[2]];
}

function blend(foreground: Rgb, background: Rgb, alpha: number): Rgb {
  return foreground.map((channel, index) =>
    Math.round(channel * alpha + background[index] * (1 - alpha)),
  ) as Rgb;
}

function channelLuminance(channel: number): number {
  const value = channel / 255;
  return value <= 0.03928
    ? value / 12.92
    : Math.pow((value + 0.055) / 1.055, 2.4);
}

function luminance(color: Rgb): number {
  const [r, g, b] = color.map(channelLuminance);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground: Rgb, background: Rgb): number {
  const a = luminance(foreground);
  const b = luminance(background);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

const NORMAL = 4.5;
const LARGE_OR_GRAPHIC = 3;

interface ThemeSpec {
  name: string;
  tokens: Record<string, string>;
  /** Opaque surfaces that text is painted onto. */
  surfaces: Record<string, Rgb>;
}

function buildThemes(): ThemeSpec[] {
  const darkPanel = rgb(dark["panel"]);
  const darkSurface = rgb(dark["surface"]);
  const darkElevated = rgb(dark["elevated"]);
  const lightPanel = rgb(light["panel"]);
  const lightSidebar = rgb(light["sidebar"]);

  return [
    {
      name: "dark",
      tokens: dark,
      surfaces: {
        panel: darkPanel,
        surface: darkSurface,
        elevated: darkElevated,
        sidebar: rgb(dark.sidebar),
        field: rgb(dark.field),
        fieldSubtle: rgb(dark["field-subtle"]),
        toastSuccess: rgb(dark["toast-success"]),
        toastError: rgb(dark["toast-error"]),
        "loss callout": blend(rgb(dark.loss), darkSurface, 0.045),
        "warning callout": blend(rgb(dark.warning), darkPanel, 0.045),
        "profit callout": blend(rgb(dark.profit), darkPanel, 0.055),
        "info callout": blend(rgb(dark.info), darkSurface, 0.04),
      },
    },
    {
      name: "light",
      tokens: light,
      surfaces: {
        panel: lightPanel,
        surface: rgb(light.surface),
        elevated: rgb(light.elevated),
        sidebar: lightSidebar,
        field: rgb(light.field),
        fieldSubtle: rgb(light["field-subtle"]),
        toastSuccess: rgb(light["toast-success"]),
        toastError: rgb(light["toast-error"]),
        "loss callout": blend(rgb(light.loss), lightPanel, 0.045),
        "warning callout": blend(rgb(light.warning), lightPanel, 0.045),
        "profit callout": blend(rgb(light.profit), lightPanel, 0.055),
        "info callout": blend(rgb(light.info), lightPanel, 0.04),
      },
    },
  ];
}

/**
 * Semantic text tokens, with every opacity the components actually use.
 * `slate-400`, `slate-500` and friends are covered separately because they are
 * the muted/body ramp rather than profit/loss semantics.
 */
const TEXT_TOKENS: Array<{ token: string; alpha?: number }> = [
  { token: "profit" },
  { token: "profit", alpha: 0.9 },
  { token: "loss" },
  { token: "loss", alpha: 0.9 },
  { token: "danger-text" },
  { token: "danger-text", alpha: 0.8 },
  { token: "danger-text", alpha: 0.75 },
  { token: "danger-text-strong", alpha: 0.8 },
  { token: "danger-muted" },
  { token: "warning" },
  { token: "warning", alpha: 0.9 },
  { token: "warning-text", alpha: 0.8 },
  { token: "info" },
  { token: "accent" },
  { token: "sky" },
  { token: "sky", alpha: 0.8 },
  { token: "brand-blue" },
  { token: "slate-100" },
  { token: "slate-200" },
  { token: "slate-300" },
  { token: "slate-400" },
];

/** Tokens reserved for large numerals, icons and accents (>= 3:1). */
const LARGE_TOKENS = ["profit-strong", "loss-strong", "warning-strong", "info-strong", "accent-strong"];

function ratiosFor(
  theme: ThemeSpec,
  token: string,
  alpha = 1,
  skip?: (surface: string) => boolean,
): Array<{ surface: string; ratio: number }> {
  const fg = rgb(theme.tokens[token]);
  return Object.entries(theme.surfaces)
    .filter(([surface]) => !skip?.(surface))
    .map(([surface, bg]) => ({
      surface,
      ratio: contrast(alpha === 1 ? fg : blend(fg, bg, alpha), bg),
    }));
}

/*
 * Muted caption text (`--slate-500`). The dark value used to be the shipped
 * v1.0.0 hue (100 116 139) at 4.06:1 on panels; it was lifted to 116 134 158 so
 * captions clear 4.5:1 in both themes without competing with `--slate-400`.
 */
test("muted caption text meets 4.5:1 in both themes", () => {
  for (const theme of buildThemes()) {
    for (const surface of ["panel", "surface", "elevated", "sidebar"]) {
      const ratio = contrast(rgb(theme.tokens["slate-500"]), theme.surfaces[surface]);
      assert.ok(
        ratio >= NORMAL,
        `${theme.name}: --slate-500 on ${surface} is ${ratio.toFixed(2)}:1`,
      );
    }
  }
});

test("account avatar initials keep 4.5:1 in both themes", () => {
  for (const theme of buildThemes()) {
    for (const stop of ["avatar-from", "avatar-to"]) {
      const ratio = contrast(rgb(theme.tokens["avatar-text"]), rgb(theme.tokens[stop]));
      assert.ok(
        ratio >= NORMAL,
        `${theme.name}: --avatar-text on --${stop} is ${ratio.toFixed(2)}:1`,
      );
    }
  }
});

for (const theme of buildThemes()) {
  test(`${theme.name}: semantic text meets 4.5:1 on every surface it uses`, () => {
    for (const { token, alpha } of TEXT_TOKENS) {
      // Sky, brand blue and muted slate are never placed on the tinted callouts.
      const skip = (surface: string) =>
        surface.includes("callout") &&
        ["sky", "brand-blue", "slate-100", "slate-200", "slate-300", "slate-muted"].includes(token);
      const results = ratiosFor(theme, token, alpha, skip);
      for (const { surface, ratio } of results) {
        const label = `--${token}${alpha && alpha !== 1 ? ` @${alpha}` : ""} on ${surface}`;
        assert.ok(
          ratio >= NORMAL,
          `${theme.name}: ${label} is ${ratio.toFixed(2)}:1 (needs ${NORMAL}:1)`,
        );
      }
    }
  });

  test(`${theme.name}: accent numerals and icons meet 3:1`, () => {
    for (const token of LARGE_TOKENS) {
      for (const { surface, ratio } of ratiosFor(theme, token)) {
        assert.ok(
          ratio >= LARGE_OR_GRAPHIC,
          `${theme.name}: --${token} on ${surface} is ${ratio.toFixed(2)}:1`,
        );
      }
    }
  });

  test(`${theme.name}: destructive and primary buttons keep labelled contrast`, () => {
    const pairs: Array<[string, string, number]> = [
      ["on-danger", "danger-solid", NORMAL],
      ["on-danger", "danger-solid-hover", NORMAL],
      ["on-danger", "danger-solid-soft", NORMAL],
      ["on-info", "info-solid", NORMAL],
      ["on-info", "info-solid-hover", NORMAL],
      ["on-danger-soft", "danger-solid-soft", NORMAL],
      ["on-danger-soft", "danger-soft-hover", NORMAL],
      ["on-primary", "primary", NORMAL],
      ["on-primary", "primary-hover", NORMAL],
    ];
    for (const [text, background, minimum] of pairs) {
      const ratio = contrast(rgb(theme.tokens[text]), rgb(theme.tokens[background]));
      assert.ok(
        ratio >= minimum,
        `${theme.name}: --${text} on --${background} is ${ratio.toFixed(2)}:1 (needs ${minimum}:1)`,
      );
    }
  });

  test(`${theme.name}: focus indicators are distinguishable from surfaces`, () => {
    // The dark focus halo/border are pre-composited at their shipped opacities
    // (ring-mint-400/50, border-mint-400/35); they are intentionally left as the
    // v1.0.0 appearance, so only the light theme is held to the 3:1 target.
    if (theme.name === "dark") return;
    for (const token of ["focus-ring", "focus-halo", "focus-border", "focus-danger"]) {
      for (const [surface, bg] of Object.entries(theme.surfaces).slice(0, 7)) {
        const ratio = contrast(rgb(theme.tokens[token]), bg);
        assert.ok(
          ratio >= LARGE_OR_GRAPHIC,
          `${theme.name}: --${token} on ${surface} is ${ratio.toFixed(2)}:1`,
        );
      }
    }
  });

  test(`${theme.name}: chart furniture stays visible`, () => {
    const background = rgb(theme.tokens.panel);
    const keys = ["profit", "profitDeep", "profitLight", "loss", "neutral", "axis"] as const;
    for (const key of keys) {
      const value = VIZ_PALETTES[theme.name as "dark" | "light"][key];
      const match = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(value);
      assert.ok(match, `${theme.name}: ${key} chart colour should be a 6-digit hex`);
      const rgbValue: Rgb = [
        parseInt(match[1], 16),
        parseInt(match[2], 16),
        parseInt(match[3], 16),
      ];
      const ratio = contrast(rgbValue, background);
      assert.ok(
        ratio >= LARGE_OR_GRAPHIC,
        `${theme.name}: chart ${key} (${value}) on panel is ${ratio.toFixed(2)}:1`,
      );
    }
  });
}

test("light surfaces are genuinely light and dark surfaces genuinely dark", () => {
  for (const [name, token] of [
    ["panel", "panel"],
    ["surface", "surface"],
    ["field", "field"],
  ] as const) {
    assert.ok(luminance(rgb(light[token])) > 0.85, `light ${name} should be near-white`);
    assert.ok(luminance(rgb(dark[token])) < 0.05, `dark ${name} should be near-black`);
  }
});

test("dark theme hues are byte-identical to the original v1.0.0 palette", () => {
  // Guards the "preserve dark theme" requirement for every retargeted token.
  const expected: Record<string, string> = {
    profit: "125 243 196",
    "profit-strong": "69 227 167",
    loss: "253 164 175",
    "loss-strong": "251 113 133",
    "danger-text": "254 205 211",
    "danger-text-strong": "255 228 230",
    "danger-solid": "251 113 133",
    "danger-solid-hover": "253 164 175",
    "danger-solid-soft": "253 164 175",
    "danger-soft-hover": "254 205 211",
    "danger-muted": "161 130 136",
    "on-danger": "24 7 11",
    "on-danger-soft": "4 17 11",
    "on-info": "4 17 11",
    "on-primary": "4 17 11",
    warning: "252 211 77",
    "warning-strong": "251 191 36",
    "warning-text": "254 243 199",
    info: "103 232 249",
    "info-strong": "34 211 238",
    accent: "196 181 253",
    "accent-strong": "167 139 250",
    sky: "125 211 252",
    "brand-blue": "147 197 253",
    "brand-blue-strong": "96 165 250",
  };
  for (const [token, value] of Object.entries(expected)) {
    assert.equal(dark[token], value, `dark --${token} drifted from the shipped hue`);
  }

  // The chart/meter hues are consumed from lib/theme.ts, not globals.css.
  assert.deepEqual(
    VIZ_PALETTES.dark,
    {
      profit: "#45e3a7",
      profitDeep: "#2dd4bf",
      profitLight: "#7df3c4",
      loss: "#fb7185",
      neutral: "#7b859a",
      grid: "rgba(148, 163, 184, 0.075)",
      axis: "#7b859a",
      reference: "rgba(148, 163, 184, 0.18)",
      dot: "#080d12",
      stroke: "#45e3a7",
    },
    "dark chart palette drifted from the shipped v1.0.0 colours",
  );
});

test("components paint no raw profit/loss/warning hues any more", () => {
  const componentsDirectory = path.join(root, "components");
  const legacy =
    /^(?:hover:|focus:|focus-visible:|group-hover:)*(?:text|bg|border|ring|from|via|to|fill|stroke)-(?:mint|rose|amber|cyan|violet|sky|blue)-\d{2,3}(?:\/|[\s"`]|$)/;

  for (const file of readdirSync(componentsDirectory)) {
    if (!file.endsWith(".tsx")) continue;
    const source = readFileSync(path.join(componentsDirectory, file), "utf8");
    for (const match of source.matchAll(/[a-z-]*(?:text|bg|border|ring|from|via|to|fill|stroke)-(?:mint|rose|amber|cyan|violet|sky|blue)-\d{2,3}[^\s"`]*/g)) {
      const utility = match[0];
      const bare = utility.replace(/^(?:hover|focus|focus-visible|group-hover|disabled|active):/, "");
      assert.ok(
        !legacy.test(bare),
        `${file}: "${utility}" should use a semantic token instead of a raw hue`,
      );
    }
  }
});
