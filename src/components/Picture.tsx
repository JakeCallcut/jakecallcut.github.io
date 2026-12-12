import type { ImgHTMLAttributes } from 'react';
import { pictureFor } from '../lib/pictures';

type PictureProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet'> & {
  /** Public URL of the image, such as "/project-one.png". */
  src?: string;
  /** How wide the image is shown, so the browser can pick the smallest file that looks sharp. */
  sizes: string;
};

/**
 * An image from public/, served as AVIF or WebP at the width the browser needs.
 * Falls back to the original file when the build made no smaller versions of it.
 */
export default function Picture({ src, sizes, width, height, ...rest }: PictureProps) {
  const picture = src ? pictureFor(src) : undefined;
  if (!picture) return <img src={src} width={width} height={height} {...rest} />;

  return (
    <picture>
      {Object.entries(picture.sources).map(([format, srcSet]) => (
        <source key={format} type={`image/${format}`} srcSet={srcSet} sizes={sizes} />
      ))}
      <img src={picture.img.src} width={width ?? picture.img.w} height={height ?? picture.img.h} {...rest} />
    </picture>
  );
}
