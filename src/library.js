import { readFile } from 'node:fs/promises';

const sites = {
  Stripe: 'stripe.com',
  Linear: 'linear.app',
  Mercury: 'mercury.com',
  Vercel: 'vercel.com',
  Notion: 'notion.so',
  Anthropic: 'anthropic.com',
  Airbnb: 'airbnb.com',
  Figma: 'figma.com',
};

export async function library() {
  return Promise.all(
    Object.entries(sites).map(async ([name, domain]) => {
      const slug = name.toLowerCase();
      const markdown = await readFile(
        new URL('../examples/DESIGN-' + slug + '.md', import.meta.url),
        'utf8',
      );
      const sections = markdown.split(/^## \d+\. /m);
      const palette = new Map();
      for (const line of sections[2].split('\n')) {
        const hex = line.match(/#[\da-f]{6}(?:[\da-f]{2})?\b/i)?.[0].toLowerCase();
        if (!hex || palette.has(hex)) continue;
        const label = line
          .split('#')[0]
          .replace(/[-*_(:]/g, '')
          .trim();
        palette.set(hex, { hex, role: label || line.split('—')[1]?.trim() || 'Color' });
      }
      const typography = sections[3]
        .split('\n')
        .filter((line) => line.startsWith('|') && line.includes('px'))
        .map((line) => {
          const [, role, family, size, weight, lineHeight, tracking] = line
            .split('|')
            .map((x) => x.trim());
          return { role, family, size, weight, lineHeight, tracking: tracking || 'normal' };
        });
      const scale = (str) => [
        ...new Set((str.match(/\b\d+(?=px|,|\.)/g) ?? []).map((n) => n + 'px')),
      ];
      const spacing = scale(
        sections[5]
          .split('Grid & Container')[0]
          .split('\n')
          .filter((line) => /Spacing System|^\s*- \d+px:/.test(line))
          .join('\n'),
      ).sort((a, b) => parseFloat(a) - parseFloat(b));
      const radii = scale(sections[5].split('Border Radius Scale')[1] ?? '');
      return {
        tokens: {
          name,
          source: 'https://' + domain,
          kind: 'example',
          colors: [...palette.values()],
          typography,
          spacing,
          radii,
        },
        image: '/examples/' + slug + '.jpg',
        markdown,
      };
    }),
  );
}
