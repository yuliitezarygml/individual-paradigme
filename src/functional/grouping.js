// ===== ФУНКЦИОНАЛЬНО: группировка через reduce =====
export const groupBy = keyFn => items =>
  items.reduce((acc, item) => {
    const k = keyFn(item);
    return { ...acc, [k]: [...(acc[k] ?? []), item] };
  }, {});

export const groupByStatus = groupBy(t => t.status);
