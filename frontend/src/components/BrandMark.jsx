const LINK_PATH =
  'M 32.2 22.8 V 12.6 A 6.4 6.4 0 0 1 45.0 12.6 V 19.6 A 6.4 6.4 0 0 1 41.2 25.4'
const ANGLES = [0, 60, 120, 180, 240, 300]

/**
 * Chainmark AI signature 6-fold interwoven chain aperture mark.
 * Renders either as a standalone <svg> or a nested SVG <g> (for FlowField).
 */
export default function BrandMark({
  size = 28,
  className = '',
  asGroup = false,
  x = 0,
  y = 0,
}) {
  const strokeWidth = size <= 28 ? 4.3 : size <= 44 ? 4.0 : 3.8

  const markGeometry = (
    <>
      <g strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {ANGLES.map((deg, idx) => (
          <path
            key={deg}
            d={LINK_PATH}
            stroke={idx % 2 === 0 ? '#f2efe9' : '#a855f7'}
            transform={`rotate(${deg} 32 32)`}
          />
        ))}
      </g>
      <path
        d="M 32 26.8 Q 32 32 37.2 32 Q 32 32 32 37.2 Q 32 32 26.8 32 Q 32 32 32 26.8 Z"
        fill="#c084fc"
      />
    </>
  )

  if (asGroup) {
    const scale = size / 64
    return (
      <g className={className} transform={`translate(${x} ${y}) scale(${scale})`}>
        {markGeometry}
      </g>
    )
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {markGeometry}
    </svg>
  )
}
