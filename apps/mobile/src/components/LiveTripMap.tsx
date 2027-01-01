import { AppleMaps, GoogleMaps } from "expo-maps";
import { Platform, StyleSheet, Text, View } from "react-native";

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
    return (
      <View style={styles.frame}>
        <GoogleMaps.View
          style={styles.map}
          cameraPosition={{ coordinates, zoom: 14 }}
          markers={[{ coordinates, title, snippet: subtitle, showCallout: true }]}
          properties={{ isTrafficEnabled: true }}
          uiSettings={{ compassEnabled: true, zoomControlsEnabled: true }}
        />
      </View>
    );
  }

  return <Text style={styles.unavailable}>Live maps are available in the HK LOADX mobile app.</Text>;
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
  unavailable: {
    color: "#AAB6C7",
    marginTop: 10,
    fontSize: 12,
  },
});
