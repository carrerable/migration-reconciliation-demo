// @ts-ignore: el proyecto no trae los tipos de Node
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const tokens: string = readFileSync('src/styles/tokens.css', 'utf8');
const base: string = readFileSync('src/styles/base.css', 'utf8');
const [light, dark] = tokens.split('@media (prefers-color-scheme: dark)');

const value = (name: string, isDark: boolean): string =>
  ((isDark && dark.match(new RegExp(`${name}:\\s*(#\\w{6})`))) || light.match(new RegExp(`${name}:\\s*(#\\w{6})`)))![1];

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

test.each(['ok', 'bad', 'warn', 'accent'].flatMap((c) => [[c, false], [c, true]] as const))('chip %s (dark: %s) has 4.5:1 or more', (chip, isDark) => {
  const rule = base.match(new RegExp(`^\\.chip\\.${chip} \\{ background: var\\((--[\\w-]+)\\); color: var\\((--[\\w-]+)\\)`, 'm'))!;
  const override = isDark ? base.match(new RegExp(`prefers-color-scheme: dark\\) \\{[^{}]*\\.chip\\.${chip}\\b[^{]*\\{ color: var\\((--[\\w-]+)\\)`)) : null;
  const [a, b] = [value(rule[1], isDark), value(override?.[1] ?? rule[2], isDark)].map(luminance).sort((x, y) => y - x);
  expect((a + 0.05) / (b + 0.05)).toBeGreaterThanOrEqual(4.5);
});
