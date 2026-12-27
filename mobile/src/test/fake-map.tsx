import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

/** Stands in for the native map library. Props can be read from the test IDs. */
export const Map = ({ children, ...props }: { children?: ReactNode }) => (
  <View testID="map" {...props}>
    {children}
  </View>
);

export const Camera = (props: object) => <View testID="camera" {...props} />;

interface MarkerProps {
  id: string;
  onPress?: () => void;
  children?: ReactNode;
}

export const Marker = ({ id, children, ...props }: MarkerProps) => (
  <Pressable testID={`marker-${id}`} {...props}>
    {children}
  </Pressable>
);
