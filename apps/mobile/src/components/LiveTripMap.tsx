import { AppleMaps } from "expo-maps";
import { Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";

type LiveTripMapProps = {
  latitude: number;
  longitude: number;
  title: string;
  subtitle: string;
};

export default function LiveTripMap({ latitude, longitude, title, subtitle }: LiveTripMapProps) {
  const coordinates = { latitude, longitude };

  if (Platform.OS === "ios") {
    return (
      <View style={styles.frame}>
        <AppleMaps.View
          style={styles.map}
          cameraPosition={{ coordinates, zoom: 14 }}
          annotations={[{ coordinates, title, text: subtitle, tintColor: "#D6B35B" }]}
          properties={{ isTrafficEnabled: true }}
        />
      </View>
    );
  }

  if (Platform.OS === "android") {
    const mapUrl = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
    return (
      <View style={styles.androidCard}>
        <View style={styles.pin}>
          <Text style={styles.pinGlyph}>⌖</Text>
        </View>
        <View style={styles.details}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          <Text style={styles.coordinates}>{latitude.toFixed(5)}, {longitude.toFixed(5)}</Text>
          <Text style={styles.note}>Open the location in your map app. No Google Maps SDK key or Google Maps billing is required for this link.</Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Open live location in Google Maps"
            style={styles.openButton}
            onPress={() => Linking.openURL(mapUrl)}
          >
            <Text style={styles.openButtonText}>Open Location in Maps ↗</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return <Text style={styles.unavailable}>Live location is available in the HK LOADX mobile app.</Text>;
}

const styles = StyleSheet.create({
  frame: {
    height: 230,
    width: "100%",
    overflow: "hidden",
    borderRadius: 14,
    marginTop: 12,
    backgroundColor: "#101F33",
  },
  map: {
    height: "100%",
    width: "100%",
  },
  androidCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginTop: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#34465D",
    backgroundColor: "#101F33",
  },
  pin: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#D6B35B",
  },
  pinGlyph: {
    color: "#071426",
    fontSize: 25,
    fontWeight: "700",
  },
  details: {
    flex: 1,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  subtitle: {
    color: "#D6B35B",
    fontSize: 12,
    marginTop: 3,
  },
  coordinates: {
    color: "#C7D2E0",
    fontSize: 11,
    marginTop: 8,
    fontVariant: ["tabular-nums"],
  },
  note: {
    color: "#AAB6C7",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 7,
  },
  openButton: {
    alignSelf: "flex-start",
    marginTop: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 9,
    backgroundColor: "#D6B35B",
  },
  openButtonText: {
    color: "#071426",
    fontSize: 12,
    fontWeight: "700",
  },
  unavailable: {
    color: "#AAB6C7",
    marginTop: 10,
    fontSize: 12,
  },
});
