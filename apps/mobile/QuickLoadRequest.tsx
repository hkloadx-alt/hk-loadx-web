import { useState } from "react";
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View } from "react-native";
import ConnectLoadWhatsApp from "./ConnectLoadWhatsApp";
import { supabase } from "./src/lib/supabase";

const field = { backgroundColor: "#10243D", borderColor: "#42546B", borderWidth: 1, borderRadius: 12, color: "#FFFFFF", paddingHorizontal: 14, paddingVertical: 12, marginTop: 8 } as const;
export default function QuickLoadRequest() {
  const [company, setCompany] = useState("");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [pickup, setPickup] = useState("");
  const [drop, setDrop] = useState("");
  const [goods, setGoods] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState("");

  async function sendOtp() {
    setBusy(true); setMessage("");
    const normalized = email.trim().toLowerCase();
    if (!normalized) { setMessage("Enter your email address."); setBusy(false); return; }
    try {
      const { error } = await supabase.auth.signInWithOtp({ email: normalized, options: { shouldCreateUser: true } });
      if (error) setMessage(error.message);
      else { setEmail(normalized); setOtpSent(true); setMessage("6-digit code sent to your email."); }
    } catch {
      setMessage("We couldn't send the code. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  async function verifyOtp() {
    setBusy(true); setMessage("");
    if (!/^\d{6}$/.test(otp.trim())) { setMessage("Enter the 6-digit code sent to your email."); setBusy(false); return; }
    try {
      const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: otp.trim(), type: "email" });
      if (error) setMessage(error.message);
      else { setVerified(true); setMessage("Email verified. Post your load."); }
    } catch {
      setMessage("We couldn't verify the code. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  async function postLoad() {
    if (!verified || name.trim().length < 2 || mobile.replace(/\D/g, "").length < 8 || pickup.trim().length < 2 || drop.trim().length < 2 || goods.trim().length < 2) {
      setMessage("Complete the required details and verify your email."); return;
    }
    setBusy(true); setMessage("");
    try {
      const { data, error } = await supabase.rpc("submit_guest_booking", {
        p_company_name: company.trim() || name.trim(), p_contact_person: name.trim(), p_mobile: mobile.trim(),
        p_pickup_city: pickup.trim(), p_destination_city: drop.trim(), p_goods_type: goods.trim(),
        p_weight: null, p_vehicle_type: null, p_pickup_date: null,
      });
      await supabase.auth.signOut().catch(() => null);
      if (error) { setVerified(false); setOtpSent(false); setOtp(""); setMessage(error.message); return; }
      const result = data as { success?: boolean; booking_reference?: string } | null;
      if (!result?.success || !result.booking_reference) {
        setVerified(false); setOtpSent(false); setOtp("");
        setMessage("We couldn't confirm whether your load was posted. Please contact HK LOADX before retrying.");
        return;
      }
      setReference(result.booking_reference);
      setMessage("Load posted successfully. HK LOADX Admin will review it and contact you.");
      setCompany(""); setName(""); setMobile(""); setPickup(""); setDrop(""); setGoods(""); setEmail(""); setOtp(""); setVerified(false); setOtpSent(false);
    } catch {
      await supabase.auth.signOut().catch(() => null);
      setVerified(false); setOtpSent(false); setOtp("");
      setMessage("We couldn't confirm whether your load was posted. Please contact HK LOADX before retrying.");
    } finally {
      setBusy(false);
    }
  }

  return <View style={{ backgroundColor: "#0B2039", borderColor: "#D9A62E", borderWidth: 1, borderRadius: 18, padding: 18, marginTop: 18 }}>
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
      <Text style={{ color: "#F4C65B", fontSize: 12, fontWeight: "800", letterSpacing: 1, flex: 1 }}>QUICK LOAD POSTING</Text>
      <View style={{ flex: 1 }}><ConnectLoadWhatsApp /></View>
    </View>
    <Text style={{ color: "#FFFFFF", fontSize: 20, fontWeight: "800", marginTop: 6 }}>Post a load without creating an account</Text>
    <Text style={{ color: "#B9C5D3", marginTop: 5, marginBottom: 10 }}>Only basic load and contact details are needed. Admin handles the next steps.</Text>
    <TextInput style={field} value={company} onChangeText={setCompany} placeholder="Shipper Name (optional)" placeholderTextColor="#8290A3" />
    <TextInput style={field} value={name} onChangeText={setName} placeholder="Your name *" placeholderTextColor="#8290A3" />
    <TextInput style={field} value={mobile} onChangeText={setMobile} placeholder="Mobile number *" placeholderTextColor="#8290A3" keyboardType="phone-pad" />
    <TextInput style={field} value={pickup} onChangeText={setPickup} placeholder="Pickup city *" placeholderTextColor="#8290A3" />
    <TextInput style={field} value={drop} onChangeText={setDrop} placeholder="Delivery city *" placeholderTextColor="#8290A3" />
    <TextInput style={field} value={goods} onChangeText={setGoods} placeholder="Goods / material *" placeholderTextColor="#8290A3" />
    <TextInput style={field} value={email} onChangeText={setEmail} placeholder="Email address *" placeholderTextColor="#8290A3" keyboardType="email-address" autoCapitalize="none" editable={!otpSent && !verified} />
    {!verified && !otpSent ? <TouchableOpacity style={{ backgroundColor: "#F4C542", borderRadius: 24, padding: 14, marginTop: 12 }} onPress={sendOtp} disabled={busy}><Text style={{ color: "#07182B", textAlign: "center", fontWeight: "800" }}>{busy ? "Please wait..." : "SEND EMAIL OTP"}</Text></TouchableOpacity> : null}
    {otpSent && !verified ? <><TextInput style={field} value={otp} onChangeText={(v) => setOtp(v.replace(/\D/g, "").slice(0,6))} placeholder="6-digit OTP" placeholderTextColor="#8290A3" keyboardType="number-pad" /><TouchableOpacity style={{ backgroundColor: "#F4C542", borderRadius: 24, padding: 14, marginTop: 12 }} onPress={verifyOtp} disabled={busy || otp.length !== 6}><Text style={{ color: "#07182B", textAlign: "center", fontWeight: "800" }}>VERIFY EMAIL</Text></TouchableOpacity></> : null}
    {verified ? <TouchableOpacity style={{ backgroundColor: "#F4C542", borderRadius: 24, padding: 14, marginTop: 12 }} onPress={postLoad} disabled={busy}><Text style={{ color: "#07182B", textAlign: "center", fontWeight: "800" }}>{busy ? "POSTING..." : "POST LOAD"}</Text></TouchableOpacity> : null}
    {busy ? <ActivityIndicator color="#F4C542" style={{ marginTop: 10 }} /> : null}
    {!!message ? <Text style={{ color: "#F4D58A", marginTop: 12 }}>{message}</Text> : null}
    {!!reference ? <Text selectable style={{ color: "#75D6A1", fontWeight: "800", marginTop: 8 }}>Load Reference: {reference}</Text> : null}
  </View>;
}
