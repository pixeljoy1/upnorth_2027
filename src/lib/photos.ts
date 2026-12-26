import type { ImageMetadata } from 'astro';
import alts from '../data/photos.json';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/photos/*.jpg', { eager: true });

export function photo(name: string) {
  const file = files[`../assets/photos/${name}.jpg`];
  if (!file) throw new Error(`No photo called "${name}" in src/assets/photos`);
  const info = (alts as Record<string, { alt: string; focus?: string }>)[name];
  if (!info) throw new Error(`Add alt text for "${name}" in src/data/photos.json`);
  return { src: file.default, alt: info.alt, focus: info.focus ?? '50% 50%' };
}
