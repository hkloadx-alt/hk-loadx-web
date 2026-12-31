import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./src/lib/supabase";

type Role = "admin" | "executive" | "company" | "driver" | "transporter" | "pending";

const GOLD = "#D4AF57";
const NAVY = "#071426";
const PANEL = "#10233B";

const roleCopy: Record<Role, { title: string; subtitle: string; features: string[] }> = {
  company: { title: "Company Portal", subtitle: "Manage your transport requests and payments.", features: ["Request a Load", "Track Orders", "Insurance & Documents", "Payments & Receipts"] },
  transporter: { title: "Transporter Portal", subtitle: "Manage your own fleet and assigned orders.", features: ["Assigned Orders", "My Drivers", "My Vehicles", "Payout History"] },
  driver: { title: "Driver Portal", subtitle: "View assigned trips and delivery tasks.", features: ["Assigned Loads", "Accept / Reject Trip", "Update Trip Status", "Upload Delivery Proof"] },
  admin: { title: "Admin Operations", subtitle: "Manage orders, verification and settlements.", features: ["Load Review & Assignment", "Company / Fleet Verification", "Insurance & POD Review", "Payments & Payouts"] },
  executive: { title: "Executive Portal", subtitle: "Your authorized operations workspace.", features: ["Assigned Operations", "Order Monitoring", "Document Review"] },
  pending: { title: "Account Under Review", subtitle: "Your account is awaiting HK LOADX verification.", features: ["Account status", "Contact HK LOADX support"] },
};

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  async function loadRole(userId: string) {
    const { data, error } = await supabase.from("profiles").select("role").eq("id", userId).single();
    if (error || !data?.role || !(data.role in roleCopy)) {
      await supabase.auth.signOut();
      setSession(null);
      setRole(null);
      setMessage("Your HK LOADX role could not be verified. Please contact Admin.");
      return;
    }
    setRole(data.role as Role);
  }

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      if (data.session?.user) await loadRole(data.session.user.id);
      if (mounted) setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (!nextSession) setRole(null);
      else setTimeout(() => { if (mounted) void loadRole(nextSession.user.id); }, 0);
    });
    return () => { mounted = false; listener.subscription.unsubscribe(); };
  }, []);

  async function signIn() {
    setMessage("");
    if (!email.trim() || !password) { setMessage("Enter your registered email and password."); return; }
    setSubmitting(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error || !data.user) setMessage("Login failed. Check your details and try again.");
    else await loadRole(data.user.id);
    setSubmitting(false);
  }

  async function signOut() {
    setSubmitting(true);
    await supabase.auth.signOut();
    setRole(null);
    setSession(null);
    setPassword("");
    setSubmitting(false);
  }

  if (loading) {
    return <SafeAreaView style={styles.center}><StatusBar barStyle="light-content" backgroundColor={NAVY} /><ActivityIndicator color={GOLD} size="large" /></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={NAVY} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Text style={styles.brandTitle}>HK <Text style={styles.gold}>LOADX</Text></Text>
            <Text style={styles.tagline}>CONNECTING INDIA. DELIVERING TRUST.</Text>
          </View>

          {session && role ? (
            <View style={styles.panel}>
              <Text style={styles.eyebrow}>SECURE WORKSPACE</Text>
              <Text style={styles.heading}>{roleCopy[role].title}</Text>
              <Text style={styles.muted}>{roleCopy[role].subtitle}</Text>
              <View style={styles.emailPill}><Text style={styles.emailText}>{session.user.email}</Text></View>
              <View style={styles.featureList}>
                {roleCopy[role].features.map((feature) => (
                  <View key={feature} style={styles.featureRow}>
                    <View style={styles.dot} />
                    <Text style={styles.featureText}>{feature}</Text>
                  </View>
                ))}
              </View>
              <Text style={styles.note}>Your account role is verified from the HK LOADX database. Operational screens are being built in the next app phase.</Text>
              <TouchableOpacity style={styles.secondaryButton} onPress={signOut} disabled={submitting}>
                <Text style={styles.secondaryText}>{submitting ? "Please wait..." : "Sign Out"}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.panel}>
              <Text style={styles.eyebrow}>WELCOME BACK</Text>
              <Text style={styles.heading}>Sign in to continue</Text>
              <Text style={styles.muted}>Use your existing HK LOADX account. Access is controlled by your registered role.</Text>
              <Text style={styles.label}>EMAIL ADDRESS</Text>
              <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="name@company.com" placeholderTextColor="#8290A3" autoCapitalize="none" keyboardType="email-address" autoCorrect={false} />
              <Text style={styles.label}>PASSWORD</Text>
              <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="Enter password" placeholderTextColor="#8290A3" secureTextEntry />
              {!!message && <Text accessibilityRole="alert" style={styles.error}>{message}</Text>}
              <TouchableOpacity style={[styles.primaryButton, submitting && styles.disabled]} onPress={signIn} disabled={submitting}>
                {submitting ? <ActivityIndicator color={NAVY} /> : <Text style={styles.primaryText}>SECURE LOGIN</Text>}
              </TouchableOpacity>
              <Text style={styles.note}>New customer? Use Quick Load Connect on hkloadx.com to submit a load request.</Text>
            </View>
          )}
          <Text style={styles.footer}>HK LOADX • Secure Transport Network • India</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: NAVY },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: NAVY },
  content: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 22, paddingVertical: 30 },
  brand: { alignItems: "center", marginBottom: 28 },
  brandTitle: { color: "#FFFFFF", fontSize: 34, fontWeight: "900", letterSpacing: 1.2 },
  gold: { color: GOLD },
  tagline: { color: "#B6C0CD", fontSize: 10, letterSpacing: 2, marginTop: 7 },
  panel: { backgroundColor: PANEL, borderWidth: 1, borderColor: "#D4AF5740", borderRadius: 22, padding: 22 },
  eyebrow: { color: GOLD, fontSize: 11, fontWeight: "800", letterSpacing: 2, marginBottom: 10 },
  heading: { color: "#FFFFFF", fontSize: 25, fontWeight: "800", marginBottom: 8 },
  muted: { color: "#B6C0CD", fontSize: 14, lineHeight: 21, marginBottom: 22 },
  label: { color: "#E7D7AE", fontSize: 11, fontWeight: "800", letterSpacing: 1, marginBottom: 8, marginTop: 14 },
  input: { color: "#FFFFFF", backgroundColor: NAVY, borderWidth: 1, borderColor: "#536175", borderRadius: 11, paddingHorizontal: 14, paddingVertical: 14, fontSize: 15 },
  primaryButton: { backgroundColor: GOLD, borderRadius: 11, paddingVertical: 15, alignItems: "center", marginTop: 22 },
  primaryText: { color: NAVY, fontSize: 14, fontWeight: "900", letterSpacing: 1 },
  disabled: { opacity: 0.65 },
  error: { color: "#FF9A9A", marginTop: 14, fontSize: 13 },
  note: { color: "#9BA9B9", fontSize: 12, lineHeight: 18, marginTop: 20 },
  emailPill: { alignSelf: "flex-start", backgroundColor: NAVY, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 20 },
  emailText: { color: GOLD, fontSize: 12, fontWeight: "700" },
  featureList: { gap: 14 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 11 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: GOLD },
  featureText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600" },
  secondaryButton: { borderWidth: 1, borderColor: GOLD, borderRadius: 11, paddingVertical: 13, alignItems: "center", marginTop: 24 },
  secondaryText: { color: GOLD, fontWeight: "800" },
  footer: { textAlign: "center", color: "#65758A", fontSize: 10, letterSpacing: 1, marginTop: 24 },
});
