export function KdsDishBackground({ image }: { image?: string | null }) {
  if (!image || image === '/images/menu-placeholder.svg') return null

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <img
        key={image}
        src={image}
        alt=""
        draggable={false}
        loading="lazy"
        onError={(event) => { event.currentTarget.hidden = true }}
        className="absolute inset-0 size-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-linear-to-r from-white via-white/90 to-white/40" />
    </div>
  )
}
