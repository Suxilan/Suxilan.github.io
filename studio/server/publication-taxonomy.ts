import ts from 'typescript';
import { format } from 'prettier';
type Terms = { category?: string; series?: string; tags?: string[] };
const kinds = ['categories', 'series', 'tags'] as const;
function parse(source: string) {
  const file = ts.createSourceFile('taxonomy.ts', source, ts.ScriptTarget.Latest, true);
  let object: ts.ObjectLiteralExpression | undefined;
  function visit(node: ts.Node) {
    if (
      ts.isVariableDeclaration(node) &&
      node.name.getText(file) === 'taxonomy' &&
      node.initializer
    ) {
      const init = ts.isSatisfiesExpression(node.initializer)
        ? node.initializer.expression
        : node.initializer;
      if (ts.isObjectLiteralExpression(init)) object = init;
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  if (!object) throw new Error('词表结构无法识别，请先同步词表代码。');
  const result = {} as Record<
    (typeof kinds)[number],
    { node: ts.ArrayLiteralExpression; items: { label: string; slug: string }[] }
  >;
  for (const kind of kinds) {
    const prop = object.properties.find(
      (p) => ts.isPropertyAssignment(p) && p.name.getText(file) === kind,
    );
    if (!prop || !ts.isPropertyAssignment(prop) || !ts.isArrayLiteralExpression(prop.initializer))
      throw new Error('词表结构无效。');
    result[kind] = {
      node: prop.initializer,
      items: prop.initializer.elements.map((item) => {
        if (!ts.isObjectLiteralExpression(item)) throw new Error('词表仅支持文字条目。');
        const values: Record<string, string> = {};
        for (const p of item.properties) {
          if (!ts.isPropertyAssignment(p) || !ts.isStringLiteral(p.initializer))
            throw new Error('词表仅支持文字条目。');
          values[p.name.getText(file)] = p.initializer.text;
        }
        if (!values.label || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.slug))
          throw new Error('词表名称或路径无效。');
        return { label: values.label, slug: values.slug };
      }),
    };
  }
  return { file, object, result };
}
/** Publish only new terms used by this article; preserve other drafts' additions locally. */
export async function publicationTaxonomy(base: string, local: string, terms: Terms) {
  const a = parse(base),
    b = parse(local);
  const outside = (s: string, p: ReturnType<typeof parse>) =>
    s.slice(0, p.object.getStart(p.file)) + s.slice(p.object.end);
  if (outside(base, a).replace(/\s/g, '') !== outside(local, b).replace(/\s/g, ''))
    throw new Error('词表包含程序改动，请先同步站点功能。');
  const needed = {
    categories: terms.category ? [terms.category] : [],
    series: terms.series ? [terms.series] : [],
    tags: terms.tags || [],
  };
  const edits: { at: number; text: string }[] = [];
  const additions: string[] = [];
  for (const kind of kinds) {
    const old = a.result[kind].items,
      current = b.result[kind].items;
    if (
      new Set(current.map((i) => i.label)).size !== current.length ||
      new Set(current.map((i) => i.slug)).size !== current.length
    )
      throw new Error('词表名称或路径重复。');
    if (
      JSON.stringify(old) !==
      JSON.stringify(
        current.filter((item) => old.some((previous) => previous.label === item.label)),
      )
    )
      throw new Error('词表包含修改或删除，请单独审阅同步。');
    for (const label of needed[kind]) {
      if (old.some((i) => i.label === label)) continue;
      const item = current.find((i) => i.label === label);
      if (!item) throw new Error(`词表中缺少：${label}`);
      if (additions.includes(`${kind}: ${label}`)) continue;
      additions.push(`${kind}: ${label}`);
      const node = a.result[kind].node;
      const comma =
        node.elements.length &&
        !node.elements.hasTrailingComma &&
        !edits.some((e) => e.at === node.end - 1)
          ? ','
          : '';
      edits.push({
        at: node.end - 1,
        text: `${comma}\n{ label: ${JSON.stringify(item.label)}, slug: ${JSON.stringify(item.slug)} },\n`,
      });
    }
  }
  let content = base;
  // Combine insertions at the same position so multiple additions keep valid commas.
  const grouped = new Map<number, string>();
  for (const e of edits) grouped.set(e.at, (grouped.get(e.at) || '') + e.text);
  for (const [at, text] of [...grouped].sort((x, y) => y[0] - x[0]))
    content = content.slice(0, at) + text + content.slice(at);
  return {
    content: additions.length
      ? await format(content, { parser: 'typescript', singleQuote: true, printWidth: 100 })
      : base,
    additions,
  };
}
