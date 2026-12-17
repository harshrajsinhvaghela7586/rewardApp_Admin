// eslint-disable-next-line @next/next/no-img-element
export default function Logo({ size = 36 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo.png"
      alt="Vinsure"
      width={size}
      height={size}
      className="logoImg"
      style={{ width: size, height: size }}
      decoding="async"
    />
  );
}
