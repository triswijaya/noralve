import { getImageProps } from "next/image";
import { views, type Finish, type View } from "@/lib/catalog";
import { frame, group, size as dimensions, type Frame } from "@/lib/photos";

const props = (name: Frame, sizes: string, alt = "") =>
  getImageProps({ src: `/images/${name}.webp`, alt, sizes, ...dimensions(name) }).props;

export default function Photo({
  name,
  alt,
  size = "100vw",
  early = false,
  portrait,
  className,
  full = false,
}: {
  name: Frame;
  alt: string;
  size?: string;
  /** Load straight away instead of when scrolled near. */
  early?: boolean;
  /** Replacement for tall screens. */
  portrait?: Frame;
  className?: string;
  /** Use the original file, for zooming. */
  full?: boolean;
}) {
  const { style, ...image } = props(name, size, alt);
  const img = (
    <img
      {...image}
      {...(full && { src: `/images/${name}.webp`, srcSet: undefined, sizes: undefined })}
      alt={alt}
      className={className}
      loading={early ? "eager" : "lazy"}
      fetchPriority={early ? "high" : "auto"}
      draggable={false}
    />
  );
  if (!portrait) return img;
  return (
    <picture>
      <source
        media="(max-aspect-ratio: 11/10)"
        srcSet={props(portrait, size).srcSet}
        sizes={size}
      />
      {img}
    </picture>
  );
}

export const stageSize = "(max-width:720px) 100vw, 55vw";

/** Loads the photos for a finish before showing it, so the page changes in one go. */
export async function decodeFinish(f: Finish, v: View, all: boolean) {
  const jobs: [Frame, string][] = [[frame(f, v), stageSize]];
  if (all) {
    const { portrait, scene } = group(f);
    const tall = portrait && matchMedia("(max-aspect-ratio: 11/10)").matches;
    jobs.push(
      [frame(f, "macro"), "(max-width:720px) 100vw, 52vw"],
      [
        tall ? portrait : scene,
        scene.startsWith("scenes/fold") ? "(max-width:720px) 100vw, 50vw" : "100vw",
      ],
      ...views.map((x): [Frame, string] => [frame(f, x), "72px"]),
    );
  }
  await Promise.all(
    jobs.map(([name, sizes]) => {
      const img = new Image();
      const { src, srcSet } = props(name, sizes);
      img.sizes = sizes;
      if (srcSet) img.srcset = srcSet;
      img.src = src;
      return img.decode();
    }),
  );
}
