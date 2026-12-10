type LogoProps = { variant: 'tile'; size: number } | { variant: 'mark' };

export default function Logo(props: LogoProps) {
  const isTile = props.variant === 'tile';
  const color = isTile ? '#FFFFFF' : 'currentColor';
  const connectorWidth = isTile ? 43 : 70;

  return (
    <svg
      className={isTile ? 'logo-tile' : 'logo-mark'}
      width={isTile ? props.size : 16}
      height={isTile ? props.size : 12}
      viewBox={isTile ? '0 0 1254 1254' : '184 336 848 636'}
      aria-hidden="true"
      focusable="false"
    >
      {isTile && <rect width="1254" height="1254" fill="#373B90" />}
      <g fill={color} stroke={color} strokeLinecap="round" strokeLinejoin="round">
        <path d="M 276,416 L 477,533" fill="none" strokeWidth={connectorWidth} />
        <path d="M 256,650 H 460" fill="none" strokeWidth={connectorWidth} />
        <path d="M 838,784 L 982,922" fill="none" strokeWidth={isTile ? 56 : 72} />
        <ellipse cx="276" cy="416" rx="63" ry="65" stroke="none" />
        <ellipse cx="257" cy="650" rx="63" ry="65" stroke="none" />
        <ellipse
          cx="681.5"
          cy="619.5"
          rx="220"
          ry="226.5"
          fill="none"
          strokeWidth={isTile ? 51 : 70}
        />
      </g>
    </svg>
  );
}
