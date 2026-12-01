declare module '*.jpg' {
  const asset: number;
  export default asset;
}
declare module '*.png' {
  const asset: number;
  export default asset;
}
declare module 'react-native-linear-gradient' {
  import type {ComponentType} from 'react';
  import type {ViewProps} from 'react-native';

  export interface LinearGradientProps extends ViewProps {
    colors: string[];
    locations?: number[] | null;
    start?: {x: number; y: number} | null;
    end?: {x: number; y: number} | null;
    angle?: number;
    useAngle?: boolean;
    angleCenter?: {x: number; y: number};
  }
  const LinearGradient: ComponentType<LinearGradientProps>;
  export default LinearGradient;
}
