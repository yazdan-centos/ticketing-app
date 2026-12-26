import type { ReactElement, SVGProps } from 'react';

interface MapnaLogoProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
  primaryColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  title?: string;
  description?: string;
}

export default function MapnaLogo(props: MapnaLogoProps): ReactElement;
