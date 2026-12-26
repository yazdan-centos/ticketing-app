import { useId } from "react"
import { LAYERS } from "./mapnaLogoShapes.js"

// Each default can also be overridden from CSS through its variable.
const COLORS = {
  primary: "var(--mapna-primary, #3D4144)",
  accent: "var(--mapna-accent, #A7182D)",
  background: "var(--mapna-background, #FFF)",
}
const primaryColor = "#A7182D"
const accentColor = "#3D4144"

function MapnaLogo({
  size = 1024,
  primaryColor = COLORS.primary,
  accentColor = COLORS.accent,
  backgroundColor = COLORS.background,
  title = "Mapna logo",
  description,
  ...svgProps
}) {
  const id = useId()
  const titleId = `${id}-title`
  const descriptionId = `${id}-description`
  const fills = { primary: primaryColor, accent: accentColor }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 1024 1024"
      role="img"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      {...svgProps}
    >
      <title id={titleId}>{title}</title>
      {description && <desc id={descriptionId}>{description}</desc>}

      <rect width="100%" height="100%" style={{ fill: backgroundColor }} />

      {LAYERS.map(({ id: layerId, tone, fillRule, paths, rects = [] }) => (
        <g key={layerId} fillRule={fillRule} style={{ fill: fills[tone] }}>
          {paths.map((d, index) => (
            <path key={index} d={d} />
          ))}
          {rects.map(([x, y, width, height, rx]) => (
            <rect key={`${x}-${y}`} {...{ x, y, width, height, rx }} />
          ))}
        </g>
      ))}
    </svg>
  )
}

export default MapnaLogo
