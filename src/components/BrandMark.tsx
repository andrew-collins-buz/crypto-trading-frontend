type BrandMarkProps = {
  className?: string;
  title?: string;
};

/** Hive Network brand mark — gold hex labyrinth */
export function BrandMark({ className = "h-8 w-8", title = "Hive Network" }: BrandMarkProps) {
  return (
    <img
      src="/hive-mark.png"
      alt={title}
      title={title}
      className={`rounded-lg object-cover ${className}`}
      width={64}
      height={64}
      decoding="async"
    />
  );
}
