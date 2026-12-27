import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { NoticeCard } from '@/components/NoticeCard';
import type { City, EmergencyResource } from '@/modules/knowledge/release';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing, typography } from '@/theme/tokens';

import type { Position } from './location.service';
import { cityNames } from './resources';

type MapLibrary = typeof import('@maplibre/maplibre-react-native');
type Bounds = [west: number, south: number, east: number, north: number];

interface ResourceMapProps {
  city: City | undefined;
  places: readonly EmergencyResource[];
  position: Position | undefined;
  onSelect: (place: EmergencyResource) => void;
}

// Free, and needs no key. The map library adds the required credits.
const mapStyle = 'https://tiles.openfreemap.org/styles/liberty';

const wholeArea: Bounds = [-79.02, 35.68, -78.47, 36.14];
const cityBounds: Record<City, Bounds> = {
  raleigh: [-78.82, 35.68, -78.47, 35.97],
  durham: [-79.02, 35.86, -78.75, 36.14],
};

/** Null in Expo Go, which does not include the native library. */
function loadMapLibrary() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Camera, Map, Marker } = require('@maplibre/maplibre-react-native') as MapLibrary;
    return { Camera, Map, Marker };
  } catch {
    return null;
  }
}

export function ResourceMap({ city, places, position, onSelect }: ResourceMapProps) {
  const { colors } = useTheme();
  const [library] = useState(loadMapLibrary);
  const [hasFailed, setHasFailed] = useState(false);

  if (!library || hasFailed) {
    return (
      <NoticeCard
        tone="information"
        title="Map not available"
        text="The lists below still work without the map."
      >
        {library && (
          <Button
            label="Try the map again"
            variant="secondary"
            onPress={() => setHasFailed(false)}
          />
        )}
      </NoticeCard>
    );
  }

  const { Camera, Map, Marker } = library;
  const area = city ? cityNames[city] : 'Raleigh–Durham';
  return (
    <View style={styles.container}>
      <View
        accessible
        accessibilityLabel={`Map of ${area}. The lists below have the same places.`}
        style={[styles.frame, { borderColor: colors.border, backgroundColor: colors.subtleSurface }]}
      >
        <View importantForAccessibility="no-hide-descendants" style={styles.map}>
          <Map
            mapStyle={mapStyle}
            androidView="texture"
            touchPitch={false}
            touchRotate={false}
            onDidFailLoadingMap={() => setHasFailed(true)}
          >
            {/* Never follows the user: loading map tiles would reveal where they are. */}
            <Camera bounds={city ? cityBounds[city] : wholeArea} />
            {places.map((place) => (
              <Marker
                key={place.id}
                id={place.id}
                lngLat={[place.longitude, place.latitude]}
                onPress={() => onSelect(place)}
              >
                <View style={styles.touchArea}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: colors.primary, borderColor: colors.onAction },
                    ]}
                  />
                </View>
              </Marker>
            ))}
            {position && (
              <Marker id="you" lngLat={[position.longitude, position.latitude]}>
                <View
                  style={[styles.you, { backgroundColor: colors.card, borderColor: colors.primary }]}
                >
                  <Text style={[typography.caption, { color: colors.textPrimary }]}>You</Text>
                </View>
              </Marker>
            )}
          </Map>
        </View>
      </View>
      <Text style={[typography.small, { color: colors.textMuted }]}>
        Map from OpenFreeMap. It needs internet. The lists below work offline.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  frame: { height: 262, borderWidth: 1, borderRadius: radii.card, overflow: 'hidden' },
  map: { flex: 1 },
  touchArea: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 18, height: 18, borderWidth: 3, borderRadius: radii.pill },
  you: {
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xxs,
    borderWidth: 2,
    borderRadius: radii.pill,
  },
});
