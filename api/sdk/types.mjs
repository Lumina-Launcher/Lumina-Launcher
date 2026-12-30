// Shared by the local CLI and the handbook. The SDK has no runtime dependencies.
export const groups = ["core", "appearance", "native", "services", "kits", "webview"];

export function localizeType(entry, lang) {
  const index = lang === "zh-CN" ? 0 : lang === "zh-TW" ? 1 : 2;
  return {
    name: entry.name, description: entry.description[index], syntax: entry.syntax, example: entry.example,
    fields: entry.fields.map(field => ({ ...field, description: field.description[index] })),
    ...(entry.library && { library: entry.library })
  };
}

export function matchingTypes(types, query) {
  const search = query.trim().toLowerCase();
  if (!search) return types;
  const exact = types.find(type => type.name.toLowerCase() === search);
  if (exact) return [exact];
  const terms = search.split(/\s+/);
  return types.filter(type => {
    const text = [type.name, type.library, type.syntax, ...type.description, ...type.fields.flatMap(field =>
      [field.name, type.name + "." + field.name, field.type, ...field.description])].join("\n").toLowerCase();
    return terms.every(term => text.includes(term));
  });
}

// Only inspect type strings. Words inside sample code are often unrelated to the contract.
export function methodTypes(index, row) {
  const names = new Set();
  for (const signature of [row.returns, ...(row.params ?? []).map(p => p.type)]) {
    for (const token of signature.match(/[A-Za-z_$][\w$]*/g) ?? []) {
      const entry = index.get(token);
      if (entry && (!entry.library || row.library === entry.library)) names.add(entry);
    }
  }
  return [...names];
}
