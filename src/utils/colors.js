export function getTagColorRaw(tag) {
  if (!tag) return { h: 220, s: 20, l: 30 };
  
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = tag.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const hue = Math.abs(hash % 360);
  return { h: hue, s: 80, l: 65 };
}

export function getTagColor(tag) {
  const { h, s, l } = getTagColorRaw(tag);
  return `hsl(${h}, ${s}%, ${l}%)`;
}

export function getTagBgColor(tag, opacity = 0.15) {
  const { h, s, l } = getTagColorRaw(tag);
  return `hsla(${h}, ${s}%, ${l}%, ${opacity})`;
}
