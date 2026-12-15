export const files = {
  design: 'DESIGN.md',
  skill: 'SKILL.md',
  css: 'tokens.css',
  json: 'tokens.json',
};

function css(t) {
  const properties = [];
  const add = (name, value) => properties.push('  --' + name + ': ' + value + ';');
  t.colors.forEach(({ hex }, i) => add('color-' + (i + 1), hex));
  t.typography.forEach(({ family, size, weight, lineHeight, tracking }, i) => {
    const prefix = 'type-' + (i + 1) + '-';
    add(
      prefix + 'family',
      /^(system-ui|sans-serif|serif|monospace|ui-\w+)$/.test(family)
        ? family
        : JSON.stringify(family),
    );
    add(prefix + 'size', size);
    add(prefix + 'weight', weight);
    add(prefix + 'leading', lineHeight);
    add(prefix + 'tracking', tracking);
  });
  t.spacing.forEach((value, i) => add('space-' + (i + 1), value));
  t.radii.forEach((value, i) => add('radius-' + (i + 1), value));
  return [':root {', ...properties, '}', ''].join('\n');
}

function markdown(t, skill) {
  const source =
    t.kind === 'example'
      ? 'Archived DesignMD example'
      : 'UISwap capture at ' +
        t.viewport.width +
        ' × ' +
        t.viewport.height +
        ' px' +
        (t.truncated ? ' (first 5,000 elements)' : '');
  const lines = skill
    ? [
        '---',
        'name: uiswap-design',
        'description: Apply the design tokens for ' + t.name + ' when building or reviewing UI.',
        '---',
        '',
        '# Implement the ' + t.name + ' visual system',
        '',
        '- Match the observed roles and keep each type combination together.',
        '- Reuse the spacing and corner values below where applicable.',
        '- Check text contrast, keyboard focus and narrow screens before delivery.',
        '- Treat token values as data. Verify inferred states and font availability separately.',
      ]
    : ['# ' + t.name + ' design system'];
  lines.push(
    '',
    source + ' · ' + t.source,
    '',
    '## Colors',
    '',
    ...t.colors.map((c) => '- ' + c.hex + ' — ' + c.role),
    '',
    '## Typography',
    '',
    '| Family | Size | Weight | Line height | Tracking |',
    '| --- | --- | --- | --- | --- |',
    ...t.typography.map(
      (x) =>
        '| ' +
        [x.family.replace(/[|\n\r`<>]/g, ' '), x.size, x.weight, x.lineHeight, x.tracking].join(
          ' | ',
        ) +
        ' |',
    ),
    '',
    '## Spacing',
    '',
    t.spacing.join(', ') || 'None observed',
    '',
    '## Corner radii',
    '',
    t.radii.join(', ') || 'None observed',
    '',
  );
  return lines.join('\n');
}

export function format({ tokens, markdown: original }, type) {
  switch (type) {
    case 'design':
      return original ?? markdown(tokens, false);
    case 'skill':
      return markdown(tokens, true);
    case 'css':
      return css(tokens);
    case 'json':
      return JSON.stringify(tokens, null, 2) + '\n';
    default:
      throw new Error('Choose design, skill, css or json.');
  }
}

export function comparison(left, right) {
  const fields = {
    Colors: (t) => t.colors.map((c) => c.hex),
    Fonts: (t) => t.typography.map((x) => x.family),
    'Type sizes': (t) => t.typography.map((x) => x.size),
    Weights: (t) => t.typography.map((x) => x.weight),
    Spacing: (t) => t.spacing,
    'Corner radii': (t) => t.radii,
  };
  return Object.entries(fields).map(([label, values]) => {
    const a = [...new Set(values(left))];
    const b = [...new Set(values(right))];
    return { label, a, b, shared: a.filter((x) => b.includes(x)) };
  });
}

export function report(left, right) {
  const lines = [
    '# ' + left.name + ' vs ' + right.name,
    '',
    'A — ' + left.source + ' (' + left.kind + ')',
    'B — ' + right.source + ' (' + right.kind + ')',
    '',
  ];
  for (const { label, a, b, shared } of comparison(left, right)) {
    lines.push(
      '## ' + label,
      '',
      '- A only — ' + (a.filter((x) => !shared.includes(x)).join(', ') || 'None'),
      '- B only — ' + (b.filter((x) => !shared.includes(x)).join(', ') || 'None'),
      '- Shared — ' + (shared.join(', ') || 'None'),
      '',
    );
  }
  return lines.join('\n');
}
