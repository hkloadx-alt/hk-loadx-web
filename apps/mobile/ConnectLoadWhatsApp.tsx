import { useState } from "react";
import { Linking, Text, TextInput, TouchableOpacity, View } from "react-native";

const WHATSAPP_NUMBER = "918830599625";
const inputStyle = { backgroundColor: "#07182B", borderColor: "#42546B", borderWidth: 1, borderRadius: 10, color: "#FFFFFF", paddingHorizontal: 12, paddingVertical: 11, marginTop: 6 } as const;
const labelStyle = { color: "#D7E0EA", fontSize: 12, fontWeight: "700" as const, marginTop: 10 };

export default function ConnectLoadWhatsApp() {
  const [pickup, setPickup] = useState("");
  const [delivery, setDelivery] = useState("");
  const [goods, setGoods] = useState("");
  const [weight, setWeight] = useState("");
  const [truck, setTruck] = useState("");
  const [date, setDate] = useState("");
  const [contact, setContact] = useState("");
  const [mobile, setMobile] = useState("");
  const [opening, setOpening] = useState(false);

  async function sendDetails() {
    if (pickup.trim().length < 2 || delivery.trim().length < 2 || goods.trim().length < 2) return;
    const message = [
      "Hello HK LOADX, I want to connect a load through WhatsApp.",
      "Pickup: " + pickup.trim(),
      "Delivery: " + delivery.trim(),
      "Goods: " + goods.trim(),
      "Weight: " + (weight.trim() || "Not specified"),
      "Truck Type: " + (truck.trim() || "Not specified"),
      "Pickup Date: " + (date.trim() || "To be confirmed"),
      "Contact Person: " + (contact.trim() || "Not provided"),
      "Mobile: " + (mobile.trim() || "Not provided"),
    ].join("\n");
    setOpening(true);
    try {
      await Linking.openURL("https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message));
    } catch {
      // Keep the form intact if WhatsApp cannot be opened.
    } finally {
      setOpening(false);
    }
  }

  return (
    <View style={{ backgroundColor: "#0B2039", borderColor: "#168C58", borderWidth: 1, borderRadius: 18, padding: 16, marginTop: 14 }}>
      <Text style={{ color: "#75D6A1", fontSize: 12, fontWeight: "800", letterSpacing: 1 }}>WHATSAPP LOAD CONNECT</Text>
      <Text style={{ color: "#FFFFFF", fontSize: 19, fontWeight: "800", marginTop: 6 }}>Connect Load WhatsApp</Text>
      <Text style={{ color: "#B9C5D3", fontSize: 12, marginTop: 5 }}>Fill load details and send them directly to HK LOADX.</Text>
      <Text style={labelStyle}>PICKUP LOCATION *</Text>
      <TextInput style={inputStyle} value={pickup} onChangeText={setPickup} placeholder="e.g. Pune" placeholderTextColor="#8290A3" />
      <Text style={labelStyle}>DELIVERY LOCATION *</Text>
      <TextInput style={inputStyle} value={delivery} onChangeText={setDelivery} placeholder="e.g. Mumbai" placeholderTextColor="#8290A3" />
      <Text style={labelStyle}>GOODS DETAILS *</Text>
      <TextInput style={inputStyle} value={goods} onChangeText={setGoods} placeholder="e.g. Industrial goods" placeholderTextColor="#8290A3" />
      <Text style={labelStyle}>WEIGHT</Text>
      <TextInput style={inputStyle} value={weight} onChangeText={setWeight} placeholder="e.g. 10 MT" placeholderTextColor="#8290A3" />
      <Text style={labelStyle}>TRUCK TYPE</Text>
      <TextInput style={inputStyle} value={truck} onChangeText={setTruck} placeholder="e.g. 32 ft" placeholderTextColor="#8290A3" />
      <Text style={labelStyle}>PICKUP DATE (YYYY-MM-DD)</Text>
      <TextInput style={inputStyle} value={date} onChangeText={setDate} placeholder="2027-01-15" placeholderTextColor="#8290A3" />
      <Text style={labelStyle}>CONTACT PERSON (OPTIONAL)</Text>
      <TextInput style={inputStyle} value={contact} onChangeText={setContact} placeholder="Your name" placeholderTextColor="#8290A3" />
      <Text style={labelStyle}>MOBILE (OPTIONAL)</Text>
      <TextInput style={inputStyle} value={mobile} onChangeText={setMobile} placeholder="Mobile number" placeholderTextColor="#8290A3" keyboardType="phone-pad" />
      <TouchableOpacity style={{ backgroundColor: "#168C58", borderRadius: 12, padding: 14, marginTop: 16, opacity: opening || pickup.trim().length < 2 || delivery.trim().length < 2 || goods.trim().length < 2 ? 0.55 : 1 }} onPress={sendDetails} disabled={opening || pickup.trim().length < 2 || delivery.trim().length < 2 || goods.trim().length < 2}>
        <Text style={{ color: "#FFFFFF", textAlign: "center", fontWeight: "800" }}>{opening ? "OPENING WHATSAPP..." : "CONNECT LOAD WHATSAPP"}</Text>
      </TouchableOpacity>
      <Text style={{ color: "#8290A3", fontSize: 11, marginTop: 8 }}>WhatsApp opens with your message ready. Review it and tap Send.</Text>
    </View>
  );
}
