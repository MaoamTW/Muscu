const escapeText = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

export function renderBarChart(points = [], { format = (value) => String(value) } = {}) {
  const safe = points.map((point) => ({ label: String(point?.label ?? ""), value: Math.max(0, Number(point?.value) || 0) }));
  const width = 340, height = 150, left = 8, right = 8, base = 128, chartHeight = 94;
  const max = Math.max(1, ...safe.map((point) => point.value));
  const slot = safe.length ? (width - left - right) / safe.length : width - left - right;
  const barWidth = Math.max(4, Math.min(24, slot - 5));
  const maxIndex = safe.reduce((best, point, index) => point.value > (safe[best]?.value ?? -1) ? index : best, 0), currentIndex = safe.length - 1;
  const bars = safe.map((point, index) => { const show = safe.length <= 8 || index % 2 === currentIndex % 2; const x = left + index * slot + slot / 2, barHeight = point.value ? Math.max(2, (point.value / max) * chartHeight) : 2, y = base - barHeight; return `<rect class="${point.value ? "has-value" : ""} ${index === currentIndex ? "is-current" : ""}" x="${(x - barWidth / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${barHeight.toFixed(1)}" rx="3" />${show ? `<text x="${x.toFixed(1)}" y="146" text-anchor="middle">${escapeText(point.label)}</text>` : ""}`; });
  const indexes = [...new Set([maxIndex, currentIndex])].filter((index) => index >= 0 && safe[index]?.value);
  const values = indexes.map((index) => { const x = left + index * slot + slot / 2, close = indexes.length === 2 && Math.abs(maxIndex - currentIndex) === 1, rawY = base - Math.max(2, (safe[index].value / max) * chartHeight) - 6, y = Math.max(12, rawY - (close && index === maxIndex ? 12 : 0)); const anchor = index === currentIndex ? "end" : (x < 42 ? "start" : "middle"); return `<text class="is-value" x="${x.toFixed(1)}" y="${y}" text-anchor="${anchor}">${escapeText(format(safe[index].value))}</text>`; });
  const summary = safe.length ? `Volume : maximum ${format(safe[maxIndex].value)}, dernière période ${format(safe[currentIndex].value)}.` : "Aucune donnée.";
  return `<svg class="chart" viewBox="0 0 340 150" role="img" aria-label="${escapeText(summary)}">${bars.join("")}${values.join("")}</svg>`;
}
