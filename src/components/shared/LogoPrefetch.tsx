/**
 * Mounts the next wave's logos invisibly in the DOM so the browser (especially iOS Safari)
 * keeps them decoded and ready, then paints them instantly when the wave swaps them in.
 */
export default function LogoPrefetch({ logos }: { logos: { src: string }[] }) {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed left-0 top-0 -z-10 h-[120px] w-[160px] overflow-hidden opacity-0">
      {logos.map(({ src }, i) =>
        src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={`${src}-${i}`} src={src} alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-contain" />
        ) : null
      )}
    </div>
  );
}
