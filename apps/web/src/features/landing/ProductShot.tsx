interface ProductShotProps {
  src: string;
  alt: string;
  width: number;
  height: number;
}

/**
 * A screenshot of the app. Shrunk to a phone's width the text would be
 * unreadable, so small screens show its left side at a legible size.
 */
export function ProductShot({ src, alt, width, height }: ProductShotProps) {
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-[0_24px_60px_-20px_rgb(20_33_61/0.45)]">
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        className="h-auto w-[640px] max-w-none sm:w-full"
      />
    </div>
  );
}
