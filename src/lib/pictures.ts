// Images stay in public/ at their usual URLs, which content.json, the agent files and
// WebMCP all point to. When the site builds, the ones the pages show are also resized
// and saved as AVIF and WebP, and the pages use those. Images are never enlarged.

export interface PictureData {
  /** srcset for each format, keyed by format name. */
  sources: Record<string, string>;
  /** Fallback image, with its width and height. */
  img: { src: string; w: number; h: number };
}

// Vite reads these globs while it builds, so each one spells out its options.

// Logos are shown at 64 px.
const logos = import.meta.glob<PictureData>(
  [
    '../../public/*.png',
    '!../../public/{favicon,android-chrome,apple-touch-icon,og-image,project-,education-}*',
  ],
  { eager: true, import: 'default', query: '?w=64;128;192&format=avif;webp&withoutEnlargement&as=picture' },
);

// Project images are shown up to about 500 px wide.
const projects = import.meta.glob<PictureData>('../../public/project-*.png', {
  eager: true,
  import: 'default',
  query: '?w=480;720;1000;1400&format=avif;webp&withoutEnlargement&as=picture',
});

// Pictures in posts are shown up to 672 px wide.
const postImages = import.meta.glob<PictureData>('../../public/images/*.{png,jpg,jpeg}', {
  eager: true,
  import: 'default',
  query: '?w=700;1000;1400&format=avif;webp&withoutEnlargement&as=picture',
});

const byUrl: Record<string, PictureData> = Object.fromEntries(
  Object.entries({ ...logos, ...projects, ...postImages }).map(([path, picture]) => [
    path.replace(/^\.\.\/\.\.\/public/, ''),
    picture,
  ]),
);

/** The optimised versions of the image at this public URL, such as "/project-one.png", if there are any. */
export function pictureFor(url: string): PictureData | undefined {
  return byUrl[url];
}

export const LOGO_SIZES = '64px';
export const PROJECT_SIZES = '(min-width: 768px) 500px, 100vw';
export const POST_IMAGE_SIZES = '(min-width: 1024px) 672px, min(800px, calc(100vw - 32px))';
