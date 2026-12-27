export function Avatar({
  seed,
  name,
  size = 44,
}: {
  seed: string;
  name: string;
  size?: number;
}) {
  return (
    // Geometric avatars are generated SVGs, not optimized photos.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="avatar"
      src={`/api/v1/avatars/${encodeURIComponent(seed)}`}
      alt=""
      width={size}
      height={size}
      title={name}
    />
  );
}
