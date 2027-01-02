import { useEffect, useRef, useState } from "react";
import type { ElementRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as TaskManager from "expo-task-manager";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Image,
  Linking,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import type { Session } from "@supabase/supabase-js";
import * as Location from "expo-location";
import * as DocumentPicker from "expo-document-picker";
import { isSupabaseConfigured, supabase } from "./src/lib/supabase";
import QuickLoadRequest from "./QuickLoadRequest";
import ConnectLoadWhatsApp from "./ConnectLoadWhatsApp";
import { GOLD, NAVY, PANEL, HKX_COLORS } from "./src/theme/tokens";
import LiveTripMap from "./src/components/LiveTripMap";
import { getRoleNavigation, type RoleDestination } from "./src/navigation/roleNavigation";

const LOCATION_TASK_NAME = "hk-loadx-active-trip-location";
const ACTIVE_TRIP_STORAGE_KEY = "hkloadx.active-trip-id";

function isExpiryDatePast(date: string | null | undefined) {
  if (!date) return false;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return date.slice(0, 10) < today;
}

function createGpsEventId() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    return (char === "x" ? random : (random & 0x3) | 0x8).toString(16);
  });
}

TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
  if (error) return;
  const locations = (data as { locations?: Location.LocationObject[] } | undefined)?.locations ?? [];
  if (locations.length === 0) return;
  const tripId = await AsyncStorage.getItem(ACTIVE_TRIP_STORAGE_KEY);
  if (!tripId) return;
  const { data: activeSessions, error: tripError } = await supabase.rpc("get_my_active_trip_session");
  if (tripError) return;
  const trip = (activeSessions ?? []).find((item: { id: string; status: string }) => item.id === tripId);
  if (!trip || trip.status !== "active") {
    await AsyncStorage.removeItem(ACTIVE_TRIP_STORAGE_KEY);
    if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME)) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
    }
    return;
  }
  await supabase.rpc("sync_trip_location_batch", {
    p_trip_id: tripId,
    p_locations: locations.map((location) => ({
      event_id: createGpsEventId(),
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      accuracy_m: location.coords.accuracy ?? 1000,
      speed_mps: location.coords.speed,
      heading_degrees: location.coords.heading,
      altitude_m: location.coords.altitude,
      captured_at: new Date(location.timestamp).toISOString(),
    })),
  });
});

type Role = "admin" | "executive" | "company" | "driver" | "transporter" | "pending";

type LiveTripLocation = { trip_id: string; load_id: string; pickup_city: string; drop_city: string; trip_status: string; trip_started_at: string; latitude: number | null; longitude: number | null; accuracy_m: number | null; speed_mps: number | null; heading_degrees: number | null; location_captured_at: string | null; location_received_at: string | null; location_status: string };
type ExecutiveLoad = { id: string; pickup_city: string; drop_city: string; material_type: string | null; truck_type: string | null; weight: string | null; pickup_date: string | null; status: string; created_at: string };
type AdminExecutive = { id: string; full_name: string | null };
type ExecutivePermissionRow = { executive_id: string; can_manage_loads: boolean; can_manage_drivers: boolean; can_verify_drivers: boolean; can_manage_routes: boolean; can_manage_companies: boolean; can_manage_rates: boolean; can_manage_payments: boolean; can_manage_invoices: boolean };
type AdminTransporter = { id: string; business_name: string };
type AdminIndependentDriver = { id: string; user_id: string; licence_number: string | null; verification_status: string; account_status: string; transporter_id: string | null };
type AdminDriverVehicle = { id: string; driver_id: string; vehicle_type: string; registration_number: string; capacity_tonnes: number | null; verification_status: string };
type AdminInsuranceStatus = { load_id: string; verification_status: string; invoice_value: number; insured_value: number; policy_start_date: string; policy_expiry_date: string };
type AdminLoad = { id: string; company_id: string | null; shipper_name?: string | null; shipper_contact_person?: string | null; shipper_mobile?: string | null; booking_reference?: string | null; pickup_city: string; drop_city: string; material_type: string | null; truck_type: string | null; weight: string | null; pickup_date: string | null; status: string; company_rate: number | null; company_offer_rate: number | null; final_company_rate: number | null; rate_negotiation_status: string; negotiation_rounds: number };
type AdminFleetVehicle = { id: string; transporter_id?: string; driver_id?: string; vehicle_type: string; registration_number: string; capacity_tonnes: number | null; verification_status: string; rc_document_path?: string | null; vehicle_photo_path?: string | null; availability?: boolean };
type AdminVehicleKycDoc = { vehicle_id: string | null; document_type: string; storage_path: string; verification_status: string; expires_on: string | null; created_at: string };
type AdminCompanyKycDocument = { id: string; company_id: string; document_type: string; storage_path: string; expires_on: string | null; verification_status: string; rejection_reason: string | null; created_at: string };
type AdminCompanyAccount = { id: string; company_name: string; gstin: string | null; verification_status: string; account_status: string };
type AdminTransporterAccount = { id: string; business_name: string; gstin: string | null; verification_status: string; account_status: string };
type AdminDriverAccount = { id: string; user_id: string; licence_number: string | null; transporter_id: string | null; verification_status: string; account_status: string };
type AdminDriverKycDocument = { id: string; driver_id: string; vehicle_id: string | null; document_type: string; storage_path: string; expires_on: string | null; verification_status: string; rejection_reason: string | null; created_at: string };
type AdminTransporterKycDocument = { id: string; transporter_id: string; vehicle_id: string | null; document_type: string; storage_path: string; expires_on: string | null; verification_status: string; rejection_reason: string | null; created_at: string };
type AdminInsurance = { load_id: string; insurer_name: string; policy_number: string; invoice_value: number; insured_value: number; policy_start_date: string; policy_expiry_date: string; theft_cover: boolean; policy_document_path: string; verification_status: string; admin_note: string | null };
type AdminProof = { load_id: string; delivery_photo_path: string; receipt_document_path: string | null; receiver_name: string; receiver_mobile: string; submitted_at: string; verification_status: string; admin_note: string | null };
type AdminPayoutLoad = { id: string; pickup_city: string; drop_city: string; status: string; final_company_rate: number; final_transporter_rate: number; company_advance_percent: number; payee_type: string | null; assigned_to: string | null; assigned_transporter_id: string | null; assigned_transporter_vehicle_id: string | null };
type AdminMoneyMovement = { id: string; load_id: string; amount: number; payment_direction: string; payment_type: string; status: string; payment_stage: string | null; payment_method: string | null; transaction_reference: string | null; created_at: string };
type AdminPayment = { id: string; load_id: string; amount: number; payment_method: string | null; transaction_reference: string | null; receipt_document_path: string | null; payment_stage: string | null; created_at: string };
type CompanyProfile = { id: string; company_name: string; gstin: string | null; verification_status: string; account_status: string };
type CompanyKycDocument = { id: string; document_type: string; storage_path: string; verification_status: string; rejection_reason: string | null; created_at: string };
type CompanyLoad = { id: string; pickup_city: string; drop_city: string; material_type: string | null; truck_type: string | null; weight: string | null; pickup_date: string | null; status: string; company_rate: number | null; company_offer_rate: number | null; final_company_rate: number | null; company_advance_percent: number; rate_negotiation_status: string | null; negotiation_rounds: number; created_at: string };
type CompanyInsurance = { load_id: string; insurer_name: string; policy_number: string; invoice_value: number; insured_value: number; policy_start_date: string; policy_expiry_date: string; theft_cover: boolean; policy_document_path: string; verification_status: string; admin_note: string | null };
type CompanyPayment = { id: string; load_id: string; amount: number; payment_method: string | null; transaction_reference: string | null; status: string; payment_stage: string | null; admin_note: string | null; paid_at: string | null; created_at: string };
type CompanyDeliveryProof = { load_id: string; verification_status: string };
type CompanyInvoice = { invoice_id: string; load_id: string; invoice_number: string; invoice_type: string; taxable_amount: number; gst_amount: number; total_amount: number; status: string; created_at: string };
type TransporterDriverInvite = { id: string; full_name: string; email: string; phone: string; licence_number: string; invite_status: string; invite_token: string; expires_at: string; created_at: string };
type TransporterProfile = { id: string; business_name: string; gstin: string | null; verification_status: string; account_status: string };
type FleetDriver = { id: string; user_id: string; licence_number: string; availability: boolean; verification_status: string; account_status: string };
type FleetVehicle = { id: string; vehicle_type: string; registration_number: string; capacity_tonnes: number | null; assigned_driver_id: string | null; verification_status: string; availability: boolean };
type TransporterPayout = { payment_id: string; amount: number; payment_method: string | null; transaction_reference: string | null; payment_status: string; payment_stage: string | null; paid_at: string | null; created_at: string; pickup_city: string; drop_city: string };
type TransporterLoad = { id: string; pickup_city: string; drop_city: string; truck_type: string | null; weight: string | null; pickup_date: string | null; status: string; final_transporter_rate: number | null; rate_negotiation_status: string | null };
type TransporterKycDocument = { id: string; vehicle_id: string | null; document_type: string; document_number: string | null; expires_on: string | null; verification_status: "pending" | "approved" | "rejected"; rejection_reason: string | null; created_at: string };

type DriverTripSession = { id: string; load_id: string; status: string };
type DriverProfile = { id: string; licence_number: string | null; verification_status: string; account_status: string; transporter_id: string | null };
type DriverVehicle = { id: string; vehicle_type: string; registration_number: string; capacity_tonnes: number | null; verification_status: string; rc_document_path: string | null; vehicle_photo_path: string | null };
type DriverKycDocument = { id: string; vehicle_id: string | null; document_type: string; storage_path: string; expires_on: string | null; verification_status: string; rejection_reason: string | null };
type DriverProof = { load_id: string; verification_status: string; admin_note: string | null; submitted_at: string | null };
type DriverLoad = {
  id: string;
  pickup_city: string;
  drop_city: string;
  material_type: string | null;
  truck_type: string | null;
  weight: string | null;
  pickup_date: string | null;
  status: string;
  driver_response: string | null;
  created_at: string;
};

const LOGO_URI = require("./assets/hk-loadx-final-logo.png");

const roleCopy: Record<Role, { title: string; subtitle: string; features: string[] }> = {
  company: { title: "Shipper Portal", subtitle: "Manage your goods movement requests and payments.", features: ["Request a Load", "Track Orders", "Insurance & Documents", "Payments & Receipts"] },
  transporter: { title: "Transporter Portal", subtitle: "Manage your own fleet and assigned orders.", features: ["Assigned Orders", "My Drivers", "My Vehicles", "Payout History"] },
  driver: { title: "Driver Portal", subtitle: "View assigned trips and delivery tasks.", features: ["Assigned Loads", "Accept / Reject Trip", "Update Trip Status", "Upload Delivery Proof"] },
  admin: { title: "Admin Operations", subtitle: "Manage orders, verification and settlements.", features: ["Load Review & Assignment", "Shipper / Fleet Verification", "Insurance & POD Review", "Payments & Payouts"] },
  executive: { title: "Executive Portal", subtitle: "Your authorized operations workspace.", features: ["Assigned Operations", "Order Monitoring", "Document Review"] },
  pending: { title: "Account Under Review", subtitle: "Your account is awaiting HK LOADX verification.", features: ["Account status", "Contact HK LOADX support"] },
};

function BrandLaunchScreen({ ready }: { ready: boolean }) {
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    }).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const partProgress = useRef([new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)]).current;
  const partOffset = useRef([
    new Animated.Value(-1),
    new Animated.Value(1),
    new Animated.Value(-1),
  ]).current;
  const glow = useRef(new Animated.Value(0.48)).current;
  const sweep = useRef(new Animated.Value(-1)).current;
  const loadingProgress = useRef(new Animated.Value(0)).current;
  const brandReveal = useRef(new Animated.Value(0)).current;
  const halo = useRef(new Animated.Value(0)).current;
  const particles = useRef([0,1,2,3].map(() => new Animated.Value(0))).current;
  const loadingDots = useRef([
    new Animated.Value(0.28),
    new Animated.Value(0.28),
    new Animated.Value(0.28),
  ]).current;

  useEffect(() => {
    if (reduceMotion) {
      partProgress.forEach((value) => value.setValue(1));
      partOffset.forEach((value) => value.setValue(0));
      glow.setValue(0.68);
      sweep.setValue(1);
      brandReveal.setValue(1);
      halo.setValue(1);
      particles.forEach((value) => value.setValue(1));
      loadingDots.forEach((value) => value.setValue(0.8));
      return;
    }

    const revealParts = Animated.stagger(260, partProgress.map((progress, index) =>
      Animated.parallel([
        Animated.timing(progress, {
          toValue: 1,
          duration: 760,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(partOffset[index], {
          toValue: 0,
          friction: 8,
          tension: 62,
          useNativeDriver: true,
        }),
      ])
    ));

    const glowLoop = Animated.loop(Animated.sequence([
      Animated.timing(glow, { toValue: 0.82, duration: 1150, useNativeDriver: true }),
      Animated.timing(glow, { toValue: 0.48, duration: 1150, useNativeDriver: true }),
    ]));
    const sweepLoop = Animated.sequence([
      Animated.delay(1150),
      Animated.loop(Animated.timing(sweep, {
        toValue: 1,
        duration: 2100,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      })),
    ]);
    const haloLoop = Animated.loop(Animated.sequence([
      Animated.timing(halo, { toValue: 1, duration: 1900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(halo, { toValue: 0, duration: 1900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    const particleLoops = particles.map((particle, index) => Animated.loop(Animated.sequence([
      Animated.delay(index * 260),
      Animated.timing(particle, { toValue: 1, duration: 1500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(particle, { toValue: 0, duration: 700, useNativeDriver: true }),
    ])));
    const dotLoops = loadingDots.map((dot, index) => Animated.loop(Animated.sequence([
      Animated.delay(index * 170),
      Animated.timing(dot, { toValue: 1, duration: 360, useNativeDriver: true }),
      Animated.timing(dot, { toValue: 0.28, duration: 520, useNativeDriver: true }),
      Animated.delay(180),
    ])));

    revealParts.start();
    Animated.sequence([
      Animated.delay(1050),
      Animated.timing(brandReveal, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
    glowLoop.start();
    haloLoop.start();
    particleLoops.forEach((loop) => loop.start());
    sweepLoop.start();
    dotLoops.forEach((loop) => loop.start());

    return () => {
      revealParts.stop();
      glowLoop.stop();
      haloLoop.stop();
      particleLoops.forEach((loop) => loop.stop());
      sweepLoop.stop();
      dotLoops.forEach((loop) => loop.stop());
    };
  }, [brandReveal, glow, halo, loadingDots, particles, partOffset, partProgress, reduceMotion, sweep]);

  useEffect(() => {
    if (reduceMotion) {
      loadingProgress.setValue(ready ? 1 : 0.9);
      return;
    }
    const progressAnimation = Animated.timing(loadingProgress, {
      toValue: ready ? 1 : 0.9,
      duration: ready ? 420 : 3200,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    });
    progressAnimation.start();
    return () => progressAnimation.stop();
  }, [loadingProgress, ready, reduceMotion]);

  const progressWidth = loadingProgress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });
  const glowScale = glow.interpolate({ inputRange: [0.48, 0.82], outputRange: [0.96, 1.06] });
  const haloScale = halo.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1.22] });
  const haloOpacity = halo.interpolate({ inputRange: [0, 1], outputRange: [0.06, 0.22] });
  const sweepX = sweep.interpolate({ inputRange: [-1, 1], outputRange: [-230, 230] });
  const logoSliceHeight = 170 / 3;

  return (
    <SafeAreaView style={styles.launch}>
      <StatusBar barStyle="light-content" />
      <View style={styles.launchLogoStage}>
        <Animated.View style={[styles.launchLogoHalo, { opacity: haloOpacity, transform: [{ scale: haloScale }] }]} />
        <Animated.View style={[styles.launchLogoGlow, { opacity: glow, transform: [{ scale: glowScale }] }]} />
        {!reduceMotion ? particles.map((particle, index) => (
          <Animated.View key={`logo-particle-${index}`} pointerEvents="none" style={[styles.launchLogoParticle, styles[["launchParticleOne", "launchParticleTwo", "launchParticleThree", "launchParticleFour"][index] as keyof typeof styles], { opacity: particle.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 0.9, 0] }), transform: [{ translateY: particle.interpolate({ inputRange: [0, 1], outputRange: [12, -24] }), scale: particle.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.45, 1.1, 0.2] }) }] }]} />
        )) : null}
        <View style={styles.launchLogoParts}>
          {[0, 1, 2].map((index) => {
            const translateX = partOffset[index].interpolate({ inputRange: [-1, 0, 1], outputRange: [-58, 0, 58] });
            return (
              <Animated.View
                key={index}
                style={[
                  styles.launchLogoPartBand,
                  {
                    top: index * logoSliceHeight,
                    opacity: partProgress[index],
                    transform: [{ translateX }],
                  },
                ]}
              >
                <Image
                  source={LOGO_URI}
                  style={[styles.launchLogoPartImage, { top: -index * logoSliceHeight }]}
                  resizeMode="contain"
                />
              </Animated.View>
            );
          })}
          {!reduceMotion ? (
            <View pointerEvents="none" style={styles.launchLogoSweepClip}>
              <Animated.View style={[styles.launchLightSweep, { transform: [{ translateX: sweepX }, { rotate: "18deg" }] }]} />
            </View>
          ) : null}
        </View>
      </View>
      <Animated.View style={[styles.launchBrandReveal, { opacity: brandReveal, transform: [{ translateY: brandReveal.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>
        <Text style={styles.launchBrandName}>HK LOADX</Text>
        <Text style={styles.launchBrandTagline}>CONNECTING INDIA. DELIVERING TRUST.</Text>
      </Animated.View>
      <View style={styles.launchLoadingBlock}>
        <View accessibilityLabel="Loading HK LOADX" accessibilityRole="progressbar" style={styles.launchProgressTrack}>
          <Animated.View style={[styles.launchProgressFill, { width: progressWidth }]} />
        </View>
        <Text style={styles.launchLoadingLabel}>PREPARING YOUR WORKSPACE</Text>
        <View style={styles.launchLoadingRow}>
          {loadingDots.map((dot, index) => (
            <Animated.View key={index} style={[styles.launchLoadingDot, { opacity: dot, transform: [{ scale: dot.interpolate({ inputRange: [0.28, 1], outputRange: [0.78, 1.18] }) }] }]} />
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authScreen, setAuthScreen] = useState<"welcome" | "signin" | "signup">("signup");
  const [registrationLocationChoice, setRegistrationLocationChoice] = useState<"pending" | "allowed" | "skipped">("pending");
  const [registrationLocationBusy, setRegistrationLocationBusy] = useState(false);
  const [locationSettingsBusy, setLocationSettingsBusy] = useState(false);
  const [locationSettingsStatus, setLocationSettingsStatus] = useState<"unknown" | "enabled" | "disabled">("unknown");
  const [role, setRole] = useState<Role | null>(null);
  const [activeDestination, setActiveDestination] = useState<RoleDestination>("overview");
  const workspaceScrollRef = useRef<ElementRef<typeof ScrollView>>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [splashDone, setSplashDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [driverProfile, setDriverProfile] = useState<DriverProfile | null>(null);
  const [driverTripSession, setDriverTripSession] = useState<DriverTripSession | null>(null);
  const [driverTripSessionChecked, setDriverTripSessionChecked] = useState(false);
  const tripWatchRef = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => {
    const firstDestination = getRoleNavigation(role)[0]?.id ?? "overview";
    setActiveDestination(firstDestination);
  }, [role]);

  useEffect(() => {
    let cancelled = false;
    void AsyncStorage.getItem("hkloadx.registration-location-choice").then((choice) => {
      if (!cancelled && (choice === "allowed" || choice === "skipped")) {
        setRegistrationLocationChoice(choice);
      }
    }).catch(() => {
      // If local preference storage is unavailable, keep the optional prompt visible.
    });
    return () => { cancelled = true; };
  }, []);

  async function chooseRegistrationLocation(allow: boolean) {
    if (registrationLocationBusy) return;
    setRegistrationLocationBusy(true);
    try {
      let choice: "allowed" | "skipped" = "skipped";
      if (allow) {
        const permission = await Location.requestForegroundPermissionsAsync();
        choice = permission.status === "granted" ? "allowed" : "skipped";
      }
      setRegistrationLocationChoice(choice);
      await AsyncStorage.setItem("hkloadx.registration-location-choice", choice);
      if (allow && choice === "skipped") {
        setMessage("Location permission was not granted. You can still register and enter your details manually.");
      }
    } catch {
      setRegistrationLocationChoice("skipped");
      await AsyncStorage.setItem("hkloadx.registration-location-choice", "skipped").catch(() => {});
      if (allow) setMessage("Location could not be accessed. You can still register and enter your details manually.");
    } finally {
      setRegistrationLocationBusy(false);
    }
  }
  async function manageLocationPermission() {
    if (locationSettingsBusy) return;
    setLocationSettingsBusy(true);
    setMessage("");
    try {
      let permission = await Location.getForegroundPermissionsAsync();
      if (permission.status !== "granted" && permission.canAskAgain) {
        permission = await Location.requestForegroundPermissionsAsync();
      } else if (permission.status !== "granted" && !permission.canAskAgain) {
        await Linking.openSettings();
        setMessage("Open your device Settings, choose HK LOADX permissions, and enable Location if you want location-based features.");
      }
      setLocationSettingsStatus(permission.status === "granted" ? "enabled" : "disabled");
      if (permission.status === "granted") {
        setMessage("Location permission is enabled. Live trip tracking still requires separate Driver consent when starting a trip.");
      }
    } catch {
      setMessage("Unable to open location settings. You can enable Location from your device Settings.");
    } finally {
      setLocationSettingsBusy(false);
    }
  }

  const [driverVehicles, setDriverVehicles] = useState<DriverVehicle[]>([]);
  const [driverKycDocs, setDriverKycDocs] = useState<DriverKycDocument[]>([]);
  const [driverKycExpiry, setDriverKycExpiry] = useState("");
  const [driverKycUploading, setDriverKycUploading] = useState<string | null>(null);
  const [driverVehicleType, setDriverVehicleType] = useState("");
  const [driverVehicleRegistration, setDriverVehicleRegistration] = useState("");
  const [driverVehicleCapacity, setDriverVehicleCapacity] = useState("");
  const [driverVehicleRc, setDriverVehicleRc] = useState<{ uri: string; name: string; mimeType: string | null; size?: number | null } | null>(null);
  const [driverVehiclePhoto, setDriverVehiclePhoto] = useState<{ uri: string; name: string; mimeType: string | null; size?: number | null } | null>(null);
  const [driverVehicleSubmitting, setDriverVehicleSubmitting] = useState(false);
  const [driverLoads, setDriverLoads] = useState<DriverLoad[]>([]);
  const [driverProofs, setDriverProofs] = useState<DriverProof[]>([]);
  const [selectedPodLoadId, setSelectedPodLoadId] = useState<string | null>(null);
  const [podPhoto, setPodPhoto] = useState<{ uri: string; name: string; mimeType: string | null; size?: number | null } | null>(null);
  const [podReceipt, setPodReceipt] = useState<{ uri: string; name: string; mimeType: string | null; size?: number | null } | null>(null);
  const [podReceiverName, setPodReceiverName] = useState("");
  const [podReceiverMobile, setPodReceiverMobile] = useState("");
  const [podSubmitting, setPodSubmitting] = useState(false);
  const [loadsLoading, setLoadsLoading] = useState(false);
  const [loadActionId, setLoadActionId] = useState<string | null>(null);
  const [companyLiveLocations, setCompanyLiveLocations] = useState<LiveTripLocation[]>([]);
  const [adminLiveLocations, setAdminLiveLocations] = useState<LiveTripLocation[]>([]);
  const [expandedCompanyTripMapId, setExpandedCompanyTripMapId] = useState<string | null>(null);
  const [expandedAdminTripMapId, setExpandedAdminTripMapId] = useState<string | null>(null);
  const [executiveLoads, setExecutiveLoads] = useState<ExecutiveLoad[]>([]);
  const [executiveLoading, setExecutiveLoading] = useState(false);
  const [executivePermissions, setExecutivePermissions] = useState<Record<string, boolean>>({});
  const navigationItems = getRoleNavigation(role, {
    manage_loads: executivePermissions.can_manage_loads,
    manage_drivers: executivePermissions.can_manage_drivers,
    verify_drivers: executivePermissions.can_verify_drivers,
    manage_routes: executivePermissions.can_manage_routes,
    manage_companies: executivePermissions.can_manage_companies,
    manage_rates: executivePermissions.can_manage_rates,
    manage_payments: executivePermissions.can_manage_payments,
    manage_invoices: executivePermissions.can_manage_invoices,
  });
  const activeNavigationItem = navigationItems.find((item) => item.id === activeDestination) ?? navigationItems[0];
  const [adminLoads, setAdminLoads] = useState<AdminLoad[]>([]);
  const [adminAuditLogs, setAdminAuditLogs] = useState<Array<{ id: string; load_id: string; admin_user_id: string; action_key: string; reason: string; created_at: string }>>([]);
  const [adminAuditError, setAdminAuditError] = useState("");
  const [adminLoadSearch, setAdminLoadSearch] = useState("");
  const [adminReviewSearch, setAdminReviewSearch] = useState("");
  const [adminReviewType, setAdminReviewType] = useState<"all" | "shipper" | "driver" | "transporter">("all");
  const [adminInsuranceStatuses, setAdminInsuranceStatuses] = useState<AdminInsuranceStatus[]>([]);
  const [adminTransporters, setAdminTransporters] = useState<AdminTransporter[]>([]);
  const [adminExecutives, setAdminExecutives] = useState<AdminExecutive[]>([]);
  const [adminExecutivePermissions, setAdminExecutivePermissions] = useState<ExecutivePermissionRow[]>([]);
  const [adminIndependentDrivers, setAdminIndependentDrivers] = useState<AdminIndependentDriver[]>([]);
  const [adminDriverVehicles, setAdminDriverVehicles] = useState<AdminDriverVehicle[]>([]);
  const [adminSelectedDrivers, setAdminSelectedDrivers] = useState<Record<string, string>>({});
  const [adminSelectedDriverVehicles, setAdminSelectedDriverVehicles] = useState<Record<string, string>>({});
  const [adminDriverPayoutRates, setAdminDriverPayoutRates] = useState<Record<string, string>>({});
  const [adminManualOverrides, setAdminManualOverrides] = useState<Record<string, boolean>>({});
  const [adminSelectedTransporters, setAdminSelectedTransporters] = useState<Record<string, string>>({});
  const [adminTransporterRates, setAdminTransporterRates] = useState<Record<string, string>>({});
  const [adminInsurances, setAdminInsurances] = useState<AdminInsurance[]>([]);
  const [adminTransporterKycDocs, setAdminTransporterKycDocs] = useState<AdminTransporterKycDocument[]>([]);
  const [adminDriverKycDocs, setAdminDriverKycDocs] = useState<AdminDriverKycDocument[]>([]);
  const [adminCompanyKycDocs, setAdminCompanyKycDocs] = useState<AdminCompanyKycDocument[]>([]);
  const [adminCompanyKycAllDocs, setAdminCompanyKycAllDocs] = useState<AdminCompanyKycDocument[]>([]);
  const [adminTransporterBusinessKycDocs, setAdminTransporterBusinessKycDocs] = useState<AdminTransporterKycDocument[]>([]);
  const [adminDriverPersonalKycDocs, setAdminDriverPersonalKycDocs] = useState<AdminDriverKycDocument[]>([]);
  const [adminPendingCompanies, setAdminPendingCompanies] = useState<AdminCompanyAccount[]>([]);
  const [adminPendingTransporters, setAdminPendingTransporters] = useState<AdminTransporterAccount[]>([]);
  const [adminPendingDrivers, setAdminPendingDrivers] = useState<AdminDriverAccount[]>([]);
  const [adminTransporterKycAllDocs, setAdminTransporterKycAllDocs] = useState<AdminVehicleKycDoc[]>([]);
  const [adminDriverKycAllDocs, setAdminDriverKycAllDocs] = useState<AdminVehicleKycDoc[]>([]);
  const [adminPendingTransporterVehicles, setAdminPendingTransporterVehicles] = useState<AdminFleetVehicle[]>([]);
  const [adminPendingDriverVehicles, setAdminPendingDriverVehicles] = useState<AdminFleetVehicle[]>([]);
  const [adminProofs, setAdminProofs] = useState<AdminProof[]>([]);
  const [adminPayments, setAdminPayments] = useState<AdminPayment[]>([]);
  const [adminPayoutLoads, setAdminPayoutLoads] = useState<AdminPayoutLoad[]>([]);
  const [adminOutgoingPayments, setAdminOutgoingPayments] = useState<AdminMoneyMovement[]>([]);
  const [adminIncomingPayments, setAdminIncomingPayments] = useState<AdminMoneyMovement[]>([]);
  const [adminVerifiedProofs, setAdminVerifiedProofs] = useState<string[]>([]);
  const [selectedAdminPayoutLoadId, setSelectedAdminPayoutLoadId] = useState<string | null>(null);
  const [adminPayoutStage, setAdminPayoutStage] = useState<"advance" | "balance" | "full">("advance");
  const [adminPayoutAmount, setAdminPayoutAmount] = useState("");
  const [adminPayoutMethod, setAdminPayoutMethod] = useState<"upi" | "bank_transfer">("bank_transfer");
  const [adminPayoutReference, setAdminPayoutReference] = useState("");
  const [adminPayoutNote, setAdminPayoutNote] = useState("");
  const [adminReviewNote, setAdminReviewNote] = useState("");
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminActionId, setAdminActionId] = useState<string | null>(null);
  const [adminRateInput, setAdminRateInput] = useState("");
  const [companyProfile, setCompanyProfile] = useState<CompanyProfile | null>(null);
  const [companyLoads, setCompanyLoads] = useState<CompanyLoad[]>([]);
  const [companyInsuranceDocs, setCompanyInsuranceDocs] = useState<CompanyInsurance[]>([]);
  const [companyKycDocs, setCompanyKycDocs] = useState<CompanyKycDocument[]>([]);
  const [companyKycUploading, setCompanyKycUploading] = useState<string | null>(null);
  const [selectedInsuranceLoadId, setSelectedInsuranceLoadId] = useState<string | null>(null);
  const [insuranceInsurer, setInsuranceInsurer] = useState("");
  const [insurancePolicyNumber, setInsurancePolicyNumber] = useState("");
  const [insuranceInvoiceValue, setInsuranceInvoiceValue] = useState("");
  const [insuranceInsuredValue, setInsuranceInsuredValue] = useState("");
  const [insuranceStartDate, setInsuranceStartDate] = useState("");
  const [insuranceExpiryDate, setInsuranceExpiryDate] = useState("");
  const [insuranceTheftCover, setInsuranceTheftCover] = useState(false);
  const [insuranceFile, setInsuranceFile] = useState<{ uri: string; name: string; mimeType: string | null; size?: number | null } | null>(null);
  const [insuranceSubmitting, setInsuranceSubmitting] = useState(false);
  const [companyPayments, setCompanyPayments] = useState<CompanyPayment[]>([]);
  const [companyDeliveryProofs, setCompanyDeliveryProofs] = useState<CompanyDeliveryProof[]>([]);
  const [selectedPaymentLoadId, setSelectedPaymentLoadId] = useState<string | null>(null);
  const [companyPaymentStage, setCompanyPaymentStage] = useState<"advance" | "balance" | "full">("advance");
  const [companyPaymentAmount, setCompanyPaymentAmount] = useState("");
  const [companyPaymentMethod, setCompanyPaymentMethod] = useState<"upi" | "bank_transfer">("upi");
  const [companyPaymentReference, setCompanyPaymentReference] = useState("");
  const [companyPaymentReceipt, setCompanyPaymentReceipt] = useState<{ uri: string; name: string; mimeType: string | null; size?: number | null } | null>(null);
  const [companyPaymentSubmitting, setCompanyPaymentSubmitting] = useState(false);
  const [companyInvoices, setCompanyInvoices] = useState<CompanyInvoice[]>([]);
  const [companyLoading, setCompanyLoading] = useState(false);
  const [companySubmitting, setCompanySubmitting] = useState(false);
  const [companyWhatsappMessage, setCompanyWhatsappMessage] = useState("");
  const [companyRateActionId, setCompanyRateActionId] = useState<string | null>(null);
  const [companyOfferRate, setCompanyOfferRate] = useState("");
  const [pickupCity, setPickupCity] = useState("");
  const [dropCity, setDropCity] = useState("");
  const [materialType, setMaterialType] = useState("");
  const [truckType, setTruckType] = useState("");
  const [loadWeight, setLoadWeight] = useState("");
  const [pickupDate, setPickupDate] = useState("");
  const [transporterProfile, setTransporterProfile] = useState<TransporterProfile | null>(null);
  const [fleetDrivers, setFleetDrivers] = useState<FleetDriver[]>([]);
  const [fleetVehicles, setFleetVehicles] = useState<FleetVehicle[]>([]);
  const [transporterLoads, setTransporterLoads] = useState<TransporterLoad[]>([]);
  const [transporterPayouts, setTransporterPayouts] = useState<TransporterPayout[]>([]);
  const [fleetLoading, setFleetLoading] = useState(false);
  const [selectedFleetDriver, setSelectedFleetDriver] = useState<string | null>(null);
  const [selectedFleetVehicle, setSelectedFleetVehicle] = useState<string | null>(null);
  const [fleetActionId, setFleetActionId] = useState<string | null>(null);
  const [transporterKycDocuments, setTransporterKycDocuments] = useState<TransporterKycDocument[]>([]);
  const [transporterKycExpiry, setTransporterKycExpiry] = useState("");
  const [vehicleTypeInput, setVehicleTypeInput] = useState("");
  const [vehicleRegistrationInput, setVehicleRegistrationInput] = useState("");
  const [vehicleCapacityInput, setVehicleCapacityInput] = useState("");
  const [vehicleRcFile, setVehicleRcFile] = useState<{ uri: string; name: string; mimeType: string | null; size?: number | null } | null>(null);
  const [vehiclePhotoFile, setVehiclePhotoFile] = useState<{ uri: string; name: string; mimeType: string | null; size?: number | null } | null>(null);
  const [vehicleSubmitting, setVehicleSubmitting] = useState(false);
  const [transporterKycUploading, setTransporterKycUploading] = useState<string | null>(null);
  const [transporterInvites, setTransporterInvites] = useState<TransporterDriverInvite[]>([]);
  const [inviteFullName, setInviteFullName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [invitePhone, setInvitePhone] = useState("");
  const [inviteLicence, setInviteLicence] = useState("");
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [newDriverInviteUrl, setNewDriverInviteUrl] = useState("");

  async function loadRole(userId: string) {
    const { data, error } = await supabase.from("profiles").select("role").eq("id", userId).single();
    if (error || !data?.role || !(data.role in roleCopy)) {
      const roleErrorCode = (error as unknown as { code?: string } | null)?.code;
      await supabase.auth.signOut();
      setSession(null);
      setRole(null);
      if (roleErrorCode === "PGRST116" || !data?.role) {
        setMessage("Your login is valid, but this account has no active HK LOADX role. Please contact Admin.");
      } else if (roleErrorCode === "42501" || roleErrorCode === "PGRST301") {
        setMessage("Your account signed in, but its role could not be accessed. Please contact HK LOADX Admin.");
      } else {
        setMessage("Your account signed in, but role verification failed. Check your internet connection and try again.");
      }
      return false;
    }
    setRole(data.role as Role);
    return true;
  }

  useEffect(() => {
    const timer = setTimeout(() => setSplashDone(true), 3200);
    return () => clearTimeout(timer);
  }, []);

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
    if (!isSupabaseConfigured) {
      setMessage("App preview is not connected to Supabase. Please install the configured HK LOADX build.");
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setMessage("Enter your registered email and password.");
      return;
    }
    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
      if (error || !data.user) {
        const authCode = (error as { code?: string } | null)?.code;
        if (authCode === "invalid_credentials" || error?.message?.toLowerCase().includes("invalid login credentials")) {
          setMessage("Email or password is incorrect. Check the Admin account credentials and try again.");
        } else if (authCode === "email_not_confirmed") {
          setMessage("This email is not confirmed yet. Please contact HK LOADX Admin.");
        } else if (authCode === "too_many_requests") {
          setMessage("Too many login attempts. Please wait a few minutes and try again.");
        } else {
          setMessage("Sign-in could not be completed. Check your internet connection and try again.");
        }
        return;
      }
      await loadRole(data.user.id);
    } catch {
      setMessage("A connection error interrupted sign-in. Please check your internet and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function openWebsiteRegistration(path: string) {
    try {
      await Linking.openURL("https://www.hkloadx.com" + path);
    } catch {
      setMessage("Unable to open the registration page. Visit hkloadx.com in your browser.");
    }
  }

  async function sendPasswordReset() {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setMessage("Enter your registered email address first.");
      return;
    }
    if (!isSupabaseConfigured) {
      setMessage("Password reset is unavailable in this preview configuration.");
      return;
    }
    setSubmitting(true);
    setMessage("");
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail);
    setMessage(error
      ? "Password reset could not be requested. Please try again or use the website."
      : "If an account exists for this email, password reset instructions have been sent.");
    setSubmitting(false);
  }

  async function signOut() {
    setSubmitting(true);
    await stopActiveTripTracking();
    await supabase.auth.signOut();
    setRole(null);
    setSession(null);
    setPassword("");
    setSubmitting(false);
  }

  async function loadAuthorizedLiveLocations(setter: (rows: LiveTripLocation[]) => void) {
    const { data, error } = await supabase.rpc("get_authorized_live_trip_locations");
    if (!error) setter((data ?? []) as LiveTripLocation[]);
  }

  function openTripMap(location: LiveTripLocation) {
    if (location.latitude === null || location.longitude === null) {
      setMessage("No GPS point is available for this trip yet.");
      return;
    }
    void Linking.openURL("https://www.google.com/maps?q=" + location.latitude + "," + location.longitude);
  }

  async function loadExecutiveWorkspace() {
    setExecutiveLoading(true);
    setMessage("");
    const permissionNames = ["manage_loads", "manage_drivers", "verify_drivers", "manage_routes", "manage_companies", "manage_rates", "manage_payments", "manage_invoices"];
    const [loadsResult, ...permissionResults] = await Promise.all([
      supabase.rpc("get_my_executive_loads"),
      ...permissionNames.map((permission) => supabase.rpc("has_executive_permission", { permission_name: permission })),
    ]);
    if (loadsResult.error) setMessage("Your assigned operations could not be loaded. Please refresh or contact Admin.");
    setExecutiveLoads((loadsResult.data ?? []) as ExecutiveLoad[]);
    const nextPermissions: Record<string, boolean> = {};
    permissionNames.forEach((permission, index) => {
      nextPermissions[permission] = permissionResults[index]?.data === true;
    });
    setExecutivePermissions(nextPermissions);
    setExecutiveLoading(false);
  }

  async function loadAdminWorkspace() {
    setAdminLoading(true);
    setMessage("");
    const [loadsResult, insuranceResult, proofResult, paymentResult, transporterKycResult, driverKycResult, insuranceStatusResult, transportersResult, payeesResult, payoutLoadsResult, outgoingPaymentsResult, incomingPaymentsResult, verifiedProofsResult, independentDriversResult, driverVehiclesResult, executivesResult, executivePermissionsResult, transporterKycAllResult, driverKycAllResult, pendingTransporterVehiclesResult, pendingDriverVehiclesResult, companyKycPendingResult, companyKycAllResult, transporterBusinessKycResult, driverPersonalKycResult, companiesResult, pendingTransportersResult, pendingDriversResult, auditLogsResult] = await Promise.all([
      supabase.from("loads")
        .select("id,company_id,shipper_name,shipper_contact_person,shipper_mobile,booking_reference,pickup_city,drop_city,material_type,truck_type,weight,pickup_date,status,company_rate,company_offer_rate,final_company_rate,rate_negotiation_status,negotiation_rounds")
        .eq("status", "pending")
        .is("assigned_transporter_id", null)
        .is("assigned_to", null)
        .order("created_at", { ascending: false }),
      supabase.from("load_insurance_documents")
        .select("load_id,insurer_name,policy_number,invoice_value,insured_value,policy_start_date,policy_expiry_date,theft_cover,policy_document_path,verification_status,admin_note")
        .eq("verification_status", "pending")
        .order("created_at", { ascending: false }),
      supabase.from("load_delivery_proofs")
        .select("load_id,delivery_photo_path,receipt_document_path,receiver_name,receiver_mobile,submitted_at,verification_status,admin_note")
        .eq("verification_status", "pending")
        .order("submitted_at", { ascending: false }),
      supabase.from("payments")
        .select("id,load_id,amount,payment_method,transaction_reference,receipt_document_path,payment_stage,created_at")
        .eq("payment_type", "company_payment")
        .eq("status", "pending")
        .order("created_at", { ascending: false }),
      supabase.from("transporter_kyc_documents")
        .select("id,transporter_id,vehicle_id,document_type,storage_path,expires_on,verification_status,rejection_reason,created_at")
        .eq("verification_status", "pending")
        .order("created_at", { ascending: false }),
      supabase.from("driver_kyc_documents")
        .select("id,driver_id,vehicle_id,document_type,storage_path,expires_on,verification_status,rejection_reason,created_at")
        .eq("verification_status", "pending")
        .order("created_at", { ascending: false }),
      supabase.from("load_insurance_documents").select("load_id,verification_status,invoice_value,insured_value,policy_start_date,policy_expiry_date").eq("verification_status", "verified"),
      supabase.from("transporters").select("id,business_name").eq("verification_status", "approved").eq("account_status", "active"),
      supabase.from("transporter_payees").select("transporter_id").eq("is_active", true),
      supabase.from("loads")
        .select("id,pickup_city,drop_city,status,final_company_rate,final_transporter_rate,company_advance_percent,payee_type,assigned_to,assigned_transporter_id,assigned_transporter_vehicle_id")
        .not("final_transporter_rate", "is", null)
        .in("status", ["assigned", "accepted", "in_transit", "delivered"])
        .order("created_at", { ascending: false }),
      supabase.from("payments")
        .select("id,load_id,amount,payment_direction,payment_type,status,payment_stage,payment_method,transaction_reference,created_at")
        .eq("payment_direction", "outgoing")
        .eq("status", "paid")
        .order("created_at", { ascending: false }),
      supabase.from("payments")
        .select("id,load_id,amount,payment_direction,payment_type,status,payment_stage,payment_method,transaction_reference,created_at")
        .eq("payment_direction", "incoming")
        .eq("payment_type", "company_payment")
        .eq("status", "paid")
        .order("created_at", { ascending: false }),
      supabase.from("load_delivery_proofs").select("load_id").eq("verification_status", "verified"),
      supabase.from("drivers").select("id,user_id,licence_number,verification_status,account_status,transporter_id")
        .is("transporter_id", null).eq("verification_status", "approved").eq("account_status", "active"),
      supabase.from("vehicles").select("id,driver_id,vehicle_type,registration_number,capacity_tonnes,verification_status")
        .eq("verification_status", "approved"),
      supabase.from("profiles").select("id,full_name").eq("role", "executive").order("created_at", { ascending: false }),
      supabase.from("executive_permissions").select("executive_id,can_manage_loads,can_manage_drivers,can_verify_drivers,can_manage_routes,can_manage_companies,can_manage_rates,can_manage_payments,can_manage_invoices"),
      supabase.from("transporter_kyc_documents").select("vehicle_id,document_type,storage_path,verification_status,expires_on,created_at").not("vehicle_id", "is", null).order("created_at", { ascending: false }),
      supabase.from("driver_kyc_documents").select("vehicle_id,document_type,storage_path,verification_status,expires_on,created_at").not("vehicle_id", "is", null).order("created_at", { ascending: false }),
      supabase.from("transporter_vehicles").select("id,transporter_id,vehicle_type,registration_number,capacity_tonnes,verification_status,rc_document_path,vehicle_photo_path,availability").eq("verification_status", "pending"),
      supabase.from("vehicles").select("id,driver_id,vehicle_type,registration_number,capacity_tonnes,verification_status,rc_document_path,vehicle_photo_path").eq("verification_status", "pending"),
      supabase.from("company_kyc_documents").select("id,company_id,document_type,storage_path,expires_on,verification_status,rejection_reason,created_at").eq("verification_status", "pending").order("created_at", { ascending: false }),
      supabase.from("company_kyc_documents").select("id,company_id,document_type,storage_path,expires_on,verification_status,rejection_reason,created_at").order("created_at", { ascending: false }),
      supabase.from("transporter_kyc_documents").select("id,transporter_id,vehicle_id,document_type,storage_path,expires_on,verification_status,rejection_reason,created_at").is("vehicle_id", null).order("created_at", { ascending: false }),
      supabase.from("driver_kyc_documents").select("id,driver_id,vehicle_id,document_type,storage_path,expires_on,verification_status,rejection_reason,created_at").is("vehicle_id", null).order("created_at", { ascending: false }),
      supabase.from("companies").select("id,company_name,gstin,verification_status,account_status").in("verification_status", ["pending", "rejected"]),
      supabase.from("transporters").select("id,business_name,gstin,verification_status,account_status").in("verification_status", ["pending", "rejected"]),
      supabase.from("drivers").select("id,user_id,licence_number,transporter_id,verification_status,account_status").in("verification_status", ["pending", "rejected"]),
      supabase.from("super_control_audit_logs").select("id,load_id,admin_user_id,action_key,reason,created_at").order("created_at", { ascending: false }).limit(50),
    ]);
    if (loadsResult.error || insuranceResult.error || proofResult.error || paymentResult.error) setMessage("Some Admin queues could not be loaded. Please refresh.");
    setAdminLoads((loadsResult.data ?? []) as AdminLoad[]);
    setAdminAuditLogs((auditLogsResult.data ?? []) as typeof adminAuditLogs);
    setAdminAuditError(auditLogsResult.error ? "Audit history is unavailable in this environment. Confirm the approved audit migration is installed; no audit records were changed." : "");
    setAdminInsurances((insuranceResult.data ?? []) as AdminInsurance[]);
    setAdminProofs((proofResult.data ?? []) as AdminProof[]);
    setAdminPayments((paymentResult.data ?? []) as AdminPayment[]);
    setAdminTransporterKycDocs((transporterKycResult.data ?? []) as AdminTransporterKycDocument[]);
    setAdminDriverKycDocs((driverKycResult.data ?? []) as AdminDriverKycDocument[]);
    setAdminInsuranceStatuses((insuranceStatusResult.data ?? []) as AdminInsuranceStatus[]);
    const activePayeeIds = new Set((payeesResult.data ?? []).map((item) => item.transporter_id));
    setAdminTransporters(((transportersResult.data ?? []) as AdminTransporter[]).filter((item) => activePayeeIds.has(item.id)));
    setAdminIndependentDrivers((independentDriversResult.data ?? []) as AdminIndependentDriver[]);
    setAdminDriverVehicles((driverVehiclesResult.data ?? []) as AdminDriverVehicle[]);
    setAdminExecutives((executivesResult.data ?? []) as AdminExecutive[]);
    setAdminExecutivePermissions((executivePermissionsResult.data ?? []) as ExecutivePermissionRow[]);
    setAdminTransporterKycAllDocs((transporterKycAllResult.data ?? []) as AdminVehicleKycDoc[]);
    setAdminDriverKycAllDocs((driverKycAllResult.data ?? []) as AdminVehicleKycDoc[]);
    setAdminPendingTransporterVehicles((pendingTransporterVehiclesResult.data ?? []) as AdminFleetVehicle[]);
    setAdminPendingDriverVehicles((pendingDriverVehiclesResult.data ?? []) as AdminFleetVehicle[]);
    setAdminCompanyKycDocs((companyKycPendingResult.data ?? []) as AdminCompanyKycDocument[]);
    setAdminCompanyKycAllDocs((companyKycAllResult.data ?? []) as AdminCompanyKycDocument[]);
    setAdminTransporterBusinessKycDocs((transporterBusinessKycResult.data ?? []) as AdminTransporterKycDocument[]);
    setAdminDriverPersonalKycDocs((driverPersonalKycResult.data ?? []) as AdminDriverKycDocument[]);
    setAdminPendingCompanies((companiesResult.data ?? []) as AdminCompanyAccount[]);
    setAdminPendingTransporters((pendingTransportersResult.data ?? []) as AdminTransporterAccount[]);
    setAdminPendingDrivers((pendingDriversResult.data ?? []) as AdminDriverAccount[]);
    if (companyKycPendingResult.error?.code === "42P01" || transporterKycResult.error?.code === "42P01" || driverKycResult.error?.code === "42P01") {
      setMessage("KYC document registers are not active in Live Supabase yet. Account approval remains blocked until the prepared migrations are applied.");
    }
    setAdminPayoutLoads((payoutLoadsResult.data ?? []) as AdminPayoutLoad[]);
    setAdminOutgoingPayments((outgoingPaymentsResult.data ?? []) as AdminMoneyMovement[]);
    setAdminIncomingPayments((incomingPaymentsResult.data ?? []) as AdminMoneyMovement[]);
    setAdminVerifiedProofs((verifiedProofsResult.data ?? []).map((item) => item.load_id));
    setAdminLoading(false);
  }

  async function toggleExecutivePermission(executiveId: string, permission: keyof Omit<ExecutivePermissionRow, "executive_id">, enabled: boolean) {
    setAdminActionId(executiveId);
    setMessage("");
    const current = adminExecutivePermissions.find((item) => item.executive_id === executiveId);
    const values = {
      executive_id: executiveId,
      can_manage_loads: current?.can_manage_loads ?? false,
      can_manage_drivers: current?.can_manage_drivers ?? false,
      can_verify_drivers: current?.can_verify_drivers ?? false,
      can_manage_routes: current?.can_manage_routes ?? false,
      can_manage_companies: current?.can_manage_companies ?? false,
      can_manage_rates: current?.can_manage_rates ?? false,
      can_manage_payments: current?.can_manage_payments ?? false,
      can_manage_invoices: current?.can_manage_invoices ?? false,
      assigned_by: session?.user.id,
      updated_at: new Date().toISOString(),
      [permission]: enabled,
    };
    const result = current
      ? await supabase.from("executive_permissions").update(values).eq("executive_id", executiveId)
      : await supabase.from("executive_permissions").insert(values);
    if (result.error) setMessage(result.error.message || "Executive permission could not be updated.");
    else {
      setMessage("Executive permission updated.");
      await loadAdminWorkspace();
    }
    setAdminActionId(null);
  }

  async function openPrivateDocument(path: string | null) {
    if (!path) { setMessage("Document is not available."); return; }
    const { data, error } = await supabase.storage.from("hkloadx-private-documents").createSignedUrl(path, 120);
    if (error || !data?.signedUrl) { setMessage("Private document could not be opened. Check Admin access."); return; }
    try { await Linking.openURL(data.signedUrl); }
    catch { setMessage("No compatible app is available to open this document."); }
  }

  async function approveAdminFleetVehicle(kind: "transporter" | "driver", vehicleId: string) {
    const documents = kind === "transporter" ? adminTransporterKycAllDocs : adminDriverKycAllDocs;
    const required = ["vehicle_rc", "vehicle_insurance", "vehicle_permit", "vehicle_fitness"];
    const vehicleDocs = documents.filter((doc) => doc.vehicle_id === vehicleId);
    const missing = required.filter((type) => {
      const latest = vehicleDocs.find((doc) => doc.document_type === type);
      return !latest || latest.verification_status !== "approved" ||
        (type !== "vehicle_rc" && !latest.expires_on) ||
        (!!latest.expires_on && isExpiryDatePast(latest.expires_on));
    });
    if (missing.length > 0) {
      setMessage("Vehicle cannot be approved yet. Required approved documents: " + missing.join(", ").replaceAll("_", " ") + ".");
      return;
    }
    setAdminActionId(vehicleId);
    const result = kind === "transporter"
      ? await supabase.from("transporter_vehicles").update({ verification_status: "approved", availability: true }).eq("id", vehicleId).eq("verification_status", "pending")
      : await supabase.from("vehicles").update({ verification_status: "approved" }).eq("id", vehicleId).eq("verification_status", "pending");
    if (result.error) setMessage(result.error.message || "Vehicle approval failed.");
    else {
      setMessage("Vehicle approved. It can now be selected for eligible loads.");
      await loadAdminWorkspace();
    }
    setAdminActionId(null);
  }

  async function reviewCompanyKycDocument(documentId: string, action: "approve" | "reject") {
    if (action === "reject" && adminReviewNote.trim().length < 2) {
      setMessage("Enter a rejection reason before rejecting a Shipper KYC document.");
      return;
    }
    const { error } = await supabase.from("company_kyc_documents").update({
      verification_status: action === "approve" ? "approved" : "rejected",
      rejection_reason: action === "reject" ? adminReviewNote.trim() : null,
      reviewed_by: session?.user.id,
      reviewed_at: new Date().toISOString(),
    }).eq("id", documentId).eq("verification_status", "pending");
    if (error) setMessage(error.message || "Shipper KYC review failed.");
    else {
      setAdminReviewNote("");
      setMessage("Shipper KYC document " + (action === "approve" ? "approved." : "rejected."));
      await loadAdminWorkspace();
    }
  }

  async function approvePendingAccount(kind: "company" | "transporter" | "driver", accountId: string) {
    let error: { message?: string } | null = null;
    if (kind === "company") {
      const company = adminPendingCompanies.find((item) => item.id === accountId);
      if (!company) return;
      const docs = adminCompanyKycAllDocs.filter((item) => item.company_id === accountId);
      const required = ["company_pan", "business_registration", "address_proof", "owner_identity", ...(company.gstin ? ["gst_certificate"] : [])];
      const missing = required.filter((type) => docs.find((doc) => doc.document_type === type)?.verification_status !== "approved");
      if (missing.length) { setMessage("Shipper approval blocked. Missing verified documents: " + missing.join(", ").replaceAll("_", " ")); return; }
      setAdminActionId(accountId);
      const result = await supabase.from("companies").update({ verification_status: "approved", account_status: "active" }).eq("id", accountId);
      error = result.error;
    } else if (kind === "transporter") {
      const transporter = adminPendingTransporters.find((item) => item.id === accountId);
      if (!transporter) return;
      const docs = adminTransporterBusinessKycDocs.filter((item) => item.transporter_id === accountId);
      const required = ["business_pan", "business_registration", "address_proof", "owner_identity", ...(transporter.gstin ? ["gst_certificate"] : [])];
      const missing = required.filter((type) => docs.find((doc) => doc.document_type === type)?.verification_status !== "approved");
      if (missing.length) { setMessage("Transporter approval blocked. Missing verified documents: " + missing.join(", ").replaceAll("_", " ")); return; }
      setAdminActionId(accountId);
      const result = await supabase.from("transporters").update({ verification_status: "approved", account_status: "active" }).eq("id", accountId);
      error = result.error;
    } else {
      const driver = adminPendingDrivers.find((item) => item.id === accountId);
      if (!driver) return;
      if (driver.transporter_id && adminPendingTransporters.some((item) => item.id === driver.transporter_id)) {
        setMessage("Approve the Driver's Transporter account first.");
        return;
      }
      const docs = adminDriverPersonalKycDocs.filter((item) => item.driver_id === accountId);
      const required = ["driver_license", "driver_identity", "driver_address"];
      const missing = required.filter((type) => {
        const latest = docs.find((doc) => doc.document_type === type);
        return !latest || latest.verification_status !== "approved" ||
          (type === "driver_license" && !latest.expires_on) ||
          (!!latest.expires_on && isExpiryDatePast(latest.expires_on));
      });
      if (missing.length) { setMessage("Driver approval blocked. Missing verified documents: " + missing.join(", ").replaceAll("_", " ")); return; }
      setAdminActionId(accountId);
      const result = await supabase.from("drivers").update({ verification_status: "approved", account_status: "active" }).eq("id", accountId);
      error = result.error;
    }
    if (error) setMessage(error.message || "Account approval failed.");
    else {
      setMessage(kind.toUpperCase() + " account approved and activated.");
      await loadAdminWorkspace();
    }
    setAdminActionId(null);
  }

  async function reviewDriverKycDocument(documentId: string, action: "approve" | "reject") {
    if (action === "reject" && adminReviewNote.trim().length < 2) {
      setMessage("Enter a rejection reason before rejecting a Driver KYC document.");
      return;
    }
    const document = adminDriverKycDocs.find((item) => item.id === documentId);
    if (!document) return;
    const expiryRequired = document.document_type === "driver_license" ||
      ["vehicle_insurance", "vehicle_permit", "vehicle_fitness"].includes(document.document_type);
    if (action === "approve" && expiryRequired && !document.expires_on) {
      setMessage("A valid expiry date is required for this document.");
      return;
    }
    if (action === "approve" && document.expires_on && isExpiryDatePast(document.expires_on)) {
      setMessage("This document is expired and cannot be approved.");
      return;
    }
    setAdminActionId(documentId);
    const { error } = await supabase.from("driver_kyc_documents")
      .update({
        verification_status: action === "approve" ? "approved" : "rejected",
        rejection_reason: action === "reject" ? adminReviewNote.trim() : null,
        reviewed_by: session?.user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", documentId)
      .eq("verification_status", "pending");
    if (error) setMessage(error.message || "Driver KYC review failed.");
    else {
      setAdminReviewNote("");
      setMessage("Driver KYC document " + (action === "approve" ? "approved." : "rejected."));
      await loadAdminWorkspace();
    }
    setAdminActionId(null);
  }

  async function reviewTransporterKycDocument(documentId: string, action: "approve" | "reject") {
    if (action === "reject" && adminReviewNote.trim().length < 2) {
      setMessage("Enter a rejection reason before rejecting a Transporter KYC document.");
      return;
    }
    const document = adminTransporterKycDocs.find((item) => item.id === documentId);
    if (!document) return;
    const expiryRequired = ["vehicle_insurance", "vehicle_permit", "vehicle_fitness"].includes(document.document_type);
    if (action === "approve" && expiryRequired && !document.expires_on) {
      setMessage("A valid expiry date is required for this document.");
      return;
    }
    if (action === "approve" && document.expires_on && isExpiryDatePast(document.expires_on)) {
      setMessage("This document is expired and cannot be approved.");
      return;
    }
    setAdminActionId(documentId);
    const { error } = await supabase.from("transporter_kyc_documents")
      .update({
        verification_status: action === "approve" ? "approved" : "rejected",
        rejection_reason: action === "reject" ? adminReviewNote.trim() : null,
        reviewed_by: session?.user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", documentId)
      .eq("verification_status", "pending");
    if (error) setMessage(error.message || "Transporter KYC review failed.");
    else {
      setAdminReviewNote("");
      setMessage("Transporter KYC document " + (action === "approve" ? "approved." : "rejected."));
      await loadAdminWorkspace();
    }
    setAdminActionId(null);
  }

  async function reviewAdminItem(kind: "insurance" | "proof" | "payment", id: string, action: "verify" | "reject") {
    if (action === "reject" && adminReviewNote.trim().length < 2) {
      setMessage("Enter a short rejection reason before rejecting a document or payment.");
      return;
    }
    setAdminActionId(id);
    setMessage("");
    const result = kind === "insurance"
      ? await supabase.rpc("admin_review_load_insurance", { p_load_id: id, p_action: action, p_admin_note: adminReviewNote.trim() || null })
      : kind === "proof"
        ? await supabase.rpc("admin_review_delivery_proof", { p_load_id: id, p_action: action, p_admin_note: adminReviewNote.trim() || null })
        : await supabase.rpc("admin_review_company_payment", { p_payment_id: id, p_action: action, p_admin_note: adminReviewNote.trim() || null });
    const payload = result.data as { success?: boolean; message?: string } | null;
    if (result.error || (payload && payload.success === false)) {
      setMessage(payload?.message || "Review action could not be completed.");
    } else {
      setAdminReviewNote("");
      setMessage(payload?.message || "Review completed.");
      await loadAdminWorkspace();
    }
    setAdminActionId(null);
  }

  function openAdminPayoutForm(load: AdminPayoutLoad) {
    const outgoing = adminOutgoingPayments.filter((payment) => payment.load_id === load.id)
      .reduce((sum, payment) => sum + Number(payment.amount), 0);
    const deliveredAndVerified = load.status === "delivered" && adminVerifiedProofs.includes(load.id);
    const stage: "advance" | "balance" | "full" = outgoing > 0 ? "balance" : deliveredAndVerified ? "full" : "advance";
    const amount = stage === "advance"
      ? Number(load.final_transporter_rate) * Number(load.company_advance_percent) / 100
      : stage === "balance" ? Number(load.final_transporter_rate) - outgoing : Number(load.final_transporter_rate);
    setSelectedAdminPayoutLoadId(load.id);
    setAdminPayoutStage(stage);
    setAdminPayoutAmount(amount.toFixed(2));
    setAdminPayoutReference("");
    setAdminPayoutNote("");
  }

  function chooseAdminPayoutStage(stage: "advance" | "balance" | "full") {
    const load = adminPayoutLoads.find((item) => item.id === selectedAdminPayoutLoadId);
    if (!load) return;
    const outgoing = adminOutgoingPayments.filter((payment) => payment.load_id === load.id)
      .reduce((sum, payment) => sum + Number(payment.amount), 0);
    const amount = stage === "advance"
      ? Number(load.final_transporter_rate) * Number(load.company_advance_percent) / 100
      : stage === "balance" ? Number(load.final_transporter_rate) - outgoing : Number(load.final_transporter_rate);
    setAdminPayoutStage(stage);
    setAdminPayoutAmount(amount.toFixed(2));
  }

  async function submitAdminPayout() {
    const load = adminPayoutLoads.find((item) => item.id === selectedAdminPayoutLoadId);
    const amount = Number(adminPayoutAmount.trim());
    if (!load || !Number.isFinite(amount) || amount <= 0 || adminPayoutReference.trim().length < 2) {
      setMessage("Enter a valid payout amount and bank / UPI transaction reference.");
      return;
    }
    setAdminActionId(load.id);
    setMessage("");
    const { data, error } = await supabase.rpc("admin_record_outgoing_payout", {
      p_load_id: load.id,
      p_amount: amount,
      p_payment_method: adminPayoutMethod,
      p_transaction_reference: adminPayoutReference.trim(),
      p_payment_stage: adminPayoutStage,
      p_admin_note: adminPayoutNote.trim() || null,
    });
    if (error || !data) {
      setMessage(error?.message || "Payout could not be recorded.");
    } else {
      setMessage("Outgoing payout recorded successfully.");
      setSelectedAdminPayoutLoadId(null);
      setAdminPayoutAmount("");
      setAdminPayoutReference("");
      setAdminPayoutNote("");
      await loadAdminWorkspace();
    }
    setAdminActionId(null);
  }

  async function assignAdminLoadToIndependentDriver(loadId: string) {
    const load = adminLoads.find((item) => item.id === loadId);
    const driverId = adminSelectedDrivers[loadId];
    const vehicleId = adminSelectedDriverVehicles[loadId];
    const rate = Number((adminDriverPayoutRates[loadId] || "").trim());
    const driver = adminIndependentDrivers.find((item) => item.id === driverId);
    const vehicle = adminDriverVehicles.find((item) => item.id === vehicleId && item.driver_id === driverId);
    if (!load || !driver || !vehicle || driver.transporter_id || driver.verification_status !== "approved" || driver.account_status !== "active" || vehicle.verification_status !== "approved") {
      setMessage("Choose an approved independent Driver and that Driver's approved vehicle.");
      return;
    }
    if (!Number.isFinite(rate) || rate <= 0 || rate >= Number(load.final_company_rate)) {
      setMessage("Driver payout rate must be positive and below the final Shipper rate.");
      return;
    }
    const insurance = adminInsuranceStatuses.find((item) => item.load_id === loadId);
    const pickupDate = load.pickup_date || new Date().toISOString().slice(0, 10);
    if (!insurance || Number(insurance.invoice_value) !== Number(insurance.insured_value) ||
        insurance.policy_start_date > pickupDate || insurance.policy_expiry_date < pickupDate) {
      setMessage("Admin-verified, value-matched insurance valid on pickup date is required before assignment.");
      return;
    }
    const weightMatch = (load.weight || "").trim().toLowerCase().match(/^(\d+(?:\.\d+)?)\s*(?:t|ton|tons|tonne|tonnes)?$/);
    const requiredWeight = weightMatch ? Number(weightMatch[1]) : NaN;
    if (!Number.isFinite(requiredWeight) || requiredWeight <= 0 || !load.truck_type?.trim() ||
        !vehicle.capacity_tonnes || vehicle.capacity_tonnes <= 0) {
      setMessage("Load weight, truck type or vehicle capacity needs Admin review.");
      return;
    }
    const manualOverride = adminManualOverrides[loadId] === true;
    if (!manualOverride && (vehicle.vehicle_type.trim().toLowerCase() !== load.truck_type.trim().toLowerCase() || vehicle.capacity_tonnes < requiredWeight)) {
      setMessage("Vehicle type or capacity does not match. Enable Manual Compatible only after confirming suitability.");
      return;
    }
    setAdminActionId(loadId);
    setMessage("");
    const { data, error } = await supabase.rpc("admin_assign_load_to_driver", {
      p_load_id: loadId,
      p_driver_id: driver.id,
      p_vehicle_id: vehicle.id,
      p_transporter_rate: rate,
      p_manual_compatible_override: manualOverride,
    });
    const payload = data as { success?: boolean; message?: string } | null;
    if (error || !payload?.success) {
      setMessage(payload?.message || error?.message || "Driver assignment was not saved. Refresh and try again.");
    } else {
      setAdminSelectedDrivers((current) => { const next = { ...current }; delete next[loadId]; return next; });
      setAdminSelectedDriverVehicles((current) => { const next = { ...current }; delete next[loadId]; return next; });
      setAdminDriverPayoutRates((current) => { const next = { ...current }; delete next[loadId]; return next; });
      setAdminManualOverrides((current) => { const next = { ...current }; delete next[loadId]; return next; });
      setMessage("Independent Driver assigned. The Driver can accept or reject the trip.");
      await loadAdminWorkspace();
    }
    setAdminActionId(null);
  }

  async function assignAdminLoadToTransporter(loadId: string) {
    const transporterId = adminSelectedTransporters[loadId];
    const transporterRate = Number((adminTransporterRates[loadId] || "").trim());
    if (!transporterId || !Number.isFinite(transporterRate) || transporterRate <= 0) {
      setMessage("Select an approved Transporter and enter its payout rate.");
      return;
    }
    setAdminActionId(loadId);
    setMessage("");
    const { data, error } = await supabase.rpc("admin_assign_load_to_transporter", {
      p_load_id: loadId,
      p_transporter_id: transporterId,
      p_transporter_rate: transporterRate,
    });
    const payload = data as { success?: boolean; message?: string } | null;
    if (error || !payload?.success) {
      setMessage(payload?.message || error?.message || "Transporter assignment could not be completed.");
    } else {
      setAdminSelectedTransporters((current) => { const next = { ...current }; delete next[loadId]; return next; });
      setAdminTransporterRates((current) => { const next = { ...current }; delete next[loadId]; return next; });
      setMessage("Order assigned to the selected Transporter. Its own fleet can now allocate a suitable Driver and Vehicle.");
      await loadAdminWorkspace();
    }
    setAdminActionId(null);
  }

  async function runAdminRateAction(loadId: string, action: "initial" | "accept" | "counter" | "reject") {
    const rate = Number(adminRateInput.trim());
    if ((action === "initial" || action === "counter") && (!Number.isFinite(rate) || rate <= 0)) {
      setMessage("Enter a valid rate in rupees.");
      return;
    }
    setAdminActionId(loadId);
    setMessage("");
    const result = action === "initial"
      ? await supabase.rpc("admin_set_initial_rate", { p_load_id: loadId, p_rate: rate, p_message: null })
      : await supabase.rpc("admin_respond_to_company_offer", {
          p_load_id: loadId,
          p_action: action,
          p_rate: action === "counter" ? rate : null,
          p_message: null,
        });
    const payload = result.data as { success?: boolean; message?: string } | null;
    if (result.error || !payload?.success) {
      setMessage(payload?.message || "Admin quote action could not be completed.");
    } else {
      setAdminRateInput("");
      setMessage(payload.message || "Quote action completed.");
      await loadAdminWorkspace();
    }
    setAdminActionId(null);
  }

  async function loadCompanyWorkspace() {
    setCompanyLoading(true);
    setMessage("");
    const { data: profile, error: profileError } = await supabase
      .from("companies")
      .select("id,company_name,gstin,verification_status,account_status")
      .eq("user_id", session?.user.id ?? "")
      .maybeSingle();
    if (profileError || !profile) {
      setCompanyProfile(null);
      setCompanyLoads([]);
      setCompanyInsuranceDocs([]);
      setCompanyKycDocs([]);
      setCompanyPayments([]);
      setCompanyDeliveryProofs([]);
      setCompanyInvoices([]);
      if (profileError) setMessage("Unable to load your Shipper account. Please refresh or contact Admin.");
      setCompanyLoading(false);
      return;
    }
    setCompanyProfile(profile as CompanyProfile);
    const [loadsResult, insuranceResult, kycResult, paymentsResult, proofsResult, invoicesResult] = await Promise.all([
      supabase.from("loads")
        .select("id,pickup_city,drop_city,material_type,truck_type,weight,pickup_date,status,company_rate,company_offer_rate,final_company_rate,company_advance_percent,rate_negotiation_status,negotiation_rounds,created_at")
        .eq("company_id", profile.id)
        .order("created_at", { ascending: false }),
      supabase.from("load_insurance_documents")
        .select("load_id,insurer_name,policy_number,invoice_value,insured_value,policy_start_date,policy_expiry_date,theft_cover,policy_document_path,verification_status,admin_note")
        .eq("company_id", profile.id)
        .order("created_at", { ascending: false }),
      supabase.from("company_kyc_documents")
        .select("id,document_type,storage_path,verification_status,rejection_reason,created_at")
        .eq("company_id", profile.id)
        .order("created_at", { ascending: false }),
      supabase.from("payments")
        .select("id,load_id,amount,payment_method,transaction_reference,status,payment_stage,admin_note,paid_at,created_at")
        .eq("company_id", profile.id)
        .eq("payment_type", "company_payment")
        .order("created_at", { ascending: false }),
      supabase.from("load_delivery_proofs")
        .select("load_id,verification_status")
        .eq("verification_status", "verified"),
      supabase.rpc("get_my_company_invoices"),
    ]);
    if (loadsResult.error) setMessage("Your transport requests could not be loaded. Please refresh.");
    if (kycResult.error?.code === "42P01") setMessage("Shipper KYC register is awaiting Admin database activation. Other Shipper features remain available.");
    else if (insuranceResult.error || kycResult.error || paymentsResult.error || proofsResult.error || invoicesResult.error) setMessage("Some KYC, insurance, payment or invoice records could not be loaded. Please refresh.");
    setCompanyLoads((loadsResult.data ?? []) as CompanyLoad[]);
    setCompanyInsuranceDocs((insuranceResult.data ?? []) as CompanyInsurance[]);
    setCompanyKycDocs((kycResult.data ?? []) as CompanyKycDocument[]);
    setCompanyPayments((paymentsResult.data ?? []) as CompanyPayment[]);
    setCompanyDeliveryProofs((proofsResult.data ?? []) as CompanyDeliveryProof[]);
    setCompanyInvoices((invoicesResult.data ?? []) as CompanyInvoice[]);
    setCompanyLoading(false);
  }

  async function uploadCompanyKycDocument(documentType: string) {
    if (!companyProfile || !session?.user.id) return;
    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "image/jpeg", "image/png"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    if (!asset.size || asset.size <= 0 || asset.size > 10 * 1024 * 1024 ||
        !["application/pdf", "image/jpeg", "image/png"].includes(asset.mimeType || "")) {
      setMessage("Choose a non-empty PDF, JPG or PNG KYC document up to 10 MB.");
      return;
    }
    setCompanyKycUploading(documentType);
    setMessage("");
    const safeName = asset.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
    const path = session.user.id + "/company-kyc/" + Date.now() + "-" + safeName;
    try {
      const blob = await (await fetch(asset.uri)).blob();
      const { error: uploadError } = await supabase.storage.from("hkloadx-private-documents")
        .upload(path, blob, { contentType: asset.mimeType || "application/pdf", upsert: false });
      if (uploadError) { setMessage("Shipper KYC document upload failed."); return; }
      const { error } = await supabase.from("company_kyc_documents").insert({
        company_id: companyProfile.id,
        document_type: documentType,
        storage_path: path,
        document_number: null,
        expires_on: null,
        verification_status: "pending",
        rejection_reason: null,
        reviewed_by: null,
        reviewed_at: null,
      });
      if (error) {
        await supabase.storage.from("hkloadx-private-documents").remove([path]);
        setMessage(error.message || "Shipper KYC register is not ready. Contact Admin if this continues.");
      } else {
        setMessage("Shipper KYC document submitted for Admin verification.");
        await loadCompanyWorkspace();
      }
    } catch {
      await supabase.storage.from("hkloadx-private-documents").remove([path]);
      setMessage("Shipper KYC upload failed. Check your connection and try again.");
    } finally {
      setCompanyKycUploading(null);
    }
  }

  function openCompanyPaymentForm(load: CompanyLoad) {
    const paid = companyPayments.filter((payment) => payment.load_id === load.id && payment.status === "paid")
      .reduce((total, payment) => total + Number(payment.amount), 0);
    const advanceRemaining = Math.max(0, Number(load.final_company_rate || 0) * Number(load.company_advance_percent || 30) / 100 - paid);
    const remaining = Math.max(0, Number(load.final_company_rate || 0) - paid);
    setSelectedPaymentLoadId(load.id);
    setCompanyPaymentStage(paid > 0 ? "balance" : "advance");
    setCompanyPaymentAmount((paid > 0 ? remaining : advanceRemaining).toFixed(2));
    setCompanyPaymentReference("");
    setCompanyPaymentReceipt(null);
    setMessage("");
  }

  function chooseCompanyPaymentStage(stage: "advance" | "balance" | "full") {
    const load = companyLoads.find((item) => item.id === selectedPaymentLoadId);
    if (!load) return;
    const paid = companyPayments.filter((payment) => payment.load_id === load.id && payment.status === "paid")
      .reduce((total, payment) => total + Number(payment.amount), 0);
    const rate = Number(load.final_company_rate || 0);
    const amount = stage === "advance"
      ? Math.max(0, rate * Number(load.company_advance_percent || 30) / 100 - paid)
      : stage === "balance" ? Math.max(0, rate - paid) : rate;
    setCompanyPaymentStage(stage);
    setCompanyPaymentAmount(amount.toFixed(2));
  }

  async function pickCompanyPaymentReceipt() {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "image/jpeg", "image/png"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    if (!asset.size || asset.size <= 0 || asset.size > 10 * 1024 * 1024 ||
        !["application/pdf", "image/jpeg", "image/png"].includes(asset.mimeType || "")) {
      setMessage("Choose a non-empty PDF, JPG or PNG receipt up to 10 MB.");
      return;
    }
    setCompanyPaymentReceipt({ uri: asset.uri, name: asset.name, mimeType: asset.mimeType ?? null, size: asset.size });
    setMessage("");
  }

  async function submitCompanyPayment() {
    if (!session?.user.id || !selectedPaymentLoadId || !companyPaymentReceipt) {
      setMessage("Select a load, enter payment details and attach the receipt.");
      return;
    }
    const amount = Number(companyPaymentAmount.trim());
    if (!Number.isFinite(amount) || amount <= 0 || companyPaymentReference.trim().length < 2) {
      setMessage("Enter a valid amount and transaction reference.");
      return;
    }
    setCompanyPaymentSubmitting(true);
    setMessage("");
    const safeName = companyPaymentReceipt.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
    const path = session.user.id + "/payments/" + Date.now() + "-" + safeName;
    try {
      const response = await fetch(companyPaymentReceipt.uri);
      const blob = await response.blob();
      const { error: uploadError } = await supabase.storage
        .from("hkloadx-private-documents")
        .upload(path, blob, { contentType: companyPaymentReceipt.mimeType || "application/pdf", upsert: false });
      if (uploadError) {
        setMessage("Payment receipt upload failed. Please try again.");
        setCompanyPaymentSubmitting(false);
        return;
      }
      const { data, error } = await supabase.rpc("company_submit_payment", {
        p_load_id: selectedPaymentLoadId,
        p_amount: amount,
        p_payment_method: companyPaymentMethod,
        p_transaction_reference: companyPaymentReference.trim(),
        p_receipt_document_path: path,
        p_payment_stage: companyPaymentStage,
      });
      const payload = data as { success?: boolean; message?: string } | null;
      if (error || !payload?.success) {
        await supabase.storage.from("hkloadx-private-documents").remove([path]);
        setMessage(payload?.message || error?.message || "Payment could not be submitted.");
      } else {
        setMessage(payload.message || "Payment submitted for Admin verification.");
        setSelectedPaymentLoadId(null);
        setCompanyPaymentAmount("");
        setCompanyPaymentReference("");
        setCompanyPaymentReceipt(null);
        await loadCompanyWorkspace();
      }
    } catch {
      await supabase.storage.from("hkloadx-private-documents").remove([path]);
      setMessage("Payment submission failed. Check your connection and try again.");
    } finally {
      setCompanyPaymentSubmitting(false);
    }
  }

  async function pickCompanyInsuranceFile() {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "image/jpeg", "image/png"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    if (!asset.size || asset.size <= 0 || asset.size > 10 * 1024 * 1024) {
      setMessage("Choose a non-empty PDF or JPG/PNG file up to 10 MB.");
      return;
    }
    if (!["application/pdf", "image/jpeg", "image/png"].includes(asset.mimeType || "")) {
      setMessage("Only PDF, JPG or PNG insurance documents are accepted.");
      return;
    }
    setInsuranceFile({ uri: asset.uri, name: asset.name, mimeType: asset.mimeType ?? null, size: asset.size });
    setMessage("");
  }

  async function submitCompanyInsurance() {
    if (!companyProfile || !session?.user.id || !selectedInsuranceLoadId) return;
    const invoiceValue = Number(insuranceInvoiceValue.trim());
    const insuredValue = Number(insuranceInsuredValue.trim());
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    if (insuranceInsurer.trim().length < 2 || insurancePolicyNumber.trim().length < 2) {
      setMessage("Enter the insurer name and policy number.");
      return;
    }
    if (!Number.isFinite(invoiceValue) || invoiceValue <= 0 || !Number.isFinite(insuredValue) || insuredValue <= 0 || invoiceValue !== insuredValue) {
      setMessage("Invoice value and insured value must be equal and greater than zero.");
      return;
    }
    if (!datePattern.test(insuranceStartDate) || !datePattern.test(insuranceExpiryDate) || insuranceExpiryDate < insuranceStartDate) {
      setMessage("Enter valid policy dates in YYYY-MM-DD format.");
      return;
    }
    if (!insuranceFile) {
      setMessage("Select the Goods-in-Transit / Marine Cargo policy document first.");
      return;
    }
    setInsuranceSubmitting(true);
    setMessage("");
    const safeName = insuranceFile.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
    const path = session.user.id + "/insurance/" + Date.now() + "-" + safeName;
    try {
      const response = await fetch(insuranceFile.uri);
      const blob = await response.blob();
      const { error: uploadError } = await supabase.storage
        .from("hkloadx-private-documents")
        .upload(path, blob, { contentType: insuranceFile.mimeType || "application/pdf", upsert: false });
      if (uploadError) {
        setMessage("Insurance document upload failed. Please try again.");
        setInsuranceSubmitting(false);
        return;
      }
      const existing = companyInsuranceDocs.find((doc) => doc.load_id === selectedInsuranceLoadId);
      const result = existing?.verification_status === "rejected"
        ? await supabase.rpc("company_resubmit_load_insurance", {
            p_load_id: selectedInsuranceLoadId,
            p_insurer_name: insuranceInsurer.trim(),
            p_policy_number: insurancePolicyNumber.trim(),
            p_invoice_value: invoiceValue,
            p_insured_value: insuredValue,
            p_policy_start_date: insuranceStartDate,
            p_policy_expiry_date: insuranceExpiryDate,
            p_theft_cover: insuranceTheftCover,
            p_policy_document_path: path,
          })
        : existing
          ? { error: { message: "An insurance record is already awaiting review or has been verified." } }
          : await supabase.from("load_insurance_documents").insert({
              load_id: selectedInsuranceLoadId,
              company_id: companyProfile.id,
              insurer_name: insuranceInsurer.trim(),
              policy_number: insurancePolicyNumber.trim(),
              invoice_value: invoiceValue,
              insured_value: insuredValue,
              policy_start_date: insuranceStartDate,
              policy_expiry_date: insuranceExpiryDate,
              theft_cover: insuranceTheftCover,
              policy_document_path: path,
              verification_status: "pending",
              admin_note: null,
              verified_by: null,
              verified_at: null,
            });
      if (result.error) {
        await supabase.storage.from("hkloadx-private-documents").remove([path]);
        setMessage(result.error.message || "Insurance details could not be submitted.");
      } else {
        setMessage("Insurance policy submitted for Admin verification.");
        setSelectedInsuranceLoadId(null);
        setInsuranceInsurer("");
        setInsurancePolicyNumber("");
        setInsuranceInvoiceValue("");
        setInsuranceInsuredValue("");
        setInsuranceStartDate("");
        setInsuranceExpiryDate("");
        setInsuranceTheftCover(false);
        setInsuranceFile(null);
        await loadCompanyWorkspace();
      }
    } catch {
      await supabase.storage.from("hkloadx-private-documents").remove([path]);
      setMessage("Insurance upload could not be completed. Check your connection and try again.");
    } finally {
      setInsuranceSubmitting(false);
    }
  }

  async function respondToCompanyQuote(loadId: string, action: "accept" | "offer" | "reject") {
    const offerRate = Number(companyOfferRate.trim());
    if (action === "offer" && (!Number.isFinite(offerRate) || offerRate <= 0)) {
      setMessage("Enter a valid counter-offer amount.");
      return;
    }
    setCompanyRateActionId(loadId);
    setMessage("");
    const { data, error } = await supabase.rpc("company_respond_to_rate", {
      p_load_id: loadId,
      p_action: action,
      p_offer_rate: action === "offer" ? offerRate : null,
      p_message: null,
    });
    const result = data as { success?: boolean; message?: string } | null;
    if (error || !result?.success) {
      setMessage(result?.message || "Your quote response could not be submitted. Please refresh and try again.");
    } else {
      setCompanyOfferRate("");
      setMessage(result.message || "Your quote response has been submitted.");
      await loadCompanyWorkspace();
    }
    setCompanyRateActionId(null);
  }

  async function submitCompanyLoad() {
    if (!companyProfile || companyProfile.verification_status !== "approved" || companyProfile.account_status !== "active") {
      setMessage("Your Shipper account must be approved and active before submitting a load.");
      return;
    }
    if (!pickupCity.trim() || !dropCity.trim()) {
      setMessage("Enter both pickup and delivery cities.");
      return;
    }
    if (pickupDate.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(pickupDate.trim())) {
      setMessage("Enter pickup date in YYYY-MM-DD format.");
      return;
    }
    setCompanySubmitting(true);
    setMessage("");
    const loadDetails = { pickup: pickupCity.trim(), drop: dropCity.trim(), goods: materialType.trim() || "Not specified" };
    const { data: createdLoad, error } = await supabase.from("loads").insert({
      company_id: companyProfile.id,
      created_by: session?.user.id,
      pickup_city: pickupCity.trim(),
      drop_city: dropCity.trim(),
      material_type: materialType.trim() || null,
      truck_type: truckType.trim() || null,
      weight: loadWeight.trim() || null,
      pickup_date: pickupDate.trim() || null,
      status: "pending",
    }).select("id").single();
    if (error) {
      setMessage("Load request could not be submitted. Check your account approval and try again.");
    } else {
      setPickupCity("");
      setDropCity("");
      setMaterialType("");
      setTruckType("");
      setLoadWeight("");
      setPickupDate("");
      setMessage("Load request submitted. HK LOADX Admin will review it and share a quote.");
      setCompanyWhatsappMessage(`Hello HK LOADX, I have posted a new load. Load ID: ${createdLoad?.id || "Pending"}. Pickup: ${loadDetails.pickup}. Delivery: ${loadDetails.drop}. Goods: ${loadDetails.goods}. Please assist.`);
      await loadCompanyWorkspace();
    }
    setCompanySubmitting(false);
  }

  async function uploadTransporterKycDocument(documentType: string, vehicleId: string | null = null) {
    if (!transporterProfile || !session?.user.id) return;
    const vehicleDocument = documentType.startsWith("vehicle_");
    if (vehicleDocument && documentType !== "vehicle_rc" &&
        !/^\d{4}-\d{2}-\d{2}$/.test(transporterKycExpiry)) {
      setMessage("Enter the document expiry date in YYYY-MM-DD format first.");
      return;
    }
    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "image/jpeg", "image/png"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    if (!asset.size || asset.size <= 0 || asset.size > 10 * 1024 * 1024 ||
        !["application/pdf", "image/jpeg", "image/png"].includes(asset.mimeType || "")) {
      setMessage("Choose a non-empty PDF, JPG or PNG document up to 10 MB.");
      return;
    }
    const key = documentType + ":" + (vehicleId || "business");
    setTransporterKycUploading(key);
    setMessage("");
    const safeName = asset.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
    const path = session.user.id + "/transporter-kyc/" + Date.now() + "-" + safeName;
    try {
      const response = await fetch(asset.uri);
      const blob = await response.blob();
      const { error: uploadError } = await supabase.storage.from("hkloadx-private-documents")
        .upload(path, blob, { contentType: asset.mimeType || "application/pdf", upsert: false });
      if (uploadError) {
        setMessage("KYC document upload failed. Please try again.");
        return;
      }
      const { error } = await supabase.from("transporter_kyc_documents").insert({
        transporter_id: transporterProfile.id,
        vehicle_id: vehicleId,
        document_type: documentType,
        storage_path: path,
        document_number: null,
        issued_on: null,
        expires_on: vehicleDocument && documentType !== "vehicle_rc" ? transporterKycExpiry : null,
        verification_status: "pending",
        rejection_reason: null,
        reviewed_by: null,
        reviewed_at: null,
      });
      if (error) {
        await supabase.storage.from("hkloadx-private-documents").remove([path]);
        setMessage(error.message || "KYC register is not ready. Please contact Admin if this continues.");
      } else {
        setMessage("Document uploaded and submitted for Admin verification.");
        setTransporterKycExpiry("");
        await loadTransporterWorkspace();
      }
    } catch {
      await supabase.storage.from("hkloadx-private-documents").remove([path]);
      setMessage("KYC upload failed. Check your connection and try again.");
    } finally {
      setTransporterKycUploading(null);
    }
  }

  async function pickVehicleFile(kind: "rc" | "photo") {
    const result = await DocumentPicker.getDocumentAsync({
      type: kind === "rc" ? ["application/pdf", "image/jpeg", "image/png"] : ["image/jpeg", "image/png", "image/webp"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const maxSize = kind === "photo" ? 5 * 1024 * 1024 : 10 * 1024 * 1024;
    const allowed = kind === "photo" ? ["image/jpeg", "image/png", "image/webp"] : ["application/pdf", "image/jpeg", "image/png"];
    if (!asset.size || asset.size <= 0 || asset.size > maxSize || !allowed.includes(asset.mimeType || "")) {
      setMessage(kind === "photo" ? "Vehicle photo must be JPG, PNG or WEBP up to 5 MB." : "RC document must be PDF, JPG or PNG up to 10 MB.");
      return;
    }
    const file = { uri: asset.uri, name: asset.name, mimeType: asset.mimeType ?? null, size: asset.size };
    if (kind === "rc") setVehicleRcFile(file);
    else setVehiclePhotoFile(file);
    setMessage("");
  }

  async function submitTransporterVehicle() {
    if (!transporterProfile || !session?.user.id ||
        vehicleTypeInput.trim().length < 2 || vehicleRegistrationInput.trim().length < 4 ||
        !vehicleRcFile || !vehiclePhotoFile) {
      setMessage("Enter vehicle type and registration number, then attach RC and vehicle photo.");
      return;
    }
    const capacity = vehicleCapacityInput.trim() ? Number(vehicleCapacityInput.trim()) : null;
    if (capacity !== null && (!Number.isFinite(capacity) || capacity <= 0)) {
      setMessage("Enter a valid vehicle capacity in tonnes.");
      return;
    }
    setVehicleSubmitting(true);
    setMessage("");
    const prefix = session.user.id + "/vehicles/" + Date.now();
    const rcPath = prefix + "-rc-" + vehicleRcFile.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-70);
    const photoPath = prefix + "-photo-" + vehiclePhotoFile.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-70);
    try {
      const rcBlob = await (await fetch(vehicleRcFile.uri)).blob();
      const photoBlob = await (await fetch(vehiclePhotoFile.uri)).blob();
      const { error: rcError } = await supabase.storage.from("hkloadx-private-documents")
        .upload(rcPath, rcBlob, { contentType: vehicleRcFile.mimeType || "application/pdf", upsert: false });
      if (rcError) { setMessage("Vehicle RC upload failed."); return; }
      const { error: photoError } = await supabase.storage.from("hkloadx-private-documents")
        .upload(photoPath, photoBlob, { contentType: vehiclePhotoFile.mimeType || "image/jpeg", upsert: false });
      if (photoError) {
        await supabase.storage.from("hkloadx-private-documents").remove([rcPath]);
        setMessage("Vehicle photo upload failed.");
        return;
      }
      const { data: vehicle, error } = await supabase.from("transporter_vehicles").insert({
        transporter_id: transporterProfile.id,
        vehicle_type: vehicleTypeInput.trim(),
        registration_number: vehicleRegistrationInput.trim().toUpperCase(),
        capacity_tonnes: capacity,
        rc_document_path: rcPath,
        vehicle_photo_path: photoPath,
        verification_status: "pending",
        availability: true,
      }).select("id").single();
      if (error || !vehicle) {
        await supabase.storage.from("hkloadx-private-documents").remove([rcPath, photoPath]);
        setMessage(error?.message || "Vehicle registration could not be submitted.");
      } else {
        const { error: kycError } = await supabase.from("transporter_kyc_documents").insert({
          transporter_id: transporterProfile.id,
          vehicle_id: vehicle.id,
          document_type: "vehicle_rc",
          storage_path: rcPath,
          verification_status: "pending",
          rejection_reason: null,
          reviewed_by: null,
          reviewed_at: null,
        });
        setMessage(kycError
          ? "Vehicle registered for Admin verification. The vehicle KYC register still needs its approved database migration."
          : "Vehicle and RC submitted for Admin verification. Add Insurance, Permit and Fitness documents from the checklist.");
        setVehicleTypeInput("");
        setVehicleRegistrationInput("");
        setVehicleCapacityInput("");
        setVehicleRcFile(null);
        setVehiclePhotoFile(null);
        await loadTransporterWorkspace();
      }
    } catch {
      await supabase.storage.from("hkloadx-private-documents").remove([rcPath, photoPath]);
      setMessage("Vehicle registration failed. Check your connection and try again.");
    } finally {
      setVehicleSubmitting(false);
    }
  }

  async function loadTransporterWorkspace() {
    setFleetLoading(true);
    setMessage("");
    const { data: profile, error: profileError } = await supabase
      .from("transporters")
      .select("id,business_name,gstin,verification_status,account_status")
      .eq("user_id", session?.user.id ?? "")
      .maybeSingle();
    if (profileError || !profile) {
      setTransporterProfile(null);
      setFleetDrivers([]);
      setFleetVehicles([]);
      setTransporterLoads([]);
      setTransporterPayouts([]);
      setTransporterKycDocuments([]);
      setTransporterInvites([]);
      if (profileError) setMessage("Unable to load Transporter account. Please refresh or contact Admin.");
      setFleetLoading(false);
      return;
    }
    setTransporterProfile(profile as TransporterProfile);
    const { data: kycData, error: kycError } = await supabase
      .from("transporter_kyc_documents")
      .select("id,vehicle_id,document_type,document_number,expires_on,verification_status,rejection_reason,created_at")
      .eq("transporter_id", profile.id)
      .order("created_at", { ascending: false });
    if (kycError?.code === "42P01") setMessage("Transporter KYC register is awaiting Admin database activation. Document upload will work after the approved migration.");
    else if (kycError) setMessage("KYC documents could not be loaded. Please refresh or contact Admin.");
    setTransporterKycDocuments((kycData ?? []) as TransporterKycDocument[]);
    if (profile.verification_status !== "approved" || profile.account_status !== "active") {
      setFleetDrivers([]);
      setFleetVehicles([]);
      setTransporterLoads([]);
      setFleetLoading(false);
      return;
    }
    const [driversResult, vehiclesResult, loadsResult, invitesResult, payoutsResult] = await Promise.all([
      supabase.from("drivers").select("id,user_id,licence_number,availability,verification_status,account_status").eq("transporter_id", profile.id),
      supabase.from("transporter_vehicles").select("id,vehicle_type,registration_number,capacity_tonnes,assigned_driver_id,verification_status,availability").eq("transporter_id", profile.id),
      supabase.from("loads").select("id,pickup_city,drop_city,truck_type,weight,pickup_date,status,final_transporter_rate,rate_negotiation_status").eq("assigned_transporter_id", profile.id).order("created_at", { ascending: false }),
      supabase.from("transporter_driver_invites").select("id,full_name,email,phone,licence_number,invite_status,invite_token,expires_at,created_at").eq("transporter_id", profile.id).order("created_at", { ascending: false }),
      supabase.rpc("get_my_transporter_payout_history"),
    ]);
    if (driversResult.error || vehiclesResult.error || loadsResult.error) {
      setMessage("Some fleet details could not be loaded. Check your account access and refresh.");
    }
    setFleetDrivers((driversResult.data ?? []) as FleetDriver[]);
    setFleetVehicles((vehiclesResult.data ?? []) as FleetVehicle[]);
    setTransporterLoads((loadsResult.data ?? []) as TransporterLoad[]);
    setTransporterInvites((invitesResult.data ?? []) as TransporterDriverInvite[]);
    setTransporterPayouts((payoutsResult.data ?? []) as TransporterPayout[]);
    setFleetLoading(false);
  }

  async function createTransporterDriverInvite() {
    if (!transporterProfile || transporterProfile.verification_status !== "approved" || transporterProfile.account_status !== "active") {
      setMessage("An approved and active Transporter account is required.");
      return;
    }
    const email = inviteEmail.trim().toLowerCase();
    const phone = invitePhone.replace(/\D/g, "");
    const licence = inviteLicence.trim().toUpperCase();
    if (inviteFullName.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !/^[0-9]{10}$/.test(phone) || !licence || licence.length > 40) {
      setMessage("Enter the Driver's name, valid email, 10-digit mobile and Driving Licence number.");
      return;
    }
    setInviteSubmitting(true);
    setMessage("");
    const { data, error } = await supabase.from("transporter_driver_invites").insert({
      transporter_id: transporterProfile.id,
      full_name: inviteFullName.trim(),
      email,
      phone,
      licence_number: licence,
    }).select("id,invite_token,expires_at").single();
    if (error || !data) {
      setMessage(error?.code === "23505"
        ? "A pending invitation already exists for this email. Use it or wait until it expires."
        : error?.message || "Unable to create Driver invitation.");
    } else {
      const url = "https://www.hkloadx.com/register/transporter-driver?token=" + encodeURIComponent(data.invite_token);
      setNewDriverInviteUrl(url);
      setInviteFullName("");
      setInviteEmail("");
      setInvitePhone("");
      setInviteLicence("");
      setMessage("Secure invitation created. Share this link with the Driver; it expires in 7 days and can be used once.");
      await loadTransporterWorkspace();
    }
    setInviteSubmitting(false);
  }

  async function shareTransporterDriverInvite() {
    if (!newDriverInviteUrl) return;
    try {
      await Share.share({ message: "You are invited to join this HK LOADX Transporter fleet as a Driver. Complete registration using the same invited email address:\n" + newDriverInviteUrl });
    } catch {
      setMessage("Sharing is unavailable. Long-press the invitation link to copy it.");
    }
  }

  async function assignFleetToLoad(loadId: string) {
    if (!selectedFleetDriver || !selectedFleetVehicle) {
      setMessage("Select one of your approved Drivers and available Vehicles first.");
      return;
    }
    setFleetActionId(loadId);
    setMessage("");
    const { error } = await supabase.rpc("transporter_assign_load_to_driver", {
      p_load_id: loadId,
      p_transporter_vehicle_id: selectedFleetVehicle,
      p_driver_id: selectedFleetDriver,
    });
    if (error) setMessage(error.message || "Fleet assignment could not be completed.");
    else {
      setMessage("Driver and vehicle assigned successfully. The Driver must accept the trip.");
      await loadTransporterWorkspace();
    }
    setFleetActionId(null);
  }

  async function loadDriverLoads() {
    setLoadsLoading(true);
    const { data: profile, error: profileError } = await supabase.from("drivers")
      .select("id,licence_number,verification_status,account_status,transporter_id")
      .eq("user_id", session?.user.id ?? "")
      .maybeSingle();
    if (profileError || !profile) {
      setDriverProfile(null);
      setDriverVehicles([]);
      setDriverKycDocs([]);
      if (profileError) setMessage("Driver profile could not be loaded. Please contact Admin.");
    } else {
      setDriverProfile(profile as DriverProfile);
    }
    const [loadsResult, proofResult, vehiclesResult, kycResult, tripSessionResult] = await Promise.all([
      supabase.rpc("driver_get_assigned_loads"),
      supabase.from("load_delivery_proofs")
        .select("load_id,verification_status,admin_note,submitted_at")
        .eq("driver_user_id", session?.user.id ?? ""),
      profile ? supabase.from("vehicles")
        .select("id,vehicle_type,registration_number,capacity_tonnes,verification_status,rc_document_path,vehicle_photo_path")
        .eq("driver_id", profile.id) : Promise.resolve({ data: [], error: null }),
      profile ? supabase.from("driver_kyc_documents")
        .select("id,vehicle_id,document_type,storage_path,expires_on,verification_status,rejection_reason")
        .eq("driver_id", profile.id)
        .order("created_at", { ascending: false }) : Promise.resolve({ data: [], error: null }),
      profile ? supabase.rpc("get_my_active_trip_session") : Promise.resolve({ data: [], error: null }),
    ]);
    if (loadsResult.error) setMessage("Unable to load assigned trips. Pull to refresh or try again.");
    else setDriverLoads((loadsResult.data ?? []) as DriverLoad[]);
    if (proofResult.error) setMessage("Delivery proof status could not be loaded. Please refresh.");
    setDriverProofs((proofResult.data ?? []) as DriverProof[]);
    setDriverVehicles((vehiclesResult.data ?? []) as DriverVehicle[]);
    setDriverKycDocs((kycResult.data ?? []) as DriverKycDocument[]);
    if (kycResult.error?.code === "42P01") setMessage("Driver KYC register is awaiting Admin database activation. Document upload will work after the approved migration.");
    if (tripSessionResult.error) {
      setMessage("Active trip session could not be checked. GPS sharing will remain unchanged until refreshed.");
    } else {
      const activeTrip = (tripSessionResult.data ?? [])[0] as DriverTripSession | undefined;
      setDriverTripSession((current) => current?.id === activeTrip?.id ? current : (activeTrip ?? null));
      setDriverTripSessionChecked(true);
    }
    setLoadsLoading(false);
  }

  async function updateDriverLoad(loadId: string, action: "accept" | "reject") {
    setLoadActionId(loadId);
    setMessage("");
    try {
      const { error } = await supabase.rpc("driver_update_load_status", {
        p_load_id: loadId,
        p_action: action,
      });
      if (error) setMessage(error.message || "Unable to update this trip.");
      else {
        setMessage(action === "accept" ? "Trip accepted successfully. Start the trip when you are ready." : "Trip rejected and returned to Admin.");
        await loadDriverLoads();
      }
    } catch {
      setMessage("Unable to update this trip. Please try again.");
    } finally {
      setLoadActionId(null);
    }
  }

  async function uploadDriverKycDocument(documentType: string, vehicleId: string | null = null) {
    if (!driverProfile || !session?.user.id) return;
    const vehicleDocument = documentType.startsWith("vehicle_");
    if (((vehicleDocument && documentType !== "vehicle_rc") || documentType === "driver_license") &&
        !/^\d{4}-\d{2}-\d{2}$/.test(driverKycExpiry)) {
      setMessage("Enter the document expiry date in YYYY-MM-DD format first.");
      return;
    }
    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "image/jpeg", "image/png"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    if (!asset.size || asset.size <= 0 || asset.size > 10 * 1024 * 1024 ||
        !["application/pdf", "image/jpeg", "image/png"].includes(asset.mimeType || "")) {
      setMessage("Choose a non-empty PDF, JPG or PNG document up to 10 MB.");
      return;
    }
    const key = documentType + ":" + (vehicleId || "driver");
    setDriverKycUploading(key);
    setMessage("");
    const safeName = asset.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
    const path = session.user.id + "/driver-kyc/" + Date.now() + "-" + safeName;
    try {
      const response = await fetch(asset.uri);
      const blob = await response.blob();
      const { error: uploadError } = await supabase.storage.from("hkloadx-private-documents")
        .upload(path, blob, { contentType: asset.mimeType || "application/pdf", upsert: false });
      if (uploadError) { setMessage("Driver KYC document upload failed."); return; }
      const { error } = await supabase.from("driver_kyc_documents").insert({
        driver_id: driverProfile.id,
        vehicle_id: vehicleId,
        document_type: documentType,
        storage_path: path,
        document_number: null,
        issued_on: null,
        expires_on: ((vehicleDocument && documentType !== "vehicle_rc") || documentType === "driver_license") ? driverKycExpiry : null,
        verification_status: "pending",
        rejection_reason: null,
        reviewed_by: null,
        reviewed_at: null,
      });
      if (error) {
        await supabase.storage.from("hkloadx-private-documents").remove([path]);
        setMessage(error.message || "Driver KYC register is not ready. Contact Admin if this continues.");
      } else {
        setMessage("Driver KYC document submitted for Admin verification.");
        setDriverKycExpiry("");
        await loadDriverLoads();
      }
    } catch {
      await supabase.storage.from("hkloadx-private-documents").remove([path]);
      setMessage("Driver KYC upload failed. Check your connection and try again.");
    } finally {
      setDriverKycUploading(null);
    }
  }

  async function pickDriverVehicleFile(kind: "rc" | "photo") {
    const result = await DocumentPicker.getDocumentAsync({
      type: kind === "rc" ? ["application/pdf", "image/jpeg", "image/png"] : ["image/jpeg", "image/png", "image/webp"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const maxSize = kind === "photo" ? 5 * 1024 * 1024 : 10 * 1024 * 1024;
    const allowed = kind === "photo" ? ["image/jpeg", "image/png", "image/webp"] : ["application/pdf", "image/jpeg", "image/png"];
    if (!asset.size || asset.size <= 0 || asset.size > maxSize || !allowed.includes(asset.mimeType || "")) {
      setMessage(kind === "photo" ? "Vehicle photo must be JPG, PNG or WEBP up to 5 MB." : "RC document must be PDF, JPG or PNG up to 10 MB.");
      return;
    }
    const file = { uri: asset.uri, name: asset.name, mimeType: asset.mimeType ?? null, size: asset.size };
    if (kind === "rc") setDriverVehicleRc(file);
    else setDriverVehiclePhoto(file);
    setMessage("");
  }

  async function submitDriverVehicle() {
    if (!driverProfile || !session?.user.id || driverProfile.transporter_id ||
        driverVehicleType.trim().length < 2 || driverVehicleRegistration.trim().length < 4 ||
        !driverVehicleRc || !driverVehiclePhoto) {
      setMessage("Enter vehicle details and attach RC and vehicle photo. Transporter-managed Drivers cannot register a personal vehicle here.");
      return;
    }
    const capacity = driverVehicleCapacity.trim() ? Number(driverVehicleCapacity.trim()) : null;
    if (capacity !== null && (!Number.isFinite(capacity) || capacity <= 0)) {
      setMessage("Enter a valid vehicle capacity in tonnes.");
      return;
    }
    setDriverVehicleSubmitting(true);
    setMessage("");
    const prefix = session.user.id + "/vehicles/" + Date.now();
    const rcPath = prefix + "-rc-" + driverVehicleRc.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-70);
    const photoPath = prefix + "-photo-" + driverVehiclePhoto.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-70);
    try {
      const rcBlob = await (await fetch(driverVehicleRc.uri)).blob();
      const photoBlob = await (await fetch(driverVehiclePhoto.uri)).blob();
      const { error: rcError } = await supabase.storage.from("hkloadx-private-documents")
        .upload(rcPath, rcBlob, { contentType: driverVehicleRc.mimeType || "application/pdf", upsert: false });
      if (rcError) { setMessage("Vehicle RC upload failed."); return; }
      const { error: photoError } = await supabase.storage.from("hkloadx-private-documents")
        .upload(photoPath, photoBlob, { contentType: driverVehiclePhoto.mimeType || "image/jpeg", upsert: false });
      if (photoError) {
        await supabase.storage.from("hkloadx-private-documents").remove([rcPath]);
        setMessage("Vehicle photo upload failed.");
        return;
      }
      const { data: vehicle, error } = await supabase.from("vehicles").insert({
        driver_id: driverProfile.id,
        vehicle_type: driverVehicleType.trim(),
        registration_number: driverVehicleRegistration.trim().toUpperCase(),
        capacity_tonnes: capacity,
        rc_document_path: rcPath,
        vehicle_photo_path: photoPath,
        verification_status: "pending",
      }).select("id").single();
      if (error || !vehicle) {
        await supabase.storage.from("hkloadx-private-documents").remove([rcPath, photoPath]);
        setMessage(error?.message || "Vehicle registration could not be submitted.");
      } else {
        const { error: kycError } = await supabase.from("driver_kyc_documents").insert({
          driver_id: driverProfile.id,
          vehicle_id: vehicle.id,
          document_type: "vehicle_rc",
          storage_path: rcPath,
          verification_status: "pending",
          rejection_reason: null,
          reviewed_by: null,
          reviewed_at: null,
        });
        setMessage(kycError
          ? "Vehicle registered for Admin verification. The Driver KYC register still needs its approved database migration."
          : "Vehicle and RC submitted for Admin verification. Add Insurance, Permit and Fitness documents below.");
        setDriverVehicleType("");
        setDriverVehicleRegistration("");
        setDriverVehicleCapacity("");
        setDriverVehicleRc(null);
        setDriverVehiclePhoto(null);
        await loadDriverLoads();
      }
    } catch {
      await supabase.storage.from("hkloadx-private-documents").remove([rcPath, photoPath]);
      setMessage("Vehicle registration failed. Check your connection and try again.");
    } finally {
      setDriverVehicleSubmitting(false);
    }
  }

  async function pickPodPhoto() {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["image/jpeg", "image/png", "image/webp"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    if (!asset.size || asset.size <= 0 || asset.size > 5 * 1024 * 1024 ||
        !["image/jpeg", "image/png", "image/webp"].includes(asset.mimeType || "")) {
      setMessage("Delivery photo must be JPG, PNG or WEBP and up to 5 MB.");
      return;
    }
    setPodPhoto({ uri: asset.uri, name: asset.name, mimeType: asset.mimeType ?? null, size: asset.size });
    setMessage("");
  }

  async function pickPodReceipt() {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    if (!asset.size || asset.size <= 0 || asset.size > 10 * 1024 * 1024 || asset.mimeType !== "application/pdf") {
      setMessage("Receipt must be a PDF up to 10 MB.");
      return;
    }
    setPodReceipt({ uri: asset.uri, name: asset.name, mimeType: asset.mimeType ?? null, size: asset.size });
    setMessage("");
  }

  async function submitDriverPOD() {
    if (!session?.user.id || !selectedPodLoadId || !podPhoto ||
        podReceiverName.trim().length < 2 || podReceiverMobile.trim().length < 8 || podReceiverMobile.trim().length > 20) {
      setMessage("Add a delivery photo and valid receiver name and mobile number.");
      return;
    }
    setPodSubmitting(true);
    setMessage("");
    const basePath = session.user.id + "/pod/" + selectedPodLoadId + "/";
    const safePhotoName = podPhoto.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
    const photoPath = basePath + Date.now() + "-" + safePhotoName;
    let receiptPath: string | null = null;
    try {
      const photoResponse = await fetch(podPhoto.uri);
      const photoBlob = await photoResponse.blob();
      const { error: photoError } = await supabase.storage.from("hkloadx-private-documents")
        .upload(photoPath, photoBlob, { contentType: podPhoto.mimeType || "image/jpeg", upsert: false });
      if (photoError) {
        setMessage("Delivery photo upload failed. Please try again.");
        setPodSubmitting(false);
        return;
      }
      if (podReceipt) {
        const safeReceiptName = podReceipt.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
        receiptPath = basePath + Date.now() + "-" + safeReceiptName;
        const receiptResponse = await fetch(podReceipt.uri);
        const receiptBlob = await receiptResponse.blob();
        const { error: receiptError } = await supabase.storage.from("hkloadx-private-documents")
          .upload(receiptPath, receiptBlob, { contentType: "application/pdf", upsert: false });
        if (receiptError) {
          await supabase.storage.from("hkloadx-private-documents").remove([photoPath]);
          setMessage("Receipt upload failed. Please try again.");
          setPodSubmitting(false);
          return;
        }
      }
      const { error } = await supabase.rpc("driver_submit_delivery_proof", {
        p_load_id: selectedPodLoadId,
        p_delivery_photo_path: photoPath,
        p_receipt_document_path: receiptPath,
        p_receiver_name: podReceiverName.trim(),
        p_receiver_mobile: podReceiverMobile.trim(),
      });
      if (error) {
        await supabase.storage.from("hkloadx-private-documents").remove(receiptPath ? [photoPath, receiptPath] : [photoPath]);
        setMessage(error.message || "Delivery proof could not be submitted.");
      } else {
        setMessage("Delivery proof submitted. HK LOADX Admin will verify it.");
        setSelectedPodLoadId(null);
        setPodPhoto(null);
        setPodReceipt(null);
        setPodReceiverName("");
        setPodReceiverMobile("");
        await loadDriverLoads();
      }
    } catch {
      await supabase.storage.from("hkloadx-private-documents").remove(receiptPath ? [photoPath, receiptPath] : [photoPath]);
      setMessage("Delivery proof upload failed. Check your connection and try again.");
    } finally {
      setPodSubmitting(false);
    }
  }

  function createGpsEventId() {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
      const random = Math.floor(Math.random() * 16);
      return (char === "x" ? random : (random & 0x3) | 0x8).toString(16);
    });
  }

  async function syncTripLocationBatch(tripId: string, location: Location.LocationObject) {
    const { error } = await supabase.rpc("sync_trip_location_batch", {
      p_trip_id: tripId,
      p_locations: [{
        event_id: createGpsEventId(),
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy_m: location.coords.accuracy ?? 1000,
        speed_mps: location.coords.speed,
        heading_degrees: location.coords.heading,
        altitude_m: location.coords.altitude,
        captured_at: new Date(location.timestamp).toISOString(),
      }],
    });
    if (error) setMessage("Trip is active, but a GPS update could not be synced. Keep location enabled and retry.");
  }

  async function startTripLocationWatch(tripId: string) {
    const permission = await Location.getForegroundPermissionsAsync();
    if (permission.status !== "granted") {
      setMessage("Location permission is required to continue sharing your active trip.");
      return;
    }
    await AsyncStorage.setItem(ACTIVE_TRIP_STORAGE_KEY, tripId);
    let backgroundGranted = false;
    try {
      const backgroundPermission = await Location.getBackgroundPermissionsAsync();
      backgroundGranted = backgroundPermission.status === "granted";
    } catch {}
    if (backgroundGranted) {
      try {
        const alreadyStarted = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
        if (!alreadyStarted) {
          await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 30000,
            distanceInterval: 100,
            deferredUpdatesInterval: 30000,
            pausesUpdatesAutomatically: false,
            foregroundService: {
              notificationTitle: "HK LOADX trip tracking active",
              notificationBody: "Sharing location with HK LOADX Admin and the Shipper linked to this order.",
            },
          });
        }
        return;
      } catch {
        setMessage("Background tracking could not start. Live location will continue while the app is open.");
      }
    }
    if (!tripWatchRef.current) {
      try {
        tripWatchRef.current = await Location.watchPositionAsync({
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 30000,
          distanceInterval: 100,
        }, (location) => {
          void syncTripLocationBatch(tripId, location);
        });
      } catch {
        setMessage("Live GPS could not start. Check Android location permission and retry.");
        return;
      }
    }
    setMessage("Background location permission was not granted. Live tracking will continue while the app is open.");
  }

  async function stopActiveTripTracking() {
    tripWatchRef.current?.remove();
    tripWatchRef.current = null;
    try {
      if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME)) {
        await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
      }
    } catch {}
    await AsyncStorage.removeItem(ACTIVE_TRIP_STORAGE_KEY);
  }

  function confirmStartDriverTrip(loadId: string) {
    Alert.alert(
      "Share live trip location?",
      "When you start this trip, your live location will be shared only with HK LOADX Admin and the Shipper linked to this order until delivery proof is verified. Location access is used only during the active trip.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Agree & Start", onPress: () => { void startDriverTrip(loadId); } },
      ],
    );
  }

  async function startDriverTrip(loadId: string) {
    setLoadActionId(loadId);
    setMessage("");
    try {
      let permission = await Location.getForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        permission = await Location.requestForegroundPermissionsAsync();
      }
      if (permission.status !== "granted") {
        setMessage("Location permission is required to start and share the trip. Enable it in Android Settings or retry.");
        return;
      }
      try {
        const backgroundPermission = await Location.getBackgroundPermissionsAsync();
        if (backgroundPermission.status !== "granted") {
          await Location.requestBackgroundPermissionsAsync();
        }
      } catch {}
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { data: tripId, error } = await supabase.rpc("driver_start_trip_with_location_consent", {
        p_load_id: loadId,
        p_location_permission_confirmed: true,
        p_consent_version: "hk-loadx-gps-v1",
      });
      if (error || !tripId) {
        setMessage(error?.message || "Trip could not be started.");
      } else {
        await syncTripLocationBatch(tripId as string, position);
        await AsyncStorage.setItem(ACTIVE_TRIP_STORAGE_KEY, tripId as string);
        setMessage("Trip started. Live location sharing is active for HK LOADX Admin and the relevant Shipper only.");
        await loadDriverLoads();
      }
    } catch {
      setMessage("Could not get your current location. Check GPS and try again.");
    } finally {
      setLoadActionId(null);
    }
  }

  useEffect(() => {
    if (role === "driver") void loadDriverLoads();
    else {
      tripWatchRef.current?.remove();
      tripWatchRef.current = null;
      setDriverLoads([]);
      setDriverProofs([]);
      setSelectedPodLoadId(null);
      setDriverProfile(null);
      setDriverVehicles([]);
      setDriverKycDocs([]);
      setDriverTripSession(null);
      setDriverTripSessionChecked(false);
    }
  }, [role]);

  useEffect(() => {
    if (role !== "driver" || !driverProfile?.id || !driverTripSessionChecked) return;
    if (!driverTripSession?.id) {
      void stopActiveTripTracking();
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const permission = await Location.getForegroundPermissionsAsync();
        if (!cancelled && permission.status === "granted") await startTripLocationWatch(driverTripSession.id);
        else if (!cancelled) {
          await stopActiveTripTracking();
          setMessage("Location permission is needed to continue sharing this active trip.");
        }
      } catch {
        if (!cancelled) {
          await stopActiveTripTracking();
          setMessage("Could not restore GPS tracking. Check Android location permission.");
        }
      }
    })();
    return () => {
      cancelled = true;
      void stopActiveTripTracking();
    };
  }, [role, driverProfile?.id, driverTripSession?.id, driverTripSessionChecked]);

  useEffect(() => {
    if (role !== "driver" || !driverProfile?.id || !driverTripSession?.id) return;
    const timer = setInterval(async () => {
      const { data, error } = await supabase.rpc("get_my_active_trip_session");
      const activeTrip = (data ?? [])[0] as DriverTripSession | undefined;
      if (!error) setDriverTripSession((current) => current?.id === activeTrip?.id ? current : (activeTrip ?? null));
    }, 30000);
    return () => clearInterval(timer);
  }, [role, driverProfile?.id, driverTripSession?.id]);

  useEffect(() => {
    if (role === "company" && session?.user.id) {
      void loadAuthorizedLiveLocations(setCompanyLiveLocations);
      const channel = supabase
        .channel("hk-loadx-shipper-live-trips-" + session.user.id)
        .on("postgres_changes", { event: "*", schema: "public", table: "trip_live_locations" }, () => {
          void loadAuthorizedLiveLocations(setCompanyLiveLocations);
        })
        .subscribe();
      // Keep a slower refresh as a recovery path if the device temporarily loses Realtime.
      const fallbackTimer = setInterval(() => void loadAuthorizedLiveLocations(setCompanyLiveLocations), 30000);
      return () => {
        clearInterval(fallbackTimer);
        void supabase.removeChannel(channel);
      };
    }
    setCompanyLiveLocations([]);
  }, [role, session?.user.id]);

  useEffect(() => {
    if (role === "admin" && session?.user.id) {
      void loadAuthorizedLiveLocations(setAdminLiveLocations);
      const channel = supabase
        .channel("hk-loadx-admin-live-trips-" + session.user.id)
        .on("postgres_changes", { event: "*", schema: "public", table: "trip_live_locations" }, () => {
          void loadAuthorizedLiveLocations(setAdminLiveLocations);
        })
        .subscribe();
      const fallbackTimer = setInterval(() => void loadAuthorizedLiveLocations(setAdminLiveLocations), 30000);
      return () => {
        clearInterval(fallbackTimer);
        void supabase.removeChannel(channel);
      };
    }
    setAdminLiveLocations([]);
  }, [role, session?.user.id]);

  useEffect(() => {
    if (role === "executive") void loadExecutiveWorkspace();
    else { setExecutiveLoads([]); setExecutivePermissions({}); }
  }, [role]);

  useEffect(() => {
    if (role === "admin") void loadAdminWorkspace();
    else setAdminLoads([]);
  }, [role]);

  useEffect(() => {
    if (role === "company") void loadCompanyWorkspace();
    else { setCompanyProfile(null); setCompanyLoads([]); setCompanyInsuranceDocs([]); setCompanyKycDocs([]); setCompanyPayments([]); setCompanyDeliveryProofs([]); setCompanyInvoices([]); setSelectedInsuranceLoadId(null); setSelectedPaymentLoadId(null); }
  }, [role, session?.user.id]);

  useEffect(() => {
    if (role === "transporter") void loadTransporterWorkspace();
    else {
      setTransporterProfile(null);
      setFleetDrivers([]);
      setFleetVehicles([]);
      setTransporterLoads([]);
      setTransporterPayouts([]);
      setTransporterKycDocuments([]);
    }
  }, [role, session?.user.id]);

  if (loading || !splashDone) return <BrandLaunchScreen ready={splashDone && !loading} />;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView ref={workspaceScrollRef} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Image source={LOGO_URI} style={styles.brandLogo} resizeMode="contain" />
            <Text style={styles.tagline}>CONNECTING INDIA. DELIVERING TRUST.</Text>
          </View>
          {session && role ? (
            <View style={styles.panel}>
              <Text style={styles.eyebrow}>SECURE WORKSPACE</Text>
              <Text style={styles.heading}>{roleCopy[role].title}</Text>
              <Text style={styles.muted}>{roleCopy[role].subtitle}</Text>
              <View style={styles.emailPill}><Text style={styles.emailText}>{session.user.email}</Text></View>
              {role === "executive" ? (
                <View style={styles.driverSection}>
                  <View style={styles.sectionHeadingRow}>
                    <Text style={styles.sectionHeading}>Executive Operations</Text>
                    <TouchableOpacity onPress={loadExecutiveWorkspace} disabled={executiveLoading}>
                      <Text style={styles.refreshText}>{executiveLoading ? "Loading..." : "Refresh"}</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.loadMeta}>Your available modules are controlled by permissions granted by HK LOADX Admin.</Text>
                  {Object.entries(executivePermissions).filter(([, allowed]) => allowed).length === 0 ? (
                    <Text style={styles.emptyState}>No operational permissions are currently assigned. Contact Admin to request access.</Text>
                  ) : (
                    <View style={styles.loadCard}>
                      {Object.entries(executivePermissions).filter(([, allowed]) => allowed).map(([permission]) => (
                        <Text key={permission} style={styles.featureText}>✓ {permission.replaceAll("_", " ").toUpperCase()}</Text>
                      ))}
                    </View>
                  )}
                  {executivePermissions.manage_loads ? (
                    <>
                      <Text style={[styles.sectionHeading, { marginTop: 16 }]}>My Assigned Orders ({executiveLoads.length})</Text>
                      {executiveLoads.length === 0 ? <Text style={styles.emptyState}>No orders are assigned to you at the moment.</Text> : executiveLoads.map((load) => (
                        <View key={load.id} style={styles.loadCard}>
                          <Text style={styles.loadRoute}>{load.pickup_city} → {load.drop_city}</Text>
                          <Text style={styles.loadMeta}>{[load.material_type, load.truck_type, load.weight].filter(Boolean).join(" • ") || "Load details"}</Text>
                          <Text style={styles.loadMeta}>Pickup: {load.pickup_date || "To be confirmed"}</Text>
                          <Text style={styles.loadStatus}>{load.status.replaceAll("_", " ").toUpperCase()}</Text>
                        </View>
                      ))}
                    </>
                  ) : null}
                  {!!message && <Text accessibilityRole="alert" style={styles.inlineMessage}>{message}</Text>}
                </View>
              ) : role === "admin" ? (
                <View style={styles.driverSection}>
                  <Text style={styles.sectionHeading}>Operations Overview</Text>
                  <Text style={styles.loadMeta}>Live counts from the currently loaded Admin workspace.</Text>
                  <View style={styles.adminOverviewGrid}>
                    <View style={styles.adminMetricCard}><Text style={styles.adminMetricValue}>{adminLoads.length}</Text><Text style={styles.adminMetricLabel}>LOADS & QUOTES</Text></View>
                    <View style={styles.adminMetricCard}><Text style={styles.adminMetricValue}>{adminPendingCompanies.length + adminPendingTransporters.length + adminPendingDrivers.length}</Text><Text style={styles.adminMetricLabel}>ACCOUNT REVIEWS</Text></View>
                    <View style={styles.adminMetricCard}><Text style={styles.adminMetricValue}>{adminPendingTransporterVehicles.length + adminPendingDriverVehicles.length}</Text><Text style={styles.adminMetricLabel}>VEHICLE REVIEWS</Text></View>
                    <View style={styles.adminMetricCard}><Text style={styles.adminMetricValue}>{adminInsurances.filter((item) => item.verification_status === "pending").length}</Text><Text style={styles.adminMetricLabel}>INSURANCE REVIEWS</Text></View>
                    <View style={styles.adminMetricCard}><Text style={styles.adminMetricValue}>{adminProofs.filter((item) => item.verification_status === "pending").length}</Text><Text style={styles.adminMetricLabel}>POD REVIEWS</Text></View>
                    <View style={styles.adminMetricCard}><Text style={styles.adminMetricValue}>{adminPayments.length}</Text><Text style={styles.adminMetricLabel}>PAYMENTS TO REVIEW</Text></View>
                  </View>
                  <View style={styles.loadCard}>
                    <View style={styles.sectionHeadingRow}>
                      <Text style={styles.sectionHeading}>Admin Audit Log</Text>
                      <Text style={styles.loadMeta}>{adminAuditLogs.length} recent records</Text>
                    </View>
                    <Text style={styles.loadMeta}>Read-only, Admin-restricted history. Entries include the recorded Admin, timestamp, reason and order reference.</Text>
                    {!!adminAuditError ? <Text style={styles.inlineMessage}>{adminAuditError}</Text> : adminAuditLogs.length === 0 ? <Text style={styles.emptyState}>No Super Control audit entries are available.</Text> : adminAuditLogs.map((entry) => (
                      <View key={entry.id} style={styles.loadCard}>
                        <Text style={styles.loadRoute}>{entry.action_key.replaceAll("_", " ").toUpperCase()}</Text>
                        <Text style={styles.loadMeta}>Order: {entry.load_id.slice(0, 8)}</Text>
                        <Text style={styles.loadMeta}>{entry.reason}</Text>
                        <Text style={styles.loadMeta}>Admin: {entry.admin_user_id.slice(0, 8)} · {new Date(entry.created_at).toLocaleString("en-IN")}</Text>
                      </View>
                    ))}
                  </View>
                  <View style={styles.loadCard}>
                    <Text style={styles.sectionHeading}>Disputes</Text>
                    <Text style={styles.emptyState}>Dispute records and a verified resolution workflow are not present in the current mobile/backend codebase. This section is intentionally read-only and no placeholder actions can change order or payment status.</Text>
                  </View>
                  <View style={styles.sectionHeadingRow}>
                    <Text style={styles.sectionHeading}>Admin Load & Quote Queue</Text>
                    <TouchableOpacity onPress={loadAdminWorkspace} disabled={adminLoading}>
                      <Text style={styles.refreshText}>{adminLoading ? "Loading..." : "Refresh"}</Text>
                    </TouchableOpacity>
                  </View>
                  {adminLoading && adminLoads.length === 0 ? <ActivityIndicator color={GOLD} style={{ marginVertical: 20 }} /> : null}
                  <TextInput
                    style={styles.input}
                    value={adminLoadSearch}
                    onChangeText={setAdminLoadSearch}
                    placeholder="Search route, shipper, reference or order ID"
                    placeholderTextColor="#8290A3"
                    accessibilityLabel="Search Admin loads and quotes"
                    returnKeyType="search"
                  />
                  <Text style={styles.loadMeta}>
                    {adminLoads.filter((load) => {
                      const query = adminLoadSearch.trim().toLowerCase();
                      if (!query) return true;
                      return [load.pickup_city, load.drop_city, load.shipper_name, load.shipper_contact_person, load.booking_reference, load.id, load.material_type, load.truck_type]
                        .some((value) => value?.toLowerCase().includes(query));
                    }).length} matching orders
                  </Text>
                  {(adminInsurances.length + adminProofs.length + adminPayments.length) > 0 ? (
                    <>
                      <Text style={styles.label}>REJECTION REASON (REQUIRED WHEN REJECTING)</Text>
                      <TextInput style={styles.input} value={adminReviewNote} onChangeText={setAdminReviewNote} placeholder="Enter review note before using Reject" placeholderTextColor="#8290A3" />
                    </>
                  ) : null}
                  {adminLoads.length === 0 ? <Text style={styles.emptyState}>No pending loads are waiting for quotation or review.</Text> : adminLoads.filter((load) => {
                    const query = adminLoadSearch.trim().toLowerCase();
                    if (!query) return true;
                    return [load.pickup_city, load.drop_city, load.shipper_name, load.shipper_contact_person, load.booking_reference, load.id, load.material_type, load.truck_type]
                      .some((value) => value?.toLowerCase().includes(query));
                  }).length === 0 ? <Text style={styles.emptyState}>No orders match this search. Try another route, shipper or reference.</Text> : adminLoads.filter((load) => {
                    const query = adminLoadSearch.trim().toLowerCase();
                    if (!query) return true;
                    return [load.pickup_city, load.drop_city, load.shipper_name, load.shipper_contact_person, load.booking_reference, load.id, load.material_type, load.truck_type]
                      .some((value) => value?.toLowerCase().includes(query));
                  }).map((load) => (
                    <View key={load.id} style={styles.loadCard}>
                      <Text style={styles.loadRoute}>{load.pickup_city} → {load.drop_city}</Text>
                      {load.shipper_name ? <Text style={styles.loadMeta}>Shipper: {load.shipper_name} • {load.shipper_contact_person || "Contact pending"} • {load.shipper_mobile || "—"}</Text> : null}
                      {load.booking_reference ? <Text style={styles.loadMeta}>Reference: {load.booking_reference}</Text> : null}
                      <Text style={styles.loadMeta}>{[load.material_type, load.truck_type, load.weight].filter(Boolean).join(" • ") || "Load details"}</Text>
                      <Text style={styles.loadMeta}>Pickup: {load.pickup_date || "To be confirmed"}</Text>
                      <Text style={styles.loadMeta}>Order: {load.id.slice(0, 8).toUpperCase()} • {load.rate_negotiation_status.replaceAll("_", " ").toUpperCase()}</Text>
                      {load.rate_negotiation_status === "not_started" ? (
                        <>
                          <Text style={styles.label}>SET INITIAL SHIPPER QUOTE (₹)</Text>
                          <TextInput style={styles.input} value={adminRateInput} onChangeText={setAdminRateInput} placeholder="Enter quote amount" placeholderTextColor="#8290A3" keyboardType="decimal-pad" />
                          <TouchableOpacity style={styles.acceptButton} disabled={adminActionId === load.id} onPress={() => runAdminRateAction(load.id, "initial")}>
                            <Text style={styles.acceptText}>{adminActionId === load.id ? "Please wait..." : "SEND QUOTE TO SHIPPER"}</Text>
                          </TouchableOpacity>
                        </>
                      ) : null}
                      {load.rate_negotiation_status === "company_offered" && Number(load.company_offer_rate) > 0 ? (
                        <>
                          <Text style={styles.loadMeta}>Shipper counter-offer: ₹{Number(load.company_offer_rate).toLocaleString("en-IN")}</Text>
                          <Text style={styles.label}>YOUR COUNTER RATE (₹)</Text>
                          <TextInput style={styles.input} value={adminRateInput} onChangeText={setAdminRateInput} placeholder="Enter counter amount" placeholderTextColor="#8290A3" keyboardType="decimal-pad" />
                          <View style={styles.loadActions}>
                            <TouchableOpacity style={styles.acceptButton} disabled={adminActionId === load.id} onPress={() => runAdminRateAction(load.id, "accept")}>
                              <Text style={styles.acceptText}>Accept Shipper Offer</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.acceptButton} disabled={adminActionId === load.id} onPress={() => runAdminRateAction(load.id, "counter")}>
                              <Text style={styles.acceptText}>Counter</Text>
                            </TouchableOpacity>
                          </View>
                          <TouchableOpacity style={styles.rejectButton} disabled={adminActionId === load.id} onPress={() => runAdminRateAction(load.id, "reject")}>
                            <Text style={styles.rejectText}>Reject Offer</Text>
                          </TouchableOpacity>
                        </>
                      ) : null}
                      {["quoted", "admin_countered"].includes(load.rate_negotiation_status) ? (
                        <Text style={styles.loadMeta}>Shipper response pending • Current quote ₹{Number(load.company_rate || 0).toLocaleString("en-IN")}</Text>
                      ) : null}
                      {load.rate_negotiation_status === "agreed" ? (
                        <>
                          <Text style={styles.loadMeta}>Shipper rate agreed • Insurance: {adminInsuranceStatuses.some((doc) => doc.load_id === load.id) ? "VERIFIED" : "NOT VERIFIED"}</Text>
                          {adminInsuranceStatuses.some((doc) => doc.load_id === load.id) ? (
                            <>
                              <Text style={styles.label}>ASSIGN TO INDEPENDENT DRIVER</Text>
                              {adminIndependentDrivers.length === 0 ? <Text style={styles.emptyState}>No approved independent Drivers are available.</Text> : adminIndependentDrivers.map((driver) => (
                                <TouchableOpacity key={driver.id} style={[styles.loadCard, adminSelectedDrivers[load.id] === driver.id && styles.selectedFleetCard]} onPress={() => { setAdminSelectedDrivers((current) => ({ ...current, [load.id]: driver.id })); setAdminSelectedDriverVehicles((current) => ({ ...current, [load.id]: "" })); }}>
                                  <Text style={styles.loadMeta}>{driver.licence_number || driver.user_id.slice(0, 8).toUpperCase()}</Text>
                                  {adminSelectedDrivers[load.id] === driver.id ? <Text style={styles.selectedText}>SELECTED DRIVER</Text> : null}
                                </TouchableOpacity>
                              ))}
                              {adminSelectedDrivers[load.id] ? (
                                <>
                                  <Text style={styles.label}>APPROVED VEHICLE</Text>
                                  {adminDriverVehicles.filter((vehicle) => vehicle.driver_id === adminSelectedDrivers[load.id]).length === 0 ? <Text style={styles.emptyState}>No approved vehicle is registered for this Driver.</Text> : adminDriverVehicles.filter((vehicle) => vehicle.driver_id === adminSelectedDrivers[load.id]).map((vehicle) => (
                                    <TouchableOpacity key={vehicle.id} style={[styles.loadCard, adminSelectedDriverVehicles[load.id] === vehicle.id && styles.selectedFleetCard]} onPress={() => setAdminSelectedDriverVehicles((current) => ({ ...current, [load.id]: vehicle.id }))}>
                                      <Text style={styles.loadMeta}>{vehicle.registration_number} • {vehicle.vehicle_type} • {vehicle.capacity_tonnes ?? "—"} tonnes</Text>
                                      {adminSelectedDriverVehicles[load.id] === vehicle.id ? <Text style={styles.selectedText}>SELECTED VEHICLE</Text> : null}
                                    </TouchableOpacity>
                                  ))}
                                  <Text style={styles.label}>DRIVER PAYOUT RATE (₹)</Text>
                                  <TextInput style={styles.input} value={adminDriverPayoutRates[load.id] || ""} onChangeText={(value) => setAdminDriverPayoutRates((current) => ({ ...current, [load.id]: value }))} placeholder="Must be below final Shipper rate" placeholderTextColor="#8290A3" keyboardType="decimal-pad" />
                                  <TouchableOpacity style={styles.secondaryButton} onPress={() => setAdminManualOverrides((current) => ({ ...current, [load.id]: !current[load.id] }))}>
                                    <Text style={styles.secondaryText}>Manual Compatible Override: {adminManualOverrides[load.id] ? "ON" : "OFF"}</Text>
                                  </TouchableOpacity>
                                  <TouchableOpacity style={styles.acceptButton} disabled={adminActionId === load.id} onPress={() => assignAdminLoadToIndependentDriver(load.id)}>
                                    <Text style={styles.acceptText}>{adminActionId === load.id ? "Assigning..." : "ASSIGN INDEPENDENT DRIVER"}</Text>
                                  </TouchableOpacity>
                                </>
                              ) : null}
                              <Text style={styles.label}>ASSIGN TO APPROVED TRANSPORTER</Text>
                              {adminTransporters.length === 0 ? <Text style={styles.emptyState}>No approved Transporter with an active payout account is available.</Text> : adminTransporters.map((transporter) => (
                                <TouchableOpacity key={transporter.id} style={[styles.loadCard, adminSelectedTransporters[load.id] === transporter.id && styles.selectedFleetCard]} onPress={() => setAdminSelectedTransporters((current) => ({ ...current, [load.id]: transporter.id }))}>
                                  <Text style={styles.loadMeta}>{transporter.business_name}</Text>
                                  {adminSelectedTransporters[load.id] === transporter.id ? <Text style={styles.selectedText}>SELECTED</Text> : null}
                                </TouchableOpacity>
                              ))}
                              {adminTransporters.length > 0 ? (
                                <>
                                  <Text style={styles.label}>TRANSPORTER PAYOUT RATE (₹)</Text>
                                  <TextInput style={styles.input} value={adminTransporterRates[load.id] || ""} onChangeText={(value) => setAdminTransporterRates((current) => ({ ...current, [load.id]: value }))} placeholder="Must be below final Shipper rate" placeholderTextColor="#8290A3" keyboardType="decimal-pad" />
                                  <TouchableOpacity style={styles.acceptButton} disabled={adminActionId === load.id} onPress={() => assignAdminLoadToTransporter(load.id)}>
                                    <Text style={styles.acceptText}>{adminActionId === load.id ? "Assigning..." : "ASSIGN TO TRANSPORTER"}</Text>
                                  </TouchableOpacity>
                                </>
                              ) : null}
                            </>
                          ) : <Text style={styles.emptyState}>Assignment is blocked until the Goods-in-Transit insurance is verified, value-matched and valid for the pickup date.</Text>}
                        </>
                      ) : null}
                    </View>
                  ))}
                  <Text style={[styles.sectionHeading, { marginTop: 18 }]}>Pending Vehicle Approval ({adminPendingTransporterVehicles.length + adminPendingDriverVehicles.length})</Text>
                  {adminPendingTransporterVehicles.map((vehicle) => {
                    const docs = adminTransporterKycAllDocs.filter((doc) => doc.vehicle_id === vehicle.id);
                    return (
                      <View key={vehicle.id} style={styles.loadCard}>
                        <Text style={styles.loadRoute}>{vehicle.registration_number} • Transporter Fleet</Text>
                        <Text style={styles.loadMeta}>{vehicle.vehicle_type} • {vehicle.capacity_tonnes ?? "—"} tonnes</Text>
                        <Text style={styles.loadMeta}>Transporter: {vehicle.transporter_id?.slice(0, 8).toUpperCase()}</Text>
                        <TouchableOpacity style={styles.secondaryButton} onPress={() => openPrivateDocument(vehicle.rc_document_path || null)}><Text style={styles.secondaryText}>Open RC Document</Text></TouchableOpacity>
                        <TouchableOpacity style={styles.secondaryButton} onPress={() => openPrivateDocument(vehicle.vehicle_photo_path || null)}><Text style={styles.secondaryText}>Open Vehicle Photo</Text></TouchableOpacity>
                        {["vehicle_rc","vehicle_insurance","vehicle_permit","vehicle_fitness"].map((kind) => {
                          const doc = docs.find((item) => item.document_type === kind);
                          return (
                            <View key={kind}>
                              <Text style={styles.loadMeta}>{kind.replaceAll("_", " ").toUpperCase()}: {doc?.verification_status.toUpperCase() || "MISSING"}{doc?.expires_on ? " • Expires " + doc.expires_on : ""}</Text>
                              {doc?.storage_path ? <TouchableOpacity style={styles.secondaryButton} onPress={() => openPrivateDocument(doc.storage_path)}><Text style={styles.secondaryText}>Open {kind.replaceAll("_", " ")}</Text></TouchableOpacity> : null}
                            </View>
                          );
                        })}
                        <TouchableOpacity style={styles.acceptButton} disabled={adminActionId === vehicle.id} onPress={() => approveAdminFleetVehicle("transporter", vehicle.id)}><Text style={styles.acceptText}>Approve Transporter Vehicle</Text></TouchableOpacity>
                      </View>
                    );
                  })}
                  {adminPendingDriverVehicles.map((vehicle) => {
                    const docs = adminDriverKycAllDocs.filter((doc) => doc.vehicle_id === vehicle.id);
                    return (
                      <View key={vehicle.id} style={styles.loadCard}>
                        <Text style={styles.loadRoute}>{vehicle.registration_number} • Individual Driver</Text>
                        <Text style={styles.loadMeta}>{vehicle.vehicle_type} • {vehicle.capacity_tonnes ?? "—"} tonnes • Driver: {vehicle.driver_id?.slice(0, 8).toUpperCase() || "—"}</Text>
                        <TouchableOpacity style={styles.secondaryButton} onPress={() => openPrivateDocument(vehicle.rc_document_path || null)}><Text style={styles.secondaryText}>Open RC Document</Text></TouchableOpacity>
                        <TouchableOpacity style={styles.secondaryButton} onPress={() => openPrivateDocument(vehicle.vehicle_photo_path || null)}><Text style={styles.secondaryText}>Open Vehicle Photo</Text></TouchableOpacity>
                        {["vehicle_rc","vehicle_insurance","vehicle_permit","vehicle_fitness"].map((kind) => {
                          const doc = docs.find((item) => item.document_type === kind);
                          return (
                            <View key={kind}>
                              <Text style={styles.loadMeta}>{kind.replaceAll("_", " ").toUpperCase()}: {doc?.verification_status.toUpperCase() || "MISSING"}{doc?.expires_on ? " • Expires " + doc.expires_on : ""}</Text>
                              {doc?.storage_path ? <TouchableOpacity style={styles.secondaryButton} onPress={() => openPrivateDocument(doc.storage_path)}><Text style={styles.secondaryText}>Open {kind.replaceAll("_", " ")}</Text></TouchableOpacity> : null}
                            </View>
                          );
                        })}
                        <TouchableOpacity style={styles.acceptButton} disabled={adminActionId === vehicle.id} onPress={() => approveAdminFleetVehicle("driver", vehicle.id)}><Text style={styles.acceptText}>Approve Driver Vehicle</Text></TouchableOpacity>
                      </View>
                    );
                  })}
                  <Text style={[styles.sectionHeading, { marginTop: 18 }]}>Account & KYC Review Queue</Text>
                  <Text style={styles.loadMeta}>Search account name, document type, status, GSTIN or account ID. Accounts are activated only after required KYC documents are verified.</Text>
                  <View style={styles.loadActions}>
                    {(["all", "shipper", "driver", "transporter"] as const).map((kind) => (
                      <TouchableOpacity key={kind} style={[styles.secondaryButton, adminReviewType === kind && styles.selectedFleetCard]} onPress={() => setAdminReviewType(kind)} accessibilityRole="button" accessibilityState={{ selected: adminReviewType === kind }}>
                        <Text style={styles.secondaryText}>{kind === "all" ? "All" : kind.charAt(0).toUpperCase() + kind.slice(1)}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TextInput
                    style={styles.input}
                    value={adminReviewSearch}
                    onChangeText={setAdminReviewSearch}
                    placeholder="Search Shipper, Driver, Transporter or KYC"
                    placeholderTextColor="#8290A3"
                    accessibilityLabel="Search Admin account and KYC reviews"
                    returnKeyType="search"
                  />
                  <Text style={styles.loadMeta}>
                    {(adminReviewType === "all" || adminReviewType === "shipper" ? adminPendingCompanies.filter((item) => [item.company_name, item.gstin, item.id, item.verification_status].some((value) => value?.toLowerCase().includes(adminReviewSearch.trim().toLowerCase()))).length + adminCompanyKycDocs.filter((item) => [item.document_type, item.company_id, item.id, item.verification_status].some((value) => value?.toLowerCase().includes(adminReviewSearch.trim().toLowerCase()))).length : 0) +
                     (adminReviewType === "all" || adminReviewType === "transporter" ? adminPendingTransporters.filter((item) => [item.business_name, item.gstin, item.id, item.verification_status].some((value) => value?.toLowerCase().includes(adminReviewSearch.trim().toLowerCase()))).length + adminTransporterKycDocs.filter((item) => [item.document_type, item.transporter_id, item.id, item.verification_status].some((value) => value?.toLowerCase().includes(adminReviewSearch.trim().toLowerCase()))).length : 0) +
                     (adminReviewType === "all" || adminReviewType === "driver" ? adminPendingDrivers.filter((item) => [item.licence_number, item.user_id, item.id, item.verification_status, item.transporter_id].some((value) => value?.toLowerCase().includes(adminReviewSearch.trim().toLowerCase()))).length + adminDriverKycDocs.filter((item) => [item.document_type, item.driver_id, item.id, item.verification_status].some((value) => value?.toLowerCase().includes(adminReviewSearch.trim().toLowerCase()))).length : 0)} matching review records
                  </Text>
                  {adminReviewType === "all" || adminReviewType === "shipper" ? adminPendingCompanies.filter((company) => [company.company_name, company.gstin, company.id, company.verification_status].some((value) => value?.toLowerCase().includes(adminReviewSearch.trim().toLowerCase()))).map((company) => (
                    <View key={company.id} style={styles.loadCard}>
                      <Text style={styles.loadRoute}>Shipper • {company.company_name}</Text>
                      <Text style={styles.loadMeta}>Status: {company.verification_status.toUpperCase()} • GSTIN: {company.gstin || "Not registered"}</Text>
                      <TouchableOpacity style={styles.acceptButton} disabled={adminActionId === company.id} onPress={() => approvePendingAccount("company", company.id)}><Text style={styles.acceptText}>Approve Shipper</Text></TouchableOpacity>
                    </View>
                  )) : null}
                  {adminReviewType === "all" || adminReviewType === "transporter" ? adminPendingTransporters.filter((transporter) => [transporter.business_name, transporter.gstin, transporter.id, transporter.verification_status].some((value) => value?.toLowerCase().includes(adminReviewSearch.trim().toLowerCase()))).map((transporter) => (
                    <View key={transporter.id} style={styles.loadCard}>
                      <Text style={styles.loadRoute}>Transporter • {transporter.business_name}</Text>
                      <Text style={styles.loadMeta}>Status: {transporter.verification_status.toUpperCase()} • GSTIN: {transporter.gstin || "Not registered"}</Text>
                      <TouchableOpacity style={styles.acceptButton} disabled={adminActionId === transporter.id} onPress={() => approvePendingAccount("transporter", transporter.id)}><Text style={styles.acceptText}>Approve Transporter</Text></TouchableOpacity>
                    </View>
                  )) : null}
                  {adminReviewType === "all" || adminReviewType === "driver" ? adminPendingDrivers.filter((driver) => [driver.licence_number, driver.user_id, driver.id, driver.verification_status, driver.transporter_id].some((value) => value?.toLowerCase().includes(adminReviewSearch.trim().toLowerCase()))).map((driver) => (
                    <View key={driver.id} style={styles.loadCard}>
                      <Text style={styles.loadRoute}>Driver • {driver.licence_number || driver.user_id.slice(0, 8).toUpperCase()}</Text>
                      <Text style={styles.loadMeta}>Status: {driver.verification_status.toUpperCase()} • {driver.transporter_id ? "Transporter Fleet Driver" : "Independent Driver"}</Text>
                      <TouchableOpacity style={styles.acceptButton} disabled={adminActionId === driver.id} onPress={() => approvePendingAccount("driver", driver.id)}><Text style={styles.acceptText}>Approve Driver</Text></TouchableOpacity>
                    </View>
                  )) : null}
                  {adminReviewType === "all" || adminReviewType === "shipper" ? <><Text style={[styles.sectionHeading, { marginTop: 18 }]}>Shipper KYC Review ({adminCompanyKycDocs.length})</Text>
                  {adminCompanyKycDocs.filter((doc) => [doc.document_type, doc.company_id, doc.id, doc.verification_status].some((value) => value?.toLowerCase().includes(adminReviewSearch.trim().toLowerCase()))).map((doc) => (
                    <View key={doc.id} style={styles.loadCard}>
                      <Text style={styles.loadRoute}>{doc.document_type.replaceAll("_", " ").toUpperCase()}</Text>
                      <Text style={styles.loadMeta}>Shipper: {doc.company_id.slice(0, 8).toUpperCase()}</Text>
                      <TouchableOpacity style={styles.secondaryButton} onPress={() => openPrivateDocument(doc.storage_path)}><Text style={styles.secondaryText}>Open KYC Document</Text></TouchableOpacity>
                      <View style={styles.loadActions}>
                        <TouchableOpacity style={styles.acceptButton} onPress={() => reviewCompanyKycDocument(doc.id, "approve")}><Text style={styles.acceptText}>Approve</Text></TouchableOpacity>
                        <TouchableOpacity style={styles.rejectButton} onPress={() => reviewCompanyKycDocument(doc.id, "reject")}><Text style={styles.rejectText}>Reject</Text></TouchableOpacity>
                      </View>
                    </View>
                  ))}</> : null}
                  {adminReviewType === "all" || adminReviewType === "driver" ? <><Text style={[styles.sectionHeading, { marginTop: 18 }]}>Individual Driver KYC Review ({adminDriverKycDocs.length})</Text>
                  {adminDriverKycDocs.filter((doc) => [doc.document_type, doc.driver_id, doc.id, doc.verification_status].some((value) => value?.toLowerCase().includes(adminReviewSearch.trim().toLowerCase()))).map((doc) => (
                    <View key={doc.id} style={styles.loadCard}>
                      <Text style={styles.loadRoute}>{doc.document_type.replaceAll("_", " ").toUpperCase()}</Text>
                      <Text style={styles.loadMeta}>Driver: {doc.driver_id.slice(0, 8).toUpperCase()}{doc.vehicle_id ? " • Vehicle: " + doc.vehicle_id.slice(0, 8).toUpperCase() : " • Personal document"}</Text>
                      <Text style={styles.loadMeta}>Expiry: {doc.expires_on || "Not specified"}</Text>
                      <TouchableOpacity style={styles.secondaryButton} onPress={() => openPrivateDocument(doc.storage_path)}><Text style={styles.secondaryText}>Open KYC Document</Text></TouchableOpacity>
                      <View style={styles.loadActions}>
                        <TouchableOpacity style={styles.acceptButton} disabled={adminActionId === doc.id} onPress={() => reviewDriverKycDocument(doc.id, "approve")}><Text style={styles.acceptText}>Approve</Text></TouchableOpacity>
                        <TouchableOpacity style={styles.rejectButton} disabled={adminActionId === doc.id} onPress={() => reviewDriverKycDocument(doc.id, "reject")}><Text style={styles.rejectText}>Reject</Text></TouchableOpacity>
                      </View>
                    </View>
                  ))}</> : null}
                  {adminReviewType === "all" || adminReviewType === "transporter" ? <><Text style={[styles.sectionHeading, { marginTop: 18 }]}>Transporter KYC Review ({adminTransporterKycDocs.length})</Text>
                  {adminTransporterKycDocs.filter((doc) => [doc.document_type, doc.transporter_id, doc.id, doc.verification_status].some((value) => value?.toLowerCase().includes(adminReviewSearch.trim().toLowerCase()))).map((doc) => (
                    <View key={doc.id} style={styles.loadCard}>
                      <Text style={styles.loadRoute}>{doc.document_type.replaceAll("_", " ").toUpperCase()}</Text>
                      <Text style={styles.loadMeta}>Transporter: {doc.transporter_id.slice(0, 8).toUpperCase()}{doc.vehicle_id ? " • Vehicle: " + doc.vehicle_id.slice(0, 8).toUpperCase() : " • Business document"}</Text>
                      <Text style={styles.loadMeta}>Expiry: {doc.expires_on || "Not specified"}</Text>
                      <TouchableOpacity style={styles.secondaryButton} onPress={() => openPrivateDocument(doc.storage_path)}><Text style={styles.secondaryText}>Open KYC Document</Text></TouchableOpacity>
                      <View style={styles.loadActions}>
                        <TouchableOpacity style={styles.acceptButton} disabled={adminActionId === doc.id} onPress={() => reviewTransporterKycDocument(doc.id, "approve")}><Text style={styles.acceptText}>Approve</Text></TouchableOpacity>
                        <TouchableOpacity style={styles.rejectButton} disabled={adminActionId === doc.id} onPress={() => reviewTransporterKycDocument(doc.id, "reject")}><Text style={styles.rejectText}>Reject</Text></TouchableOpacity>
                      </View>
                    </View>
                  ))}</> : null}
                  <Text style={[styles.sectionHeading, { marginTop: 18 }]}>Live Trip Tracking ({adminLiveLocations.length})</Text>
                  {adminLiveLocations.length === 0 ? <Text style={styles.emptyState}>No active trips are sharing GPS right now.</Text> : adminLiveLocations.map((location) => (
                    <View key={location.trip_id} style={styles.loadCard}>
                      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <Text style={styles.loadRoute}>{location.pickup_city} → {location.drop_city}</Text>
                        <Text style={{ color: location.location_status === "live" ? "#35D39A" : "#F4B860", fontSize: 10, fontWeight: "800" }}>{location.location_status === "live" ? "● LIVE" : location.location_status === "stale" ? "GPS STALE" : "WAITING FOR GPS"}</Text>
                      </View>
                      <Text style={styles.loadMeta}>Order: {location.load_id.slice(0, 8).toUpperCase()} • {location.trip_status.replaceAll("_", " ").toUpperCase()}</Text>
                      <Text style={styles.loadMeta}>Last GPS: {location.location_captured_at ? new Date(location.location_captured_at).toLocaleTimeString("en-IN") : "Waiting for first GPS fix"}{location.accuracy_m !== null ? " • Accuracy ±" + Math.round(Number(location.accuracy_m)) + " m" : ""}</Text>
                      {location.speed_mps !== null ? <Text style={styles.loadMeta}>Recorded speed: {Math.round(Number(location.speed_mps) * 3.6)} km/h</Text> : null}
                      {location.latitude !== null && location.longitude !== null ? (
                        <>
                          <TouchableOpacity style={styles.secondaryButton} onPress={() => setExpandedAdminTripMapId((current) => current === location.trip_id ? null : location.trip_id)}>
                            <Text style={styles.secondaryText}>{expandedAdminTripMapId === location.trip_id ? "Hide Live Location" : "View Live Location"}</Text>
                          </TouchableOpacity>
                          {expandedAdminTripMapId === location.trip_id ? (
                            <LiveTripMap latitude={location.latitude} longitude={location.longitude} title="HK LOADX vehicle location" subtitle={location.pickup_city + " to " + location.drop_city} />
                          ) : null}
                          <TouchableOpacity style={styles.secondaryButton} onPress={() => openTripMap(location)}><Text style={styles.secondaryText}>Open in Google Maps</Text></TouchableOpacity>
                        </>
                      ) : null}
                    </View>
                  ))}
                  <Text style={[styles.sectionHeading, { marginTop: 18 }]}>Insurance Verification ({adminInsurances.length})</Text>
                  {adminInsurances.map((doc) => (
                    <View key={doc.load_id} style={styles.loadCard}>
                      <Text style={styles.loadRoute}>Policy • Order {doc.load_id.slice(0, 8).toUpperCase()}</Text>
                      <Text style={styles.loadMeta}>{doc.insurer_name} • {doc.policy_number}</Text>
                      <Text style={styles.loadMeta}>Invoice ₹{Number(doc.invoice_value).toLocaleString("en-IN")} • Insured ₹{Number(doc.insured_value).toLocaleString("en-IN")}</Text>
                      <Text style={styles.loadMeta}>Valid: {doc.policy_start_date} to {doc.policy_expiry_date} • Theft cover: {doc.theft_cover ? "Yes" : "No"}</Text>
                      <TouchableOpacity style={styles.secondaryButton} onPress={() => openPrivateDocument(doc.policy_document_path)}><Text style={styles.secondaryText}>Open Policy Document</Text></TouchableOpacity>
                      <View style={styles.loadActions}>
                        <TouchableOpacity style={styles.acceptButton} disabled={adminActionId === doc.load_id} onPress={() => reviewAdminItem("insurance", doc.load_id, "verify")}><Text style={styles.acceptText}>Verify</Text></TouchableOpacity>
                        <TouchableOpacity style={styles.rejectButton} disabled={adminActionId === doc.load_id} onPress={() => reviewAdminItem("insurance", doc.load_id, "reject")}><Text style={styles.rejectText}>Reject</Text></TouchableOpacity>
                      </View>
                    </View>
                  ))}
                  <Text style={[styles.sectionHeading, { marginTop: 18 }]}>Delivery Proof Review ({adminProofs.length})</Text>
                  {adminProofs.map((proof) => (
                    <View key={proof.load_id} style={styles.loadCard}>
                      <Text style={styles.loadRoute}>POD • Order {proof.load_id.slice(0, 8).toUpperCase()}</Text>
                      <Text style={styles.loadMeta}>Receiver: {proof.receiver_name} • {proof.receiver_mobile}</Text>
                      <Text style={styles.loadMeta}>Submitted: {new Date(proof.submitted_at).toLocaleString("en-IN")}</Text>
                      <TouchableOpacity style={styles.secondaryButton} onPress={() => openPrivateDocument(proof.delivery_photo_path)}><Text style={styles.secondaryText}>Open Delivery Photo</Text></TouchableOpacity>
                      {proof.receipt_document_path ? <TouchableOpacity style={styles.secondaryButton} onPress={() => openPrivateDocument(proof.receipt_document_path)}><Text style={styles.secondaryText}>Open Receipt</Text></TouchableOpacity> : null}
                      <View style={styles.loadActions}>
                        <TouchableOpacity style={styles.acceptButton} disabled={adminActionId === proof.load_id} onPress={() => reviewAdminItem("proof", proof.load_id, "verify")}><Text style={styles.acceptText}>Verify POD</Text></TouchableOpacity>
                        <TouchableOpacity style={styles.rejectButton} disabled={adminActionId === proof.load_id} onPress={() => reviewAdminItem("proof", proof.load_id, "reject")}><Text style={styles.rejectText}>Reject</Text></TouchableOpacity>
                      </View>
                    </View>
                  ))}
                  <Text style={[styles.sectionHeading, { marginTop: 18 }]}>Executive Access & Permissions ({adminExecutives.length})</Text>
                  {adminExecutives.length === 0 ? <Text style={styles.emptyState}>No Executive accounts are registered yet.</Text> : adminExecutives.map((executive) => {
                    const permissions = adminExecutivePermissions.find((item) => item.executive_id === executive.id);
                    const permissionOptions = [
                      ["can_manage_loads", "Manage Loads"],
                      ["can_manage_drivers", "Manage Drivers"],
                      ["can_verify_drivers", "Verify Drivers"],
                      ["can_manage_routes", "Manage Routes"],
                      ["can_manage_companies", "Manage Shippers"],
                      ["can_manage_rates", "Manage Rates"],
                      ["can_manage_payments", "Manage Payments"],
                      ["can_manage_invoices", "Manage Invoices"],
                    ] as const;
                    return (
                      <View key={executive.id} style={styles.loadCard}>
                        <Text style={styles.loadRoute}>{executive.full_name || "Executive"}</Text>
                        <Text style={styles.loadMeta}>Account: {executive.id.slice(0, 8).toUpperCase()}</Text>
                        {permissionOptions.map(([key, label]) => (
                          <TouchableOpacity key={key} style={styles.kycRow} disabled={adminActionId === executive.id} onPress={() => toggleExecutivePermission(executive.id, key, !(permissions?.[key] ?? false))}>
                            <Text style={styles.kycTitle}>{label}</Text>
                            <View style={[styles.kycStatus, permissions?.[key] ? styles.kycApproved : styles.kycPending]}>
                              <Text style={styles.kycStatusText}>{permissions?.[key] ? "ON" : "OFF"}</Text>
                            </View>
                          </TouchableOpacity>
                        ))}
                      </View>
                    );
                  })}
                  <Text style={[styles.sectionHeading, { marginTop: 18 }]}>Outgoing Payout Desk ({adminPayoutLoads.length})</Text>
                  {adminPayoutLoads.length === 0 ? <Text style={styles.emptyState}>No assigned orders are ready for payout processing.</Text> : adminPayoutLoads.map((load) => {
                    const companyPaid = adminIncomingPayments.filter((payment) => payment.load_id === load.id).reduce((sum, payment) => sum + Number(payment.amount), 0);
                    const outgoingPaid = adminOutgoingPayments.filter((payment) => payment.load_id === load.id).reduce((sum, payment) => sum + Number(payment.amount), 0);
                    const advanceRequired = Number(load.final_company_rate) * Number(load.company_advance_percent) / 100;
                    const proofVerified = adminVerifiedProofs.includes(load.id) && load.status === "delivered";
                    const payeeReady = !!load.assigned_to && !!load.payee_type && (load.payee_type !== "transporter" || !!load.assigned_transporter_vehicle_id);
                    const canAdvance = payeeReady && outgoingPaid === 0 && companyPaid >= advanceRequired;
                    const canFull = payeeReady && outgoingPaid === 0 && proofVerified;
                    const canBalance = payeeReady && outgoingPaid > 0 && proofVerified && outgoingPaid < Number(load.final_transporter_rate);
                    return (
                      <View key={load.id} style={styles.loadCard}>
                        <Text style={styles.loadRoute}>{load.pickup_city} → {load.drop_city}</Text>
                        <Text style={styles.loadMeta}>Payee: {(load.payee_type || "Not configured").toUpperCase()} • Order: {load.id.slice(0, 8).toUpperCase()}</Text>
                        <Text style={styles.loadMeta}>Shipper paid: ₹{companyPaid.toLocaleString("en-IN")} / advance required ₹{advanceRequired.toLocaleString("en-IN")}</Text>
                        <Text style={styles.loadMeta}>Final payout: ₹{Number(load.final_transporter_rate).toLocaleString("en-IN")} • Already paid: ₹{outgoingPaid.toLocaleString("en-IN")}</Text>
                        <Text style={styles.loadMeta}>Delivery proof: {proofVerified ? "VERIFIED" : "NOT VERIFIED"}</Text>
                        {canAdvance || canBalance || canFull ? (
                          <TouchableOpacity style={styles.acceptButton} onPress={() => openAdminPayoutForm(load)}>
                            <Text style={styles.acceptText}>{outgoingPaid > 0 ? "Record Balance Payout" : proofVerified ? "Record Full Payout" : "Record Advance Payout"}</Text>
                          </TouchableOpacity>
                        ) : (
                          <Text style={styles.emptyState}>{companyPaid < advanceRequired && outgoingPaid === 0 ? "Waiting for verified Shipper advance." : "Payout is blocked until the required advance / verified delivery proof is available."}</Text>
                        )}
                      </View>
                    );
                  })}
                  {selectedAdminPayoutLoadId ? (
                    <View style={styles.loadCard}>
                      <Text style={styles.sectionHeading}>Record Outgoing Payout</Text>
                      <Text style={styles.loadMeta}>Order: {selectedAdminPayoutLoadId.slice(0, 8).toUpperCase()} • Use only official HK LOADX bank / UPI transfer.</Text>
                      <Text style={styles.label}>PAYMENT STAGE</Text>
                      <View style={styles.loadActions}>
                        {adminOutgoingPayments.every((payment) => payment.load_id !== selectedAdminPayoutLoadId) ? (
                          <>
                            <TouchableOpacity style={styles.acceptButton} onPress={() => chooseAdminPayoutStage("advance")}><Text style={styles.acceptText}>Advance</Text></TouchableOpacity>
                            {adminVerifiedProofs.includes(selectedAdminPayoutLoadId) && adminPayoutLoads.find((load) => load.id === selectedAdminPayoutLoadId)?.status === "delivered" ? <TouchableOpacity style={styles.acceptButton} onPress={() => chooseAdminPayoutStage("full")}><Text style={styles.acceptText}>Full</Text></TouchableOpacity> : null}
                          </>
                        ) : adminVerifiedProofs.includes(selectedAdminPayoutLoadId) && adminPayoutLoads.find((load) => load.id === selectedAdminPayoutLoadId)?.status === "delivered" ? (
                          <TouchableOpacity style={styles.acceptButton} onPress={() => chooseAdminPayoutStage("balance")}><Text style={styles.acceptText}>Balance</Text></TouchableOpacity>
                        ) : null}
                      </View>
                      <Text style={styles.label}>AMOUNT (₹)</Text>
                      <TextInput style={styles.input} value={adminPayoutAmount} onChangeText={setAdminPayoutAmount} keyboardType="decimal-pad" placeholder="Payout amount" placeholderTextColor="#8290A3" />
                      <Text style={styles.label}>PAYMENT METHOD</Text>
                      <View style={styles.loadActions}>
                        <TouchableOpacity style={styles.acceptButton} onPress={() => setAdminPayoutMethod("bank_transfer")}><Text style={styles.acceptText}>{adminPayoutMethod === "bank_transfer" ? "✓ Bank Transfer" : "Bank Transfer"}</Text></TouchableOpacity>
                        <TouchableOpacity style={styles.acceptButton} onPress={() => setAdminPayoutMethod("upi")}><Text style={styles.acceptText}>{adminPayoutMethod === "upi" ? "✓ UPI" : "UPI"}</Text></TouchableOpacity>
                      </View>
                      <Text style={styles.label}>TRANSACTION REFERENCE</Text>
                      <TextInput style={styles.input} value={adminPayoutReference} onChangeText={setAdminPayoutReference} placeholder="UTR / UPI reference" placeholderTextColor="#8290A3" />
                      <Text style={styles.label}>ADMIN NOTE (OPTIONAL)</Text>
                      <TextInput style={styles.input} value={adminPayoutNote} onChangeText={setAdminPayoutNote} placeholder="Internal note" placeholderTextColor="#8290A3" />
                      <TouchableOpacity style={[styles.primaryButton, adminActionId === selectedAdminPayoutLoadId && styles.disabled]} onPress={submitAdminPayout} disabled={adminActionId === selectedAdminPayoutLoadId}>
                        {adminActionId === selectedAdminPayoutLoadId ? <ActivityIndicator color={NAVY} /> : <Text style={styles.primaryText}>RECORD PAYOUT</Text>}
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.rejectButton} onPress={() => setSelectedAdminPayoutLoadId(null)}><Text style={styles.rejectText}>Cancel</Text></TouchableOpacity>
                    </View>
                  ) : null}
                  <Text style={[styles.sectionHeading, { marginTop: 18 }]}>Shipper Payment Review ({adminPayments.length})</Text>
                  {adminPayments.map((payment) => (
                    <View key={payment.id} style={styles.loadCard}>
                      <Text style={styles.loadRoute}>₹{Number(payment.amount).toLocaleString("en-IN")} • {payment.payment_stage || "Payment"}</Text>
                      <Text style={styles.loadMeta}>Order: {payment.load_id.slice(0, 8).toUpperCase()} • {payment.payment_method || "Method not recorded"}</Text>
                      <Text style={styles.loadMeta}>Reference: {payment.transaction_reference || "—"}</Text>
                      {payment.receipt_document_path ? <TouchableOpacity style={styles.secondaryButton} onPress={() => openPrivateDocument(payment.receipt_document_path)}><Text style={styles.secondaryText}>Open Payment Receipt</Text></TouchableOpacity> : null}
                      <View style={styles.loadActions}>
                        <TouchableOpacity style={styles.acceptButton} disabled={adminActionId === payment.id} onPress={() => reviewAdminItem("payment", payment.id, "verify")}><Text style={styles.acceptText}>Verify Payment</Text></TouchableOpacity>
                        <TouchableOpacity style={styles.rejectButton} disabled={adminActionId === payment.id} onPress={() => reviewAdminItem("payment", payment.id, "reject")}><Text style={styles.rejectText}>Reject</Text></TouchableOpacity>
                      </View>
                    </View>
                  ))}
                  {!!message && <Text accessibilityRole="alert" style={styles.inlineMessage}>{message}</Text>}
                </View>
              ) : role === "company" ? (
                <View style={styles.driverSection}>
                  <View style={styles.sectionHeadingRow}>
                    <Text style={styles.sectionHeading}>Shipper Load Desk</Text>
                    <TouchableOpacity onPress={loadCompanyWorkspace} disabled={companyLoading}>
                      <Text style={styles.refreshText}>{companyLoading ? "Loading..." : "Refresh"}</Text>
                    </TouchableOpacity>
                  </View>
                  {companyProfile ? (
                    <View style={styles.loadCard}>
                      <Text style={styles.loadRoute}>{companyProfile.company_name}</Text>
                      <Text style={styles.loadMeta}>Verification: {companyProfile.verification_status.toUpperCase()}</Text>
                      <Text style={styles.loadMeta}>Account: {companyProfile.account_status.toUpperCase()}</Text>
                    </View>
                  ) : null}
                  <Text style={styles.sectionHeading}>Shipper KYC Documents</Text>
                  {([
                    ["company_pan", "Business PAN"],
                    ["gst_certificate", "GST Certificate"],
                    ["business_registration", "Business Registration / Udyam"],
                    ["address_proof", "Business Address Proof"],
                    ["owner_identity", "Owner Identity Proof"],
                  ] as const).filter(([kind]) => kind !== "gst_certificate" || !!companyProfile?.gstin).map(([kind, label]) => {
                    const latest = companyKycDocs.find((doc) => doc.document_type === kind);
                    return (
                      <View key={kind} style={styles.kycRow}>
                        <View style={styles.kycCopy}>
                          <Text style={styles.kycTitle}>{label}</Text>
                          <Text style={styles.loadMeta}>{latest?.verification_status.toUpperCase() || "NOT SUBMITTED"}</Text>
                          {latest?.rejection_reason ? <Text style={styles.kycRejected}>Reason: {latest.rejection_reason}</Text> : null}
                          {!latest || latest.verification_status === "rejected" ? (
                            <TouchableOpacity style={styles.secondaryButton} onPress={() => uploadCompanyKycDocument(kind)} disabled={companyKycUploading === kind}>
                              <Text style={styles.secondaryText}>{companyKycUploading === kind ? "Uploading..." : latest ? "Re-upload Document" : "Upload Document"}</Text>
                            </TouchableOpacity>
                          ) : null}
                        </View>
                        <View style={[styles.kycStatus, latest?.verification_status === "approved" ? styles.kycApproved : latest?.verification_status === "rejected" ? styles.kycRejectedPill : styles.kycPending]}>
                          <Text style={styles.kycStatusText}>{latest?.verification_status === "approved" ? "Verified" : latest?.verification_status === "rejected" ? "Re-upload" : latest ? "In review" : "Required"}</Text>
                        </View>
                      </View>
                    );
                  })}
                  {companyProfile && (companyProfile.verification_status !== "approved" || companyProfile.account_status !== "active") ? (
                    <Text style={styles.emptyState}>Your Shipper account is awaiting Admin approval and activation. You can view existing requests, but new load requests are available after approval.</Text>
                  ) : null}
                  {companyProfile?.verification_status === "approved" && companyProfile.account_status === "active" ? (
                    <View style={styles.loadCard}>
                      <Text style={styles.sectionHeading}>Request a Load</Text>
                      <Text style={styles.label}>PICKUP CITY</Text>
                      <TextInput style={styles.input} value={pickupCity} onChangeText={setPickupCity} placeholder="e.g. Pune" placeholderTextColor="#8290A3" />
                      <Text style={styles.label}>DELIVERY CITY</Text>
                      <TextInput style={styles.input} value={dropCity} onChangeText={setDropCity} placeholder="e.g. Mumbai" placeholderTextColor="#8290A3" />
                      <Text style={styles.label}>MATERIAL / GOODS</Text>
                      <TextInput style={styles.input} value={materialType} onChangeText={setMaterialType} placeholder="e.g. Industrial goods" placeholderTextColor="#8290A3" />
                      <Text style={styles.label}>TRUCK TYPE</Text>
                      <TextInput style={styles.input} value={truckType} onChangeText={setTruckType} placeholder="e.g. 32 ft container" placeholderTextColor="#8290A3" />
                      <Text style={styles.label}>WEIGHT</Text>
                      <TextInput style={styles.input} value={loadWeight} onChangeText={setLoadWeight} placeholder="e.g. 10 MT" placeholderTextColor="#8290A3" />
                      <Text style={styles.label}>PICKUP DATE (YYYY-MM-DD)</Text>
                      <TextInput style={styles.input} value={pickupDate} onChangeText={setPickupDate} placeholder="2027-01-15" placeholderTextColor="#8290A3" />
                      <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
                        <TouchableOpacity style={[styles.primaryButton, { flex: 1, marginTop: 0 }, companySubmitting && styles.disabled]} onPress={submitCompanyLoad} disabled={companySubmitting}>
                          {companySubmitting ? <ActivityIndicator color={NAVY} /> : <Text style={styles.primaryText}>SUBMIT LOAD REQUEST</Text>}
                        </TouchableOpacity>
                        <View style={{ flex: 1 }}><ConnectLoadWhatsApp /></View>
                      </View>
                      {companyWhatsappMessage ? <TouchableOpacity style={[styles.primaryButton, { backgroundColor: "#167C45", marginTop: 10 }]} onPress={() => Linking.openURL(`https://wa.me/918830599625?text=${encodeURIComponent(companyWhatsappMessage)}`)}><Text style={styles.primaryText}>CHAT WITH HK LOADX ON WHATSAPP</Text></TouchableOpacity> : null}
                      <Text style={styles.note}>No driver or transporter contact details are shown. HK LOADX Admin manages quotation and dispatch.</Text>
                    </View>
                  ) : null}
                  <ConnectLoadWhatsApp />
                  <Text style={[styles.sectionHeading, { marginTop: 16 }]}>My Transport Requests ({companyLoads.length})</Text>
                  {companyLoading && companyLoads.length === 0 ? <ActivityIndicator color={GOLD} style={{ marginVertical: 20 }} /> : companyLoads.length === 0 ? (
                    <Text style={styles.emptyState}>No transport requests yet. Submit your first load request above.</Text>
                  ) : companyLoads.map((load) => (
                    <View key={load.id} style={styles.loadCard}>
                      <Text style={styles.loadRoute}>{load.pickup_city} → {load.drop_city}</Text>
                      <Text style={styles.loadMeta}>{[load.material_type, load.truck_type, load.weight].filter(Boolean).join(" • ") || "Load details"}</Text>
                      <Text style={styles.loadMeta}>Pickup: {load.pickup_date || "To be confirmed"}</Text>
                      <Text style={styles.loadStatus}>{load.status.replaceAll("_", " ").toUpperCase()}</Text>
                      {load.rate_negotiation_status === "agreed" && Number(load.final_company_rate) > 0 ? (
                        <Text style={styles.loadMeta}>Confirmed quote: ₹{Number(load.final_company_rate).toLocaleString("en-IN")}</Text>
                      ) : null}
                      {["quoted", "admin_countered"].includes(load.rate_negotiation_status || "") && Number(load.company_rate) > 0 ? (
                        <View style={{ marginTop: 12 }}>
                          <Text style={styles.loadMeta}>HK LOADX Quote: ₹{Number(load.company_rate).toLocaleString("en-IN")}</Text>
                          {load.negotiation_rounds < 3 ? (
                            <>
                              <Text style={styles.label}>YOUR COUNTER OFFER (OPTIONAL)</Text>
                              <TextInput style={styles.input} value={companyOfferRate} onChangeText={setCompanyOfferRate} placeholder="Enter amount in ₹" placeholderTextColor="#8290A3" keyboardType="decimal-pad" />
                            </>
                          ) : <Text style={styles.loadMeta}>Maximum counter-offer rounds reached. Accept or reject the quote.</Text>}
                          <View style={styles.loadActions}>
                            <TouchableOpacity style={styles.acceptButton} disabled={companyRateActionId === load.id} onPress={() => respondToCompanyQuote(load.id, "accept")}>
                              <Text style={styles.acceptText}>{companyRateActionId === load.id ? "Please wait..." : "Accept Quote"}</Text>
                            </TouchableOpacity>
                            {load.negotiation_rounds < 3 ? (
                              <TouchableOpacity style={styles.acceptButton} disabled={companyRateActionId === load.id} onPress={() => respondToCompanyQuote(load.id, "offer")}>
                                <Text style={styles.acceptText}>Send Offer</Text>
                              </TouchableOpacity>
                            ) : null}
                          </View>
                          <TouchableOpacity style={styles.rejectButton} disabled={companyRateActionId === load.id} onPress={() => respondToCompanyQuote(load.id, "reject")}>
                            <Text style={styles.rejectText}>Reject Quote</Text>
                          </TouchableOpacity>
                        </View>
                      ) : null}
                      <Text style={styles.loadMeta}>{load.rate_negotiation_status === "agreed" ? "Quote accepted" : load.rate_negotiation_status === "company_offered" ? "Counter-offer sent to HK LOADX" : "Quote / review pending"}</Text>
                      <Text style={styles.loadMeta}>Insurance: {(companyInsuranceDocs.find((doc) => doc.load_id === load.id)?.verification_status || "not submitted").replaceAll("_", " ").toUpperCase()}</Text>
                      {Number(load.final_company_rate) > 0 ? (
                        companyPayments.some((payment) => payment.load_id === load.id && payment.status === "pending") ? (
                          <Text style={styles.loadMeta}>Payment receipt submitted • Awaiting Admin verification</Text>
                        ) : companyPayments.filter((payment) => payment.load_id === load.id && payment.status === "paid").reduce((sum, payment) => sum + Number(payment.amount), 0) >= Number(load.final_company_rate) ? (
                          <Text style={styles.loadMeta}>Shipper payment completed</Text>
                        ) : companyPayments.filter((payment) => payment.load_id === load.id && payment.status === "paid").reduce((sum, payment) => sum + Number(payment.amount), 0) > 0 && !companyDeliveryProofs.some((proof) => proof.load_id === load.id) ? (
                          <Text style={styles.loadMeta}>Advance recorded • Balance becomes available after verified delivery proof</Text>
                        ) : (
                          <TouchableOpacity style={styles.secondaryButton} onPress={() => openCompanyPaymentForm(load)}>
                            <Text style={styles.secondaryText}>Submit Payment / Receipt</Text>
                          </TouchableOpacity>
                        )
                      ) : null}
                      {companyInsuranceDocs.find((doc) => doc.load_id === load.id)?.admin_note ? <Text style={styles.kycRejected}>Admin note: {companyInsuranceDocs.find((doc) => doc.load_id === load.id)?.admin_note}</Text> : null}
                      {!["pending", "verified"].includes(companyInsuranceDocs.find((doc) => doc.load_id === load.id)?.verification_status || "") ? (
                        <TouchableOpacity style={styles.secondaryButton} onPress={() => setSelectedInsuranceLoadId(load.id)}>
                          <Text style={styles.secondaryText}>{companyInsuranceDocs.find((doc) => doc.load_id === load.id)?.verification_status === "rejected" ? "Resubmit Insurance" : "Upload Insurance"}</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  ))}
                  {selectedInsuranceLoadId ? (
                    <View style={styles.loadCard}>
                      <Text style={styles.sectionHeading}>Goods-in-Transit / Marine Cargo Insurance</Text>
                      <Text style={styles.loadMeta}>Order: {selectedInsuranceLoadId.slice(0, 8).toUpperCase()} • Invoice value and insured value must match.</Text>
                      <Text style={styles.label}>INSURER NAME</Text>
                      <TextInput style={styles.input} value={insuranceInsurer} onChangeText={setInsuranceInsurer} placeholder="Insurance company" placeholderTextColor="#8290A3" />
                      <Text style={styles.label}>POLICY NUMBER</Text>
                      <TextInput style={styles.input} value={insurancePolicyNumber} onChangeText={setInsurancePolicyNumber} placeholder="Policy number" placeholderTextColor="#8290A3" />
                      <Text style={styles.label}>INVOICE VALUE (₹)</Text>
                      <TextInput style={styles.input} value={insuranceInvoiceValue} onChangeText={setInsuranceInvoiceValue} placeholder="Enter invoice value" placeholderTextColor="#8290A3" keyboardType="decimal-pad" />
                      <Text style={styles.label}>INSURED VALUE (₹)</Text>
                      <TextInput style={styles.input} value={insuranceInsuredValue} onChangeText={setInsuranceInsuredValue} placeholder="Must match invoice value" placeholderTextColor="#8290A3" keyboardType="decimal-pad" />
                      <Text style={styles.label}>POLICY START DATE (YYYY-MM-DD)</Text>
                      <TextInput style={styles.input} value={insuranceStartDate} onChangeText={setInsuranceStartDate} placeholder="2027-01-01" placeholderTextColor="#8290A3" />
                      <Text style={styles.label}>POLICY EXPIRY DATE (YYYY-MM-DD)</Text>
                      <TextInput style={styles.input} value={insuranceExpiryDate} onChangeText={setInsuranceExpiryDate} placeholder="2027-12-31" placeholderTextColor="#8290A3" />
                      <TouchableOpacity style={styles.secondaryButton} onPress={() => setInsuranceTheftCover((value) => !value)}>
                        <Text style={styles.secondaryText}>Theft cover: {insuranceTheftCover ? "YES" : "NO"} • Tap to change</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.secondaryButton} onPress={pickCompanyInsuranceFile} disabled={insuranceSubmitting}>
                        <Text style={styles.secondaryText}>{insuranceFile ? insuranceFile.name : "Choose Policy PDF / JPG / PNG (max 10 MB)"}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.primaryButton, insuranceSubmitting && styles.disabled]} onPress={submitCompanyInsurance} disabled={insuranceSubmitting}>
                        {insuranceSubmitting ? <ActivityIndicator color={NAVY} /> : <Text style={styles.primaryText}>SUBMIT INSURANCE FOR REVIEW</Text>}
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.rejectButton} onPress={() => setSelectedInsuranceLoadId(null)}><Text style={styles.rejectText}>Cancel</Text></TouchableOpacity>
                    </View>
                  ) : null}
                  {selectedPaymentLoadId ? (
                    <View style={styles.loadCard}>
                      <Text style={styles.sectionHeading}>Submit Shipper Payment</Text>
                      <Text style={styles.loadMeta}>Order: {selectedPaymentLoadId.slice(0, 8).toUpperCase()} • Only HK LOADX official bank / UPI payment is accepted.</Text>
                      <Text style={styles.label}>PAYMENT STAGE</Text>
                      <View style={styles.loadActions}>
                        <TouchableOpacity style={styles.acceptButton} onPress={() => chooseCompanyPaymentStage("advance")}><Text style={styles.acceptText}>Advance</Text></TouchableOpacity>
                        {companyPayments.every((payment) => payment.load_id !== selectedPaymentLoadId || payment.status !== "paid") ? (
                          <TouchableOpacity style={styles.acceptButton} onPress={() => chooseCompanyPaymentStage("full")}><Text style={styles.acceptText}>Full</Text></TouchableOpacity>
                        ) : null}
                        {companyDeliveryProofs.some((proof) => proof.load_id === selectedPaymentLoadId) ? (
                          <TouchableOpacity style={styles.acceptButton} onPress={() => chooseCompanyPaymentStage("balance")}><Text style={styles.acceptText}>Balance</Text></TouchableOpacity>
                        ) : null}
                      </View>
                      <Text style={styles.label}>AMOUNT (₹)</Text>
                      <TextInput style={styles.input} value={companyPaymentAmount} onChangeText={setCompanyPaymentAmount} keyboardType="decimal-pad" placeholder="Payment amount" placeholderTextColor="#8290A3" />
                      <Text style={styles.label}>PAYMENT METHOD</Text>
                      <View style={styles.loadActions}>
                        <TouchableOpacity style={styles.acceptButton} onPress={() => setCompanyPaymentMethod("upi")}><Text style={styles.acceptText}>{companyPaymentMethod === "upi" ? "✓ UPI" : "UPI"}</Text></TouchableOpacity>
                        <TouchableOpacity style={styles.acceptButton} onPress={() => setCompanyPaymentMethod("bank_transfer")}><Text style={styles.acceptText}>{companyPaymentMethod === "bank_transfer" ? "✓ Bank Transfer" : "Bank Transfer"}</Text></TouchableOpacity>
                      </View>
                      <Text style={styles.label}>TRANSACTION REFERENCE</Text>
                      <TextInput style={styles.input} value={companyPaymentReference} onChangeText={setCompanyPaymentReference} placeholder="UTR / UPI reference" placeholderTextColor="#8290A3" />
                      <TouchableOpacity style={styles.secondaryButton} onPress={pickCompanyPaymentReceipt} disabled={companyPaymentSubmitting}>
                        <Text style={styles.secondaryText}>{companyPaymentReceipt ? companyPaymentReceipt.name : "Attach Payment Receipt PDF / JPG / PNG (max 10 MB)"}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.primaryButton, companyPaymentSubmitting && styles.disabled]} onPress={submitCompanyPayment} disabled={companyPaymentSubmitting}>
                        {companyPaymentSubmitting ? <ActivityIndicator color={NAVY} /> : <Text style={styles.primaryText}>SUBMIT PAYMENT FOR VERIFICATION</Text>}
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.rejectButton} onPress={() => setSelectedPaymentLoadId(null)}><Text style={styles.rejectText}>Cancel</Text></TouchableOpacity>
                    </View>
                  ) : null}
                  <Text style={[styles.sectionHeading, { marginTop: 16 }]}>Live Trip Tracking ({companyLiveLocations.length})</Text>
                  {companyLiveLocations.length === 0 ? <Text style={styles.emptyState}>No active trips for your Shipper orders.</Text> : companyLiveLocations.map((location) => (
                    <View key={location.trip_id} style={styles.loadCard}>
                      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <Text style={styles.loadRoute}>{location.pickup_city} → {location.drop_city}</Text>
                        <Text style={{ color: location.location_status === "live" ? "#35D39A" : "#F4B860", fontSize: 10, fontWeight: "800" }}>{location.location_status === "live" ? "● LIVE" : location.location_status === "stale" ? "GPS STALE" : "WAITING FOR GPS"}</Text>
                      </View>
                      <Text style={styles.loadMeta}>Order: {location.load_id.slice(0, 8).toUpperCase()} • {location.trip_status.replaceAll("_", " ").toUpperCase()}</Text>
                      <Text style={styles.loadMeta}>Last GPS: {location.location_captured_at ? new Date(location.location_captured_at).toLocaleTimeString("en-IN") : "Waiting for first GPS fix"}{location.accuracy_m !== null ? " • Accuracy ±" + Math.round(Number(location.accuracy_m)) + " m" : ""}</Text>
                      {location.speed_mps !== null ? <Text style={styles.loadMeta}>Recorded speed: {Math.round(Number(location.speed_mps) * 3.6)} km/h</Text> : null}
                      {location.latitude !== null && location.longitude !== null ? (
                        <>
                          <TouchableOpacity style={styles.secondaryButton} onPress={() => setExpandedCompanyTripMapId((current) => current === location.trip_id ? null : location.trip_id)}>
                            <Text style={styles.secondaryText}>{expandedCompanyTripMapId === location.trip_id ? "Hide Live Location" : "View Live Location"}</Text>
                          </TouchableOpacity>
                          {expandedCompanyTripMapId === location.trip_id ? (
                            <LiveTripMap latitude={location.latitude} longitude={location.longitude} title="HK LOADX vehicle location" subtitle={location.pickup_city + " to " + location.drop_city} />
                          ) : null}
                          <TouchableOpacity style={styles.secondaryButton} onPress={() => openTripMap(location)}><Text style={styles.secondaryText}>Open in Google Maps</Text></TouchableOpacity>
                        </>
                      ) : null}
                    </View>
                  ))}
                  <Text style={[styles.sectionHeading, { marginTop: 16 }]}>Payment History ({companyPayments.length})</Text>
                  {companyPayments.length === 0 ? <Text style={styles.emptyState}>No Shipper payments recorded yet.</Text> : companyPayments.map((payment) => (
                    <View key={payment.id} style={styles.loadCard}>
                      <Text style={styles.loadRoute}>₹{Number(payment.amount).toLocaleString("en-IN")} • {(payment.payment_stage || "payment").toUpperCase()}</Text>
                      <Text style={styles.loadMeta}>Status: {payment.status.toUpperCase()} • {payment.payment_method || "Method not recorded"}</Text>
                      <Text style={styles.loadMeta}>Reference: {payment.transaction_reference || "—"}</Text>
                      <Text style={styles.loadMeta}>Submitted: {new Date(payment.created_at).toLocaleDateString("en-IN")}</Text>
                      {payment.admin_note ? <Text style={styles.kycRejected}>Admin note: {payment.admin_note}</Text> : null}
                    </View>
                  ))}
                  <Text style={[styles.sectionHeading, { marginTop: 16 }]}>Invoices ({companyInvoices.length})</Text>
                  {companyInvoices.length === 0 ? <Text style={styles.emptyState}>No invoices issued yet.</Text> : companyInvoices.map((invoice) => (
                    <View key={invoice.invoice_id} style={styles.loadCard}>
                      <Text style={styles.loadRoute}>{invoice.invoice_number}</Text>
                      <Text style={styles.loadMeta}>{invoice.invoice_type.replaceAll("_", " ").toUpperCase()} • {invoice.status.toUpperCase()}</Text>
                      <Text style={styles.loadMeta}>Total: ₹{Number(invoice.total_amount).toLocaleString("en-IN")} (Tax: ₹{Number(invoice.gst_amount).toLocaleString("en-IN")})</Text>
                      <Text style={styles.loadMeta}>Issued: {new Date(invoice.created_at).toLocaleDateString("en-IN")}</Text>
                    </View>
                  ))}
                  {!!message && <Text accessibilityRole="alert" style={styles.inlineMessage}>{message}</Text>}
                </View>
              ) : role === "transporter" ? (
                <View style={styles.driverSection}>
                  <View style={styles.sectionHeadingRow}>
                    <Text style={styles.sectionHeading}>My Transporter Fleet</Text>
                    <TouchableOpacity onPress={loadTransporterWorkspace} disabled={fleetLoading}>
                      <Text style={styles.refreshText}>{fleetLoading ? "Loading..." : "Refresh"}</Text>
                    </TouchableOpacity>
                  </View>
                  {fleetLoading && !transporterProfile ? <ActivityIndicator color={GOLD} style={{ marginVertical: 22 }} /> : null}
                  {transporterProfile ? (
                    <View style={styles.loadCard}>
                      <Text style={styles.loadRoute}>{transporterProfile.business_name}</Text>
                      <Text style={styles.loadMeta}>Verification: {transporterProfile.verification_status.toUpperCase()}</Text>
                      <Text style={styles.loadMeta}>Account: {transporterProfile.account_status.toUpperCase()}</Text>
                    </View>
                  ) : null}
                  {transporterProfile && (transporterProfile.verification_status !== "approved" || transporterProfile.account_status !== "active") ? (
                    <>
                    <Text style={styles.emptyState}>Your Transporter account is awaiting Admin approval and activation. Complete and keep your business KYC documents ready below. Fleet and orders will appear after approval.</Text>
                    <Text style={[styles.sectionHeading, { marginTop: 14 }]}>Business KYC Checklist</Text>
                    {([
                      ["business_pan", "Business PAN"],
                      ["gst_certificate", "GST Certificate (if registered)"],
                      ["business_registration", "Business Registration / Udyam"],
                      ["address_proof", "Business Address Proof"],
                      ["owner_identity", "Owner Identity Proof"],
                    ] as const).filter(([kind]) => kind !== "gst_certificate" || !!transporterProfile?.gstin).map(([kind, label]) => {
                      const latest = transporterKycDocuments.find((doc) => doc.vehicle_id === null && doc.document_type === kind);
                      return (
                        <View key={kind} style={styles.kycRow}>
                          <View style={styles.kycCopy}>
                            <Text style={styles.kycTitle}>{label}</Text>
                            <Text style={styles.loadMeta}>{latest?.verification_status.toUpperCase() ?? "NOT SUBMITTED"}</Text>
                            {latest?.rejection_reason ? <Text style={styles.kycRejected}>Reason: {latest.rejection_reason}</Text> : null}
                            {!latest || latest.verification_status === "rejected" ? <TouchableOpacity style={styles.secondaryButton} onPress={() => uploadTransporterKycDocument(kind)} disabled={transporterKycUploading === kind}><Text style={styles.secondaryText}>{transporterKycUploading === kind ? "Uploading..." : latest ? "Re-upload Document" : "Upload Document"}</Text></TouchableOpacity> : null}
                          </View>
                          <View style={[styles.kycStatus, latest?.verification_status === "approved" ? styles.kycApproved : latest?.verification_status === "rejected" ? styles.kycRejectedPill : styles.kycPending]}>
                            <Text style={styles.kycStatusText}>{latest?.verification_status === "approved" ? "Verified" : latest?.verification_status === "rejected" ? "Re-upload" : latest ? "In review" : "Required"}</Text>
                          </View>
                        </View>
                      );
                    })}
                    </>
                  ) : null}
                  {transporterProfile?.verification_status === "approved" && transporterProfile.account_status === "active" ? (
                    <>
                      <Text style={styles.sectionHeading}>KYC & Document Centre</Text>
                      <Text style={styles.emptyState}>Track business and fleet document verification. Documents are private and visible only to your account and authorised HK LOADX Admins.</Text>
                      {([
                        ["business_pan", "Business PAN"],
                        ["gst_certificate", "GST Certificate (if registered)"],
                        ["business_registration", "Business Registration / Udyam"],
                        ["address_proof", "Business Address Proof"],
                        ["owner_identity", "Owner Identity Proof"],
                      ] as const).filter(([kind]) => kind !== "gst_certificate" || !!transporterProfile?.gstin).map(([kind, label]) => {
                        const latest = transporterKycDocuments.find((doc) => doc.vehicle_id === null && doc.document_type === kind);
                        return (
                          <View key={kind} style={styles.kycRow}>
                            <View style={styles.kycCopy}>
                              <Text style={styles.kycTitle}>{label}</Text>
                              <Text style={styles.loadMeta}>{latest ? latest.verification_status.toUpperCase() : "NOT SUBMITTED"}</Text>
                              {latest?.rejection_reason ? <Text style={styles.kycRejected}>Reason: {latest.rejection_reason}</Text> : null}
                            {!latest || latest.verification_status === "rejected" ? <TouchableOpacity style={styles.secondaryButton} onPress={() => uploadTransporterKycDocument(kind)} disabled={transporterKycUploading === kind}><Text style={styles.secondaryText}>{transporterKycUploading === kind ? "Uploading..." : latest ? "Re-upload Document" : "Upload Document"}</Text></TouchableOpacity> : null}
                            </View>
                            <View style={[styles.kycStatus, latest?.verification_status === "approved" ? styles.kycApproved : latest?.verification_status === "rejected" ? styles.kycRejectedPill : styles.kycPending]}>
                              <Text style={styles.kycStatusText}>{latest?.verification_status === "approved" ? "Verified" : latest?.verification_status === "rejected" ? "Re-upload" : latest ? "In review" : "Required"}</Text>
                            </View>
                          </View>
                        );
                      })}
                      <Text style={[styles.sectionHeading, { marginTop: 14 }]}>Vehicle Documents</Text>
                      <Text style={styles.label}>VEHICLE INSURANCE / PERMIT / FITNESS EXPIRY (YYYY-MM-DD)</Text>
                      <TextInput style={styles.input} value={transporterKycExpiry} onChangeText={setTransporterKycExpiry} placeholder="2027-12-31" placeholderTextColor="#8290A3" />
                      {fleetVehicles.length === 0 ? <Text style={styles.emptyState}>Add a vehicle first to see its RC, Insurance, Permit and Fitness checklist.</Text> : fleetVehicles.map((vehicle) => (
                        <View key={vehicle.id} style={styles.loadCard}>
                          <Text style={styles.loadRoute}>{vehicle.registration_number}</Text>
                          {([
                            ["vehicle_rc", "RC"],
                            ["vehicle_insurance", "Insurance"],
                            ["vehicle_permit", "Permit"],
                            ["vehicle_fitness", "Fitness Certificate"],
                          ] as const).map(([kind, label]) => {
                            const latest = transporterKycDocuments.find((doc) => doc.vehicle_id === vehicle.id && doc.document_type === kind);
                            const expired = !!latest?.expires_on && isExpiryDatePast(latest.expires_on);
                            return (
                              <View key={kind} style={styles.kycRow}>
                                <View style={styles.kycCopy}>
                                  <Text style={styles.kycTitle}>{label}</Text>
                                  <Text style={styles.loadMeta}>{latest?.expires_on ? "Valid until " + latest.expires_on : latest ? latest.verification_status.toUpperCase() : "Not submitted"}</Text>
                                  {!latest || latest.verification_status === "rejected" || expired ? (
                                    <TouchableOpacity style={styles.secondaryButton} onPress={() => uploadTransporterKycDocument(kind, vehicle.id)} disabled={transporterKycUploading === kind + ":" + vehicle.id}>
                                      <Text style={styles.secondaryText}>{transporterKycUploading === kind + ":" + vehicle.id ? "Uploading..." : latest ? "Re-upload" : "Upload Document"}</Text>
                                    </TouchableOpacity>
                                  ) : null}
                                </View>
                                <View style={[styles.kycStatus, latest?.verification_status === "approved" && !expired ? styles.kycApproved : expired || latest?.verification_status === "rejected" ? styles.kycRejectedPill : styles.kycPending]}>
                                  <Text style={styles.kycStatusText}>{expired ? "Expired" : latest?.verification_status === "approved" ? "Verified" : latest?.verification_status === "rejected" ? "Re-upload" : latest ? "In review" : "Required"}</Text>
                                </View>
                              </View>
                            );
                          })}
                        </View>
                      ))}
                      <View style={styles.loadCard}>
                        <Text style={styles.sectionHeading}>Register a Vehicle</Text>
                        <Text style={styles.label}>VEHICLE TYPE</Text>
                        <TextInput style={styles.input} value={vehicleTypeInput} onChangeText={setVehicleTypeInput} placeholder="e.g. 32 ft container" placeholderTextColor="#8290A3" />
                        <Text style={styles.label}>REGISTRATION NUMBER</Text>
                        <TextInput style={styles.input} value={vehicleRegistrationInput} onChangeText={setVehicleRegistrationInput} placeholder="MH12AB1234" placeholderTextColor="#8290A3" autoCapitalize="characters" />
                        <Text style={styles.label}>CAPACITY (TONNES)</Text>
                        <TextInput style={styles.input} value={vehicleCapacityInput} onChangeText={setVehicleCapacityInput} placeholder="e.g. 15" placeholderTextColor="#8290A3" keyboardType="decimal-pad" />
                        <TouchableOpacity style={styles.secondaryButton} onPress={() => pickVehicleFile("rc")} disabled={vehicleSubmitting}>
                          <Text style={styles.secondaryText}>{vehicleRcFile ? vehicleRcFile.name : "Choose RC Document (PDF / JPG / PNG)"}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.secondaryButton} onPress={() => pickVehicleFile("photo")} disabled={vehicleSubmitting}>
                          <Text style={styles.secondaryText}>{vehiclePhotoFile ? vehiclePhotoFile.name : "Choose Vehicle Photo (JPG / PNG / WEBP)"}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.primaryButton, vehicleSubmitting && styles.disabled]} onPress={submitTransporterVehicle} disabled={vehicleSubmitting}>
                          {vehicleSubmitting ? <ActivityIndicator color={NAVY} /> : <Text style={styles.primaryText}>SUBMIT VEHICLE FOR VERIFICATION</Text>}
                        </TouchableOpacity>
                      </View>
                      <View style={styles.loadCard}>
                        <Text style={styles.sectionHeading}>Invite a Driver to My Fleet</Text>
                        <Text style={styles.loadMeta}>The Driver registers using the invited email, confirms it, then completes independent KYC. Only your fleet can see this invitation.</Text>
                        <Text style={styles.label}>DRIVER FULL NAME</Text>
                        <TextInput style={styles.input} value={inviteFullName} onChangeText={setInviteFullName} placeholder="Driver full name" placeholderTextColor="#8290A3" />
                        <Text style={styles.label}>DRIVER EMAIL</Text>
                        <TextInput style={styles.input} value={inviteEmail} onChangeText={setInviteEmail} placeholder="driver@email.com" placeholderTextColor="#8290A3" keyboardType="email-address" autoCapitalize="none" />
                        <Text style={styles.label}>10-DIGIT MOBILE</Text>
                        <TextInput style={styles.input} value={invitePhone} onChangeText={setInvitePhone} placeholder="Mobile number" placeholderTextColor="#8290A3" keyboardType="phone-pad" maxLength={10} />
                        <Text style={styles.label}>DRIVING LICENCE NUMBER</Text>
                        <TextInput style={styles.input} value={inviteLicence} onChangeText={setInviteLicence} placeholder="Licence number" placeholderTextColor="#8290A3" autoCapitalize="characters" />
                        <TouchableOpacity style={[styles.primaryButton, inviteSubmitting && styles.disabled]} onPress={createTransporterDriverInvite} disabled={inviteSubmitting}>
                          {inviteSubmitting ? <ActivityIndicator color={NAVY} /> : <Text style={styles.primaryText}>CREATE DRIVER INVITATION</Text>}
                        </TouchableOpacity>
                        {newDriverInviteUrl ? (
                          <>
                            <Text selectable style={styles.loadMeta}>{newDriverInviteUrl}</Text>
                            <TouchableOpacity style={styles.secondaryButton} onPress={shareTransporterDriverInvite}><Text style={styles.secondaryText}>Share Invitation Link</Text></TouchableOpacity>
                          </>
                        ) : null}
                      </View>
                      <Text style={styles.sectionHeading}>Driver Invitations ({transporterInvites.length})</Text>
                      {transporterInvites.length === 0 ? <Text style={styles.emptyState}>No Driver invitations created yet.</Text> : transporterInvites.map((invite) => (
                        <View key={invite.id} style={styles.loadCard}>
                          <Text style={styles.loadRoute}>{invite.full_name}</Text>
                          <Text style={styles.loadMeta}>{invite.email} • {invite.phone}</Text>
                          <Text style={styles.loadMeta}>Licence: {invite.licence_number} • {invite.invite_status.toUpperCase()}</Text>
                          <Text style={styles.loadMeta}>Expires: {new Date(invite.expires_at).toLocaleDateString("en-IN")}</Text>
                        </View>
                      ))}
                      <Text style={styles.sectionHeading}>My Drivers ({fleetDrivers.length})</Text>
                      {fleetDrivers.length === 0 ? <Text style={styles.emptyState}>No Drivers are linked to your fleet yet. Driver invitations are managed through the approved onboarding flow.</Text> : fleetDrivers.map((driver) => (
                        <TouchableOpacity key={driver.id} style={[styles.loadCard, selectedFleetDriver === driver.id && styles.selectedFleetCard]} disabled={driver.verification_status !== "approved" || driver.account_status !== "active" || !driver.availability}
                          onPress={() => setSelectedFleetDriver(driver.id)}>
                          <Text style={styles.loadRoute}>{driver.licence_number || "Fleet Driver"}</Text>
                          <Text style={styles.loadMeta}>Status: {driver.verification_status} • {driver.account_status}</Text>
                          <Text style={styles.loadMeta}>Availability: {driver.availability ? "Available" : "Not available"}</Text>
                          {selectedFleetDriver === driver.id ? <Text style={styles.selectedText}>SELECTED DRIVER</Text> : null}
                        </TouchableOpacity>
                      ))}
                      <Text style={[styles.sectionHeading, { marginTop: 14 }]}>My Vehicles ({fleetVehicles.length})</Text>
                      {fleetVehicles.length === 0 ? <Text style={styles.emptyState}>No vehicles registered in your fleet yet.</Text> : fleetVehicles.map((vehicle) => (
                        <TouchableOpacity key={vehicle.id} style={[styles.loadCard, selectedFleetVehicle === vehicle.id && styles.selectedFleetCard]} disabled={vehicle.verification_status !== "approved" || !vehicle.availability}
                          onPress={() => setSelectedFleetVehicle(vehicle.id)}>
                          <Text style={styles.loadRoute}>{vehicle.registration_number}</Text>
                          <Text style={styles.loadMeta}>{vehicle.vehicle_type} • Capacity: {vehicle.capacity_tonnes ?? "—"} tonnes</Text>
                          <Text style={styles.loadMeta}>Verification: {vehicle.verification_status} • {vehicle.availability ? "Available" : "Busy / unavailable"}</Text>
                          {selectedFleetVehicle === vehicle.id ? <Text style={styles.selectedText}>SELECTED VEHICLE</Text> : null}
                        </TouchableOpacity>
                      ))}
                      <Text style={[styles.sectionHeading, { marginTop: 14 }]}>Payout History ({transporterPayouts.length})</Text>
                      {transporterPayouts.length === 0 ? <Text style={styles.emptyState}>No payouts recorded yet. Verified settlements will appear here.</Text> : transporterPayouts.map((payout) => (
                        <View key={payout.payment_id} style={styles.loadCard}>
                          <Text style={styles.loadRoute}>₹{Number(payout.amount).toLocaleString("en-IN")} • {(payout.payment_stage || "settlement").toUpperCase()}</Text>
                          <Text style={styles.loadMeta}>{payout.pickup_city} → {payout.drop_city}</Text>
                          <Text style={styles.loadMeta}>Status: {payout.payment_status.toUpperCase()} • {payout.payment_method || "Method not recorded"}</Text>
                          <Text style={styles.loadMeta}>Reference: {payout.transaction_reference || "—"}</Text>
                          <Text style={styles.loadMeta}>Paid: {payout.paid_at ? new Date(payout.paid_at).toLocaleDateString("en-IN") : "Awaiting payment"}</Text>
                        </View>
                      ))}
                      <Text style={[styles.sectionHeading, { marginTop: 14 }]}>Orders Assigned by Admin ({transporterLoads.length})</Text>
                      {transporterLoads.length === 0 ? <Text style={styles.emptyState}>No orders assigned by Admin yet.</Text> : transporterLoads.map((load) => (
                        <View key={load.id} style={styles.loadCard}>
                          <Text style={styles.loadRoute}>{load.pickup_city} → {load.drop_city}</Text>
                          <Text style={styles.loadMeta}>{[load.truck_type, load.weight].filter(Boolean).join(" • ")}</Text>
                          <Text style={styles.loadMeta}>Pickup: {load.pickup_date || "To be confirmed"}</Text>
                          <Text style={styles.loadStatus}>{load.status.replaceAll("_", " ").toUpperCase()}</Text>
                          {load.status === "pending" && load.rate_negotiation_status === "agreed" && Number(load.final_transporter_rate) > 0 ? (
                            <TouchableOpacity style={styles.acceptButton} disabled={fleetActionId === load.id || !selectedFleetDriver || !selectedFleetVehicle} onPress={() => assignFleetToLoad(load.id)}>
                              <Text style={styles.acceptText}>{fleetActionId === load.id ? "Assigning..." : "Assign Selected Driver & Vehicle"}</Text>
                            </TouchableOpacity>
                          ) : null}
                        </View>
                      ))}
                    </>
                  ) : null}
                  {!!message && <Text accessibilityRole="alert" style={styles.inlineMessage}>{message}</Text>}
                </View>
              ) : role === "driver" ? (
                <View style={styles.driverSection}>
                  <View style={styles.sectionHeadingRow}>
                    <Text style={styles.sectionHeading}>My Driver Workspace</Text>
                    <TouchableOpacity onPress={loadDriverLoads} disabled={loadsLoading}>
                      <Text style={styles.refreshText}>{loadsLoading ? "Loading..." : "Refresh"}</Text>
                    </TouchableOpacity>
                  </View>
                  {driverProfile ? (
                    <View style={styles.loadCard}>
                      <Text style={styles.loadRoute}>Driver Verification: {driverProfile.verification_status.toUpperCase()}</Text>
                      <Text style={styles.loadMeta}>Account: {driverProfile.account_status.toUpperCase()} • Licence: {driverProfile.licence_number || "Not on profile"}</Text>
                    </View>
                  ) : null}
                  <Text style={styles.sectionHeading}>My KYC Documents</Text>
                  <Text style={styles.loadMeta}>Upload clear, valid documents. Private files are visible only to you and authorised HK LOADX Admins.</Text>
                  <Text style={styles.label}>DRIVING LICENCE EXPIRY (YYYY-MM-DD)</Text>
                  <TextInput style={styles.input} value={driverKycExpiry} onChangeText={setDriverKycExpiry} placeholder="2028-12-31" placeholderTextColor="#8290A3" />
                  {([
                    ["driver_license", "Driving Licence"],
                    ["driver_identity", "Identity Proof"],
                    ["driver_address", "Address Proof"],
                  ] as const).map(([kind, label]) => {
                    const latest = driverKycDocs.find((doc) => doc.vehicle_id === null && doc.document_type === kind);
                    return (
                      <View key={kind} style={styles.kycRow}>
                        <View style={styles.kycCopy}>
                          <Text style={styles.kycTitle}>{label}</Text>
                          <Text style={styles.loadMeta}>{latest?.verification_status.toUpperCase() || "NOT SUBMITTED"}</Text>
                          {latest?.rejection_reason ? <Text style={styles.kycRejected}>Reason: {latest.rejection_reason}</Text> : null}
                          {!latest || latest.verification_status === "rejected" ? (
                            <TouchableOpacity style={styles.secondaryButton} onPress={() => uploadDriverKycDocument(kind)} disabled={driverKycUploading === kind + ":driver"}>
                              <Text style={styles.secondaryText}>{driverKycUploading === kind + ":driver" ? "Uploading..." : latest ? "Re-upload" : "Upload Document"}</Text>
                            </TouchableOpacity>
                          ) : null}
                        </View>
                        <View style={[styles.kycStatus, latest?.verification_status === "approved" ? styles.kycApproved : latest?.verification_status === "rejected" ? styles.kycRejectedPill : styles.kycPending]}>
                          <Text style={styles.kycStatusText}>{latest?.verification_status === "approved" ? "Verified" : latest?.verification_status === "rejected" ? "Re-upload" : latest ? "In review" : "Required"}</Text>
                        </View>
                      </View>
                    );
                  })}
                  {driverProfile && !driverProfile.transporter_id ? (
                    <>
                      <View style={styles.loadCard}>
                        <Text style={styles.sectionHeading}>Register My Vehicle</Text>
                        <Text style={styles.label}>VEHICLE TYPE</Text>
                        <TextInput style={styles.input} value={driverVehicleType} onChangeText={setDriverVehicleType} placeholder="e.g. 17 ft pickup" placeholderTextColor="#8290A3" />
                        <Text style={styles.label}>REGISTRATION NUMBER</Text>
                        <TextInput style={styles.input} value={driverVehicleRegistration} onChangeText={setDriverVehicleRegistration} placeholder="MH12AB1234" placeholderTextColor="#8290A3" autoCapitalize="characters" />
                        <Text style={styles.label}>CAPACITY (TONNES)</Text>
                        <TextInput style={styles.input} value={driverVehicleCapacity} onChangeText={setDriverVehicleCapacity} placeholder="e.g. 5" placeholderTextColor="#8290A3" keyboardType="decimal-pad" />
                        <TouchableOpacity style={styles.secondaryButton} onPress={() => pickDriverVehicleFile("rc")} disabled={driverVehicleSubmitting}>
                          <Text style={styles.secondaryText}>{driverVehicleRc ? driverVehicleRc.name : "Choose RC Document (PDF / JPG / PNG)"}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.secondaryButton} onPress={() => pickDriverVehicleFile("photo")} disabled={driverVehicleSubmitting}>
                          <Text style={styles.secondaryText}>{driverVehiclePhoto ? driverVehiclePhoto.name : "Choose Vehicle Photo (JPG / PNG / WEBP)"}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.primaryButton, driverVehicleSubmitting && styles.disabled]} onPress={submitDriverVehicle} disabled={driverVehicleSubmitting}>
                          {driverVehicleSubmitting ? <ActivityIndicator color={NAVY} /> : <Text style={styles.primaryText}>SUBMIT VEHICLE FOR VERIFICATION</Text>}
                        </TouchableOpacity>
                      </View>
                      <Text style={styles.sectionHeading}>My Vehicles ({driverVehicles.length})</Text>
                      <Text style={styles.label}>INSURANCE / PERMIT / FITNESS EXPIRY (YYYY-MM-DD)</Text>
                      <TextInput style={styles.input} value={driverKycExpiry} onChangeText={setDriverKycExpiry} placeholder="2027-12-31" placeholderTextColor="#8290A3" />
                      {driverVehicles.length === 0 ? <Text style={styles.emptyState}>No personal vehicles registered yet.</Text> : driverVehicles.map((vehicle) => (
                        <View key={vehicle.id} style={styles.loadCard}>
                          <Text style={styles.loadRoute}>{vehicle.registration_number}</Text>
                          <Text style={styles.loadMeta}>{vehicle.vehicle_type} • {vehicle.capacity_tonnes ?? "—"} tonnes • {vehicle.verification_status.toUpperCase()}</Text>
                          {([
                            ["vehicle_rc", "RC"],
                            ["vehicle_insurance", "Insurance"],
                            ["vehicle_permit", "Permit"],
                            ["vehicle_fitness", "Fitness Certificate"],
                          ] as const).map(([kind, label]) => {
                            const latest = driverKycDocs.find((doc) => doc.vehicle_id === vehicle.id && doc.document_type === kind);
                            const expired = !!latest?.expires_on && isExpiryDatePast(latest.expires_on);
                            return (
                              <View key={kind} style={styles.kycRow}>
                                <View style={styles.kycCopy}>
                                  <Text style={styles.kycTitle}>{label}</Text>
                                  <Text style={styles.loadMeta}>{latest?.expires_on ? "Valid until " + latest.expires_on : latest ? latest.verification_status.toUpperCase() : kind === "vehicle_rc" && vehicle.rc_document_path ? "Uploaded with registration" : "Not submitted"}</Text>
                                  {kind !== "vehicle_rc" && (!latest || latest.verification_status === "rejected" || expired) ? (
                                    <TouchableOpacity style={styles.secondaryButton} onPress={() => uploadDriverKycDocument(kind, vehicle.id)} disabled={driverKycUploading === kind + ":" + vehicle.id}>
                                      <Text style={styles.secondaryText}>{driverKycUploading === kind + ":" + vehicle.id ? "Uploading..." : latest ? "Re-upload" : "Upload Document"}</Text>
                                    </TouchableOpacity>
                                  ) : null}
                                </View>
                                <View style={[styles.kycStatus, latest?.verification_status === "approved" && !expired ? styles.kycApproved : expired || latest?.verification_status === "rejected" ? styles.kycRejectedPill : styles.kycPending]}>
                                  <Text style={styles.kycStatusText}>{expired ? "Expired" : latest?.verification_status === "approved" ? "Verified" : latest?.verification_status === "rejected" ? "Re-upload" : latest ? "In review" : kind === "vehicle_rc" && vehicle.rc_document_path ? "Submitted" : "Required"}</Text>
                                </View>
                              </View>
                            );
                          })}
                        </View>
                      ))}
                    </>
                  ) : driverProfile?.transporter_id ? (
                    <Text style={styles.emptyState}>Your Driver account belongs to a Transporter fleet. Vehicle registration and vehicle documents are managed by your Transporter.</Text>
                  ) : null}
                  <Text style={[styles.sectionHeading, { marginTop: 18 }]}>My Assigned Trips</Text>
                  {loadsLoading && driverLoads.length === 0 ? (
                    <ActivityIndicator color={GOLD} style={{ marginVertical: 22 }} />
                  ) : driverLoads.length === 0 ? (
                    <Text style={styles.emptyState}>No assigned trips right now. New assignments will appear here.</Text>
                  ) : driverLoads.map((load) => (
                    <View key={load.id} style={styles.loadCard}>
                      <Text style={styles.loadRoute}>{load.pickup_city}  →  {load.drop_city}</Text>
                      <Text style={styles.loadMeta}>{[load.material_type, load.truck_type, load.weight].filter(Boolean).join(" • ") || "Load details"}</Text>
                      <Text style={styles.loadMeta}>Pickup: {load.pickup_date || "To be confirmed"}</Text>
                      <Text style={styles.loadStatus}>{load.status.replaceAll("_", " ").toUpperCase()}</Text>
                      {load.status === "assigned" && load.driver_response === "pending" ? (
                        <View style={styles.loadActions}>
                          <TouchableOpacity style={styles.acceptButton} disabled={loadActionId === load.id} onPress={() => updateDriverLoad(load.id, "accept")}>
                            <Text style={styles.acceptText}>{loadActionId === load.id ? "Please wait..." : "Accept Trip"}</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={styles.rejectButton} disabled={loadActionId === load.id} onPress={() => updateDriverLoad(load.id, "reject")}>
                            <Text style={styles.rejectText}>Reject</Text>
                          </TouchableOpacity>
                        </View>
                      ) : null}
                      {load.status === "accepted" && load.driver_response === "accepted" ? (
                        <TouchableOpacity style={[styles.acceptButton, { marginTop: 12 }]} disabled={loadActionId === load.id} onPress={() => confirmStartDriverTrip(load.id)}>
                          <Text style={styles.acceptText}>{loadActionId === load.id ? "Getting GPS..." : "Start Trip with GPS"}</Text>
                        </TouchableOpacity>
                      ) : null}
                      {load.status === "in_transit" ? (
                        <>
                          <Text style={styles.loadMeta}>Trip is in progress. Submit delivery proof when goods are delivered.</Text>
                          {driverProofs.find((proof) => proof.load_id === load.id) ? (
                            <View>
                              <Text style={styles.loadMeta}>POD: {driverProofs.find((proof) => proof.load_id === load.id)?.verification_status.toUpperCase()}</Text>
                              {driverProofs.find((proof) => proof.load_id === load.id)?.admin_note ? <Text style={styles.kycRejected}>Admin note: {driverProofs.find((proof) => proof.load_id === load.id)?.admin_note}</Text> : null}
                            </View>
                          ) : null}
                          {!["pending", "verified"].includes(driverProofs.find((proof) => proof.load_id === load.id)?.verification_status || "") ? (
                            <TouchableOpacity style={styles.acceptButton} onPress={() => setSelectedPodLoadId(load.id)}>
                              <Text style={styles.acceptText}>{driverProofs.find((proof) => proof.load_id === load.id)?.verification_status === "rejected" ? "Resubmit Delivery Proof" : "Upload Delivery Proof"}</Text>
                            </TouchableOpacity>
                          ) : null}
                        </>
                      ) : null}
                    </View>
                  ))}
                  {selectedPodLoadId ? (
                    <View style={styles.loadCard}>
                      <Text style={styles.sectionHeading}>Delivery Proof (POD)</Text>
                      <Text style={styles.loadMeta}>Order: {selectedPodLoadId.slice(0, 8).toUpperCase()} • Delivery photo required, receipt optional.</Text>
                      <Text style={styles.label}>RECEIVER NAME</Text>
                      <TextInput style={styles.input} value={podReceiverName} onChangeText={setPodReceiverName} placeholder="Person receiving goods" placeholderTextColor="#8290A3" />
                      <Text style={styles.label}>RECEIVER MOBILE</Text>
                      <TextInput style={styles.input} value={podReceiverMobile} onChangeText={setPodReceiverMobile} placeholder="Receiver mobile number" placeholderTextColor="#8290A3" keyboardType="phone-pad" />
                      <TouchableOpacity style={styles.secondaryButton} onPress={pickPodPhoto} disabled={podSubmitting}>
                        <Text style={styles.secondaryText}>{podPhoto ? podPhoto.name : "Choose Delivery Photo (JPG / PNG / WEBP, max 5 MB)"}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.secondaryButton} onPress={pickPodReceipt} disabled={podSubmitting}>
                        <Text style={styles.secondaryText}>{podReceipt ? podReceipt.name : "Attach Delivery Receipt PDF (optional, max 10 MB)"}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.primaryButton, podSubmitting && styles.disabled]} onPress={submitDriverPOD} disabled={podSubmitting}>
                        {podSubmitting ? <ActivityIndicator color={NAVY} /> : <Text style={styles.primaryText}>SUBMIT DELIVERY PROOF</Text>}
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.rejectButton} onPress={() => setSelectedPodLoadId(null)}><Text style={styles.rejectText}>Cancel</Text></TouchableOpacity>
                    </View>
                  ) : null}
                  {!!message && <Text accessibilityRole="alert" style={styles.inlineMessage}>{message}</Text>}
                </View>
              ) : (
                <View style={styles.featureList}>
                  {roleCopy[role].features.map((feature) => (
                    <View key={feature} style={styles.featureRow}><View style={styles.dot} /><Text style={styles.featureText}>{feature}</Text></View>
                  ))}
                </View>
              )}
              <Text style={styles.note}>Your account role is verified from the HK LOADX database. Only actions permitted by your account and database policies are available.</Text>
              <View style={styles.loadCard}>
                <Text style={styles.sectionHeading}>Location Permissions</Text>
                <Text style={styles.loadMeta}>Location is optional. Enable it for location-based features, or keep it disabled and continue using the app manually. Driver live-trip tracking always asks for separate consent before sharing.</Text>
                <Text style={styles.loadStatus}>Status: {locationSettingsStatus === "enabled" ? "ENABLED" : locationSettingsStatus === "disabled" ? "DISABLED / NOT ALLOWED" : "CHECK WHEN MANAGING"}</Text>
                <TouchableOpacity style={styles.secondaryButton} onPress={() => void manageLocationPermission()} disabled={locationSettingsBusy}>
                  <Text style={styles.secondaryText}>{locationSettingsBusy ? "Please wait..." : "Manage Location Permission"}</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.secondaryButton} onPress={signOut} disabled={submitting}>
                <Text style={styles.secondaryText}>{submitting ? "Please wait..." : "Sign Out"}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            authScreen === "welcome" ? (
              <View style={styles.panel}>
                <Text style={styles.eyebrow}>WELCOME TO HK LOADX</Text>
                <Text style={styles.heading}>Move India with confidence.</Text>
                <Text style={styles.muted}>Sign in to your account or create a new HK LOADX account to get started.</Text>
                <TouchableOpacity style={[styles.primaryButton, submitting && styles.disabled]} onPress={() => { setMessage(""); setAuthScreen("signin"); }} disabled={submitting}>
                  <Text style={styles.primaryText}>SIGN IN</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.secondaryButton} onPress={() => { setMessage(""); setAuthScreen("signup"); }}>
                  <Text style={styles.secondaryText}>SIGN UP</Text>
                </TouchableOpacity>
                <Text style={styles.note}>Secure access based on your verified account. Admin access is private and is not available through public registration.</Text>
                <QuickLoadRequest />
              </View>
            ) : authScreen === "signup" ? (
              <View style={styles.rolePanel}>
                {registrationLocationChoice === "pending" && (
                  <View style={{ borderWidth: 1, borderColor: "#D4AF57", backgroundColor: "#0B1D33", borderRadius: 14, padding: 14, marginBottom: 16 }}>
                    <Text style={{ color: "#F4D58A", fontSize: 15, fontWeight: "800" }}>Enable Location? (Optional)</Text>
                    <Text style={{ color: "#C5CFDA", fontSize: 12, lineHeight: 18, marginTop: 6 }}>
                      Allow location access now for convenient location-based features in HK LOADX. You can skip and complete registration manually. Your location is not collected or shared at this step.
                    </Text>
                    <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
                      <TouchableOpacity accessibilityRole="button" disabled={registrationLocationBusy} onPress={() => void chooseRegistrationLocation(true)} style={{ flex: 1, borderRadius: 9, backgroundColor: "#D4AF57", paddingVertical: 11, alignItems: "center", opacity: registrationLocationBusy ? 0.6 : 1 }}>
                        {registrationLocationBusy ? <ActivityIndicator color="#071426" /> : <Text style={{ color: "#071426", fontWeight: "800", fontSize: 12 }}>ALLOW LOCATION</Text>}
                      </TouchableOpacity>
                      <TouchableOpacity accessibilityRole="button" disabled={registrationLocationBusy} onPress={() => void chooseRegistrationLocation(false)} style={{ flex: 1, borderRadius: 9, borderWidth: 1, borderColor: "#718096", paddingVertical: 11, alignItems: "center", opacity: registrationLocationBusy ? 0.6 : 1 }}>
                        <Text style={{ color: "#E2E8F0", fontWeight: "700", fontSize: 12 }}>SKIP FOR NOW</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
                <View style={styles.roleHeadingBlock}>
                  <Text style={styles.eyebrow}>YOUR JOURNEY STARTS HERE</Text>
                  <Text style={styles.heading}>Who are you?</Text>
                  <Text style={styles.muted}>Choose your profile. We'll take you to the right HK LOADX experience.</Text>
                </View>
                <TouchableOpacity activeOpacity={0.86} style={styles.roleCard} onPress={() => openWebsiteRegistration("/request-quote")}>
                  <View style={[styles.roleIconWrap, styles.companyIconWrap]}><Text style={styles.roleEmoji}>🏭</Text></View>
                  <View style={styles.roleCopy}><Text style={styles.roleTitle}>Shipper</Text><Text style={styles.roleSubtitle}>I need to send goods</Text></View>
                  <Text style={styles.roleArrow}>›</Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.86} style={styles.roleCard} onPress={() => openWebsiteRegistration("/register/driver")}>
                  <View style={[styles.roleIconWrap, styles.driverIconWrap]}><Text style={styles.roleEmoji}>🚛</Text></View>
                  <View style={styles.roleCopy}><Text style={styles.roleTitle}>Individual Driver</Text><Text style={styles.roleSubtitle}>I drive my own vehicle</Text></View>
                  <Text style={styles.roleArrow}>›</Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.86} style={styles.roleCard} onPress={() => openWebsiteRegistration("/register/transporter")}>
                  <View style={[styles.roleIconWrap, styles.transporterIconWrap]}><Text style={styles.roleEmoji}>🚚</Text></View>
                  <View style={styles.roleCopy}><Text style={styles.roleTitle}>Transporter</Text><Text style={styles.roleSubtitle}>I manage a fleet and drivers</Text></View>
                  <Text style={styles.roleArrow}>›</Text>
                </TouchableOpacity>
                <View style={styles.roleDivider}><View style={styles.roleDividerLine} /><Text style={styles.roleDividerText}>ALREADY REGISTERED?</Text><View style={styles.roleDividerLine} /></View>
                <TouchableOpacity style={styles.roleSignIn} onPress={() => { setMessage(""); setAuthScreen("signin"); }}>
                  <Text style={styles.roleSignInText}>SIGN IN TO YOUR ACCOUNT  →</Text>
                </TouchableOpacity>
                <Text style={styles.roleFootnote}>Secure, role-based access. Admin and Executive access is private. Transporter Drivers join by secure invitation only.</Text>
              </View>
            ) : (
              <View style={styles.panel}>
                <Text style={styles.eyebrow}>WELCOME BACK</Text>
                <Text style={styles.heading}>Sign in to continue</Text>
                <Text style={styles.muted}>Use your existing HK LOADX account. Your registered role controls which workspace opens.</Text>
                <Text style={styles.label}>EMAIL ADDRESS</Text>
                <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="name@company.com" placeholderTextColor="#8290A3" autoCapitalize="none" keyboardType="email-address" autoCorrect={false} />
                <Text style={styles.label}>PASSWORD</Text>
                <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="Enter password" placeholderTextColor="#8290A3" secureTextEntry />
                {!!message && <Text accessibilityRole="alert" style={styles.error}>{message}</Text>}
                <TouchableOpacity style={[styles.primaryButton, submitting && styles.disabled]} onPress={signIn} disabled={submitting}>
                  {submitting ? <ActivityIndicator color={NAVY} /> : <Text style={styles.primaryText}>SECURE LOGIN</Text>}
                </TouchableOpacity>
                <TouchableOpacity onPress={sendPasswordReset} disabled={submitting} style={{ alignSelf: "flex-end", marginTop: 14 }}><Text style={styles.refreshText}>Forgot password?</Text></TouchableOpacity>
                <Text style={styles.note}>{isSupabaseConfigured ? "Your account role is verified securely after sign in." : "Preview build: secure login is disabled until the Supabase build settings are configured."}</Text>
                <TouchableOpacity onPress={() => { setMessage(""); setAuthScreen("welcome"); }} style={{ alignSelf: "center", marginTop: 22 }}>
                  <Text style={styles.refreshText}>← BACK</Text>
                </TouchableOpacity>
              </View>
            )
          )}
          <View style={{ alignItems: "center", marginTop: 12, gap: 12 }}>
            <TouchableOpacity accessibilityRole="link" onPress={() => Linking.openURL("mailto:support@hkloadx.com?subject=HK%20LOADX%20Support").catch(() => Alert.alert("Unable to open email", "Please email support@hkloadx.com"))}>
              <Text style={styles.refreshText}>HELP &amp; SUPPORT</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="link" onPress={() => Linking.openURL("https://www.icicilombard.com/business-insurance/marine-insurance/transit-insurance").catch(() => Alert.alert("Unable to open link", "Please try again later."))}>
              <Text style={styles.refreshText}>GOODS TRANSIT INSURANCE ↗</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.footer}>HK LOADX • Secure Transport Network • India</Text>
        </ScrollView>
        {session && role && navigationItems.length > 0 ? (
          <View style={styles.mobileBottomNav} accessibilityLabel={roleCopy[role].title + " navigation"}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mobileBottomNavContent}>
              {navigationItems.map((item) => {
                const selected = activeNavigationItem?.id === item.id;
                return (
                  <TouchableOpacity key={item.id} accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={item.label} activeOpacity={0.82}
                    onPress={() => { setActiveDestination(item.id); workspaceScrollRef.current?.scrollTo({ y: 0, animated: true }); }}
                    style={[styles.mobileNavItem, selected && styles.mobileNavItemSelected]}>
                    <Text style={[styles.mobileNavGlyph, selected && styles.mobileNavGlyphSelected]}>{item.icon === "home" ? "⌂" : item.icon === "truck" || item.icon === "package" ? "▣" : item.icon === "wallet" ? "₹" : item.icon === "files" || item.icon === "file-text" ? "▤" : item.icon === "headset" ? "◌" : item.icon === "user-round" ? "◉" : item.icon === "route" ? "⌁" : item.icon === "users" ? "♙" : item.icon === "shield-check" ? "✓" : item.icon === "layout-dashboard" ? "▦" : item.icon === "menu" ? "☰" : "•"}</Text>
                    <Text numberOfLines={1} style={[styles.mobileNavLabel, selected && styles.mobileNavLabelSelected]}>{item.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <Text style={styles.mobileNavContext} numberOfLines={1}>{activeNavigationItem?.label ?? "Workspace"} · Existing secure workspace modules remain available above</Text>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: NAVY },
  launch: { flex: 1, backgroundColor: NAVY, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  launchLogoStage: { width: "100%", minHeight: 280, alignItems: "center", justifyContent: "center" },
  launchLogoHalo: { position: "absolute", width: 270, height: 210, borderRadius: 135, borderWidth: 1, borderColor: "#E8C96F90", backgroundColor: "#D4AF5708" },
  launchLogoParticle: { position: "absolute", width: 4, height: 4, borderRadius: 2, backgroundColor: "#FFE6A0", shadowColor: "#D4AF57", shadowOpacity: 0.9, shadowRadius: 7, elevation: 4 },
  launchParticleOne: { top: 52, left: "20%" },
  launchParticleTwo: { top: 72, right: "18%" },
  launchParticleThree: { bottom: 54, left: "25%" },
  launchParticleFour: { bottom: 42, right: "24%" },
  launchLogoGlow: { position: "absolute", width: 244, height: 190, borderRadius: 122, backgroundColor: "#D4AF57", shadowColor: "#D4AF57", shadowOpacity: 0.62, shadowRadius: 34, shadowOffset: { width: 0, height: 0 }, elevation: 14 },
  launchLogoParts: { width: "82%", maxWidth: 330, height: 170, overflow: "hidden" },
  launchLogoPartBand: { position: "absolute", left: 0, right: 0, height: 56.67, overflow: "hidden" },
  launchLogoPartImage: { position: "absolute", left: 0, width: "100%", height: 170 },
  launchLogoSweepClip: { ...StyleSheet.absoluteFill, overflow: "hidden" },
  launchLightSweep: { position: "absolute", top: -12, left: 0, width: 24, height: 194, borderRadius: 12, backgroundColor: "#FFE6A0", opacity: 0.24 },
  launchBrandReveal: { alignItems: "center", marginTop: -8, marginBottom: 26 },
  launchBrandName: { color: "#FFFFFF", fontSize: 25, fontWeight: "900", letterSpacing: 4 },
  launchBrandTagline: { color: "#D4AF57", fontSize: 8, fontWeight: "800", letterSpacing: 1.45, marginTop: 8 },
  launchLoadingBlock: { width: "72%", maxWidth: 280, alignItems: "center", marginTop: -18 },
  launchProgressTrack: { width: "100%", height: 4, borderRadius: 4, overflow: "hidden", backgroundColor: "#FFFFFF24", borderWidth: 1, borderColor: "#D4AF5740" },
  launchProgressFill: { height: 4, borderRadius: 4, backgroundColor: GOLD, shadowColor: GOLD, shadowOpacity: 0.9, shadowRadius: 8, elevation: 5 },
  launchLoadingLabel: { color: "#B8C6D5", fontSize: 9, fontWeight: "800", letterSpacing: 2, marginTop: 13 },
  launchLoadingRow: { height: 20, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 5 },
  launchLoadingDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#E8C96F" },
  launchGridLine: { position: "absolute", width: "140%", height: 1, backgroundColor: "#D4AF570C", transform: [{ rotate: "-28deg" }] },
  launchGridLineVertical: { position: "absolute", width: 1, height: "140%", backgroundColor: "#D4AF5708", transform: [{ rotate: "28deg" }] },
  earthStage: { width: 310, height: 300, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  highwayScene: { position: "absolute", bottom: 20, width: 310, height: 92, alignItems: "center", justifyContent: "flex-end", overflow: "hidden" },
  highwayDeck: { position: "absolute", bottom: 6, width: 340, height: 26, backgroundColor: "#101B29", borderTopWidth: 2, borderTopColor: "#D4AF5780", transform: [{ perspective: 140 }, { rotateX: "8deg" }] },
  roadDashTrack: { position: "absolute", bottom: 17, width: 420, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  roadDash: { width: 34, height: 2, backgroundColor: "#E8C96F", opacity: 0.9, borderRadius: 2 },
  heroTruck: { position: "absolute", bottom: 20, width: 236, height: 76, flexDirection: "row", alignItems: "flex-end", justifyContent: "center" },
  truckCargo: { width: 142, height: 48, backgroundColor: "#E4E9EF", borderWidth: 1.5, borderColor: "#D4AF57", borderTopLeftRadius: 5, borderBottomLeftRadius: 3, justifyContent: "center", overflow: "hidden", shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 4, elevation: 4 },
  truckCargoLine: { position: "absolute", left: 12, top: 0, bottom: 0, width: 1, backgroundColor: "#AAB8C5" },
  truckCargoLineTwo: { position: "absolute", right: 12, top: 0, bottom: 0, width: 1, backgroundColor: "#AAB8C5" },
  truckBrandMark: { color: "#10243A", fontSize: 11, fontWeight: "900", letterSpacing: 1.1, textAlign: "center" },
  truckCab: { width: 55, height: 42, backgroundColor: "#D4AF57", borderTopLeftRadius: 12, borderTopRightRadius: 5, borderBottomRightRadius: 3, borderWidth: 1.5, borderColor: "#F6D98B", marginLeft: -1, justifyContent: "flex-start" },
  truckWindshield: { position: "absolute", top: 5, right: 5, width: 24, height: 17, backgroundColor: "#173B58", borderTopRightRadius: 5, borderBottomLeftRadius: 3, borderWidth: 1, borderColor: "#8ED9F4" },
  truckDoorLine: { position: "absolute", right: 9, top: 26, height: 12, width: 1, backgroundColor: "#8B6827" },
  truckHeadlight: { position: "absolute", right: -3, bottom: 8, width: 5, height: 7, borderRadius: 2, backgroundColor: "#FFF4B8", shadowColor: "#FFE68B", shadowOpacity: 1, shadowRadius: 8, elevation: 5 },
  truckBumper: { position: "absolute", right: -4, bottom: 1, width: 12, height: 4, backgroundColor: "#AAB7C4", borderRadius: 2 },
  truckChassis: { position: "absolute", bottom: 15, left: 10, right: 3, height: 6, backgroundColor: "#34465A", borderRadius: 3 },
  truckWheel: { position: "absolute", bottom: 3, left: 28, width: 25, height: 25, borderRadius: 13, backgroundColor: "#111923", borderWidth: 3, borderColor: "#73808D", alignItems: "center", justifyContent: "center", zIndex: 3 },
  truckRearWheel: { left: 151 },
  truckWheelHub: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#D5B45E", borderWidth: 1, borderColor: "#FFF0B8" },
  truckShadow: { position: "absolute", bottom: 0, left: 16, width: 195, height: 5, borderRadius: 5, backgroundColor: "#00000066" },

  earthGlow: { position: "absolute", width: 238, height: 238, borderRadius: 119, backgroundColor: "#1686B8", opacity: 0.2, shadowColor: "#24A8E0", shadowOpacity: 0.9, shadowRadius: 48, elevation: 18 },
  earthSphere: { width: 188, height: 188, borderRadius: 94, overflow: "hidden", backgroundColor: "#0A4771", borderWidth: 1.5, borderColor: "#58BDEB", shadowColor: "#1A9BD0", shadowOpacity: 0.75, shadowRadius: 26, elevation: 15, alignItems: "center", justifyContent: "center" },
  earthLandOne: { position: "absolute", width: 54, height: 75, borderRadius: 25, backgroundColor: "#4C997A", top: 25, left: 42, transform: [{ rotate: "-28deg" }] },
  earthLandTwo: { position: "absolute", width: 40, height: 62, borderRadius: 20, backgroundColor: "#65A77C", top: 73, right: 36, transform: [{ rotate: "32deg" }] },
  earthLandThree: { position: "absolute", width: 28, height: 44, borderRadius: 16, backgroundColor: "#398B70", bottom: 13, left: 77, transform: [{ rotate: "18deg" }] },
  earthEquator: { position: "absolute", width: 190, height: 58, borderRadius: 95, borderWidth: 1, borderColor: "#A5E7FF55" },
  earthLongitude: { position: "absolute", height: 178, borderRadius: 90, borderWidth: 1.5, borderColor: "#A5E7FF88" },
  earthLatitudeOne: { position: "absolute", width: 176, height: 100, borderRadius: 90, borderWidth: 1, borderColor: "#A5E7FF40" },
  earthLatitudeTwo: { position: "absolute", width: 176, height: 145, borderRadius: 90, borderWidth: 1, borderColor: "#A5E7FF30" },
  earthShine: { position: "absolute", top: 7, left: 18, width: 78, height: 160, borderRadius: 80, backgroundColor: "#FFFFFF0C", transform: [{ rotate: "18deg" }] },
  earthOrbit: { position: "absolute", width: 278, height: 278, borderRadius: 139, borderWidth: 1.2, borderColor: "#D4AF5770", borderStyle: "dashed", alignItems: "center", justifyContent: "flex-start" },
  earthOrbitDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: GOLD, marginTop: -4, shadowColor: GOLD, shadowOpacity: 1, shadowRadius: 9, elevation: 8 },
  earthOrbitDotTwo: { position: "absolute", width: 5, height: 5, borderRadius: 3, backgroundColor: "#FFFFFF", right: 30, bottom: 34 },
  orbitTruck: { position: "absolute", top: 22, right: 12, backgroundColor: "#142A40", borderWidth: 1, borderColor: GOLD, borderRadius: 14, paddingHorizontal: 7, paddingVertical: 4 },
  orbitTruckText: { fontSize: 21 },
  earthHudTop: { position: "absolute", top: 6, left: 12, borderWidth: 1, borderColor: "#D4AF5740", backgroundColor: "#071426CC", borderRadius: 5, paddingHorizontal: 8, paddingVertical: 5 },
  earthHudBottom: { position: "absolute", bottom: 5, right: 8, flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: "#D4AF5740", backgroundColor: "#071426CC", borderRadius: 5, paddingHorizontal: 8, paddingVertical: 5 },
  earthHudText: { color: "#D6E5F0", fontSize: 7, fontWeight: "800", letterSpacing: 1.1 },
  hudLiveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#5BE0A0" },
  logoPlate: { position: "absolute", top: 104, left: 109, zIndex: 12, width: 92, height: 92, borderRadius: 46, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", padding: 9, borderWidth: 1.5, borderColor: GOLD, shadowColor: GOLD, shadowOpacity: 0.55, shadowRadius: 22, elevation: 18 },

  launchBackdrop: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  backdropRingOne: { position: "absolute", width: 390, height: 390, borderRadius: 195, borderWidth: 1, borderColor: "#D4AF5710" },
  backdropRingTwo: { position: "absolute", width: 330, height: 330, borderRadius: 165, borderWidth: 1, borderColor: "#D4AF5718" },
  launchCenter: { flex: 1, width: "100%", alignItems: "center", justifyContent: "center" },
  logoStage: { width: 300, height: 300, alignItems: "center", justifyContent: "center", marginBottom: 18 },
  halo: { position: "absolute", width: 190, height: 190, borderRadius: 100, backgroundColor: "#D4AF57", shadowColor: GOLD, shadowOpacity: 0.9, shadowRadius: 42, elevation: 18 },
  orbitOuter: { position: "absolute", width: 270, height: 270, borderRadius: 135, borderWidth: 1.5, borderColor: "#D4AF5770", borderStyle: "dashed", alignItems: "center" },
  orbitInner: { position: "absolute", width: 232, height: 232, borderRadius: 116, borderWidth: 1, borderColor: "#D4AF5738", alignItems: "center" },
  orbitDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: GOLD, marginTop: -5, shadowColor: GOLD, shadowOpacity: 1, shadowRadius: 8, elevation: 8 },
  orbitDotFar: { position: "absolute", width: 5, height: 5, borderRadius: 3, backgroundColor: "#FFFFFF", bottom: 18, right: 28 },
  orbitDotSmall: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#FFFFFF", marginTop: -3 },
  orbitDotSmallFar: { position: "absolute", width: 4, height: 4, borderRadius: 2, backgroundColor: GOLD, bottom: 26, left: 24 },
  launchLogo: { width: "100%", height: "100%" },
  logoFlash: { position: "absolute", width: 198, height: 198, borderRadius: 99, borderWidth: 3, borderColor: "#FFFFFF", shadowColor: GOLD, shadowOpacity: 1, shadowRadius: 20 },
  stageCornerTop: { position: "absolute", top: 10, left: 34, width: 18, height: 18, borderTopWidth: 1, borderLeftWidth: 1, borderColor: "#D4AF5780" },
  stageCornerBottom: { position: "absolute", bottom: 10, right: 34, width: 18, height: 18, borderBottomWidth: 1, borderRightWidth: 1, borderColor: "#D4AF5780" },
  launchBrand: { color: "#FFFFFF", fontSize: 30, fontWeight: "900", letterSpacing: 2 },
  launchTagline: { color: "#C7D0DC", fontSize: 10, letterSpacing: 2, marginTop: 8 },
  launchStatus: { color: "#6F8299", fontSize: 8, letterSpacing: 1.5, marginTop: 12 },
  launchFooter: { position: "absolute", bottom: 28, color: "#6F8299", fontSize: 9, letterSpacing: 2 },
  content: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 22, paddingVertical: 30 },
  mobileBottomNav: { backgroundColor: "#09192B", borderTopWidth: 1, borderTopColor: "#D4AF5745", paddingTop: 7, paddingBottom: Platform.OS === "ios" ? 4 : 8 },
  mobileBottomNavContent: { paddingHorizontal: 8, alignItems: "center", gap: 4 },
  mobileNavItem: { minWidth: 68, maxWidth: 90, minHeight: 54, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "transparent" },
  mobileNavItemSelected: { backgroundColor: "#D4AF5718", borderColor: "#D4AF5760" },
  mobileNavGlyph: { color: "#9BA9B9", fontSize: 19, lineHeight: 22, fontWeight: "800" },
  mobileNavGlyphSelected: { color: GOLD },
  mobileNavLabel: { color: "#9BA9B9", fontSize: 9, fontWeight: "700", marginTop: 2 },
  mobileNavLabelSelected: { color: GOLD },
  mobileNavContext: { color: "#71839A", fontSize: 8, textAlign: "center", marginTop: 2, paddingHorizontal: 12 },
  brand: { alignItems: "center", marginBottom: 28 },
  brandLogo: { width: 180, height: 92 },
  gold: { color: GOLD },
  tagline: { color: "#B6C0CD", fontSize: 10, letterSpacing: 2, marginTop: 7 },
  rolePanel: { backgroundColor: "#0D2035", borderWidth: 1, borderColor: "#D4AF5745", borderRadius: 26, padding: 18, shadowColor: "#000000", shadowOpacity: 0.28, shadowRadius: 22, elevation: 12 },
  roleHeadingBlock: { marginBottom: 8 },
  roleCard: { minHeight: 78, flexDirection: "row", alignItems: "center", backgroundColor: "#142B43", borderWidth: 1, borderColor: "#D4AF5738", borderRadius: 17, paddingHorizontal: 13, paddingVertical: 12, marginTop: 11 },
  roleIconWrap: { width: 52, height: 52, borderRadius: 15, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  companyIconWrap: { backgroundColor: "#D4AF571A", borderColor: "#D4AF5760" },
  driverIconWrap: { backgroundColor: "#299FD51A", borderColor: "#299FD560" },
  transporterIconWrap: { backgroundColor: "#59B88A1A", borderColor: "#59B88A60" },
  roleEmoji: { fontSize: 27 },
  roleCopy: { flex: 1, marginLeft: 13 },
  roleTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "900" },
  roleSubtitle: { color: "#AAB9C9", fontSize: 11, marginTop: 5 },
  roleArrow: { color: GOLD, fontSize: 30, fontWeight: "300", marginLeft: 8 },
  roleDivider: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 22 },
  roleDividerLine: { flex: 1, height: 1, backgroundColor: "#FFFFFF20" },
  roleDividerText: { color: "#8496AA", fontSize: 9, fontWeight: "800", letterSpacing: 1.3 },
  roleSignIn: { alignItems: "center", backgroundColor: "#D4AF5715", borderWidth: 1, borderColor: "#D4AF5760", borderRadius: 12, paddingVertical: 14, marginTop: 14 },
  roleSignInText: { color: GOLD, fontSize: 12, fontWeight: "900", letterSpacing: 0.8 },
  roleFootnote: { color: "#8091A5", fontSize: 10, lineHeight: 15, textAlign: "center", marginTop: 15 },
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
  driverSection: { marginTop: 8 },
  adminOverviewGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9, marginTop: 14, marginBottom: 20 },
  adminMetricCard: { flexGrow: 1, flexBasis: "29%", minWidth: 92, minHeight: 84, backgroundColor: "#102B43", borderWidth: 1, borderColor: HKX_COLORS.electricBlue + "55", borderRadius: 15, padding: 12, justifyContent: "center", shadowColor: HKX_COLORS.electricBlue, shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  adminMetricValue: { color: GOLD, fontSize: 25, fontWeight: "900", letterSpacing: 0.2 },
  adminMetricLabel: { color: "#C3D0DE", fontSize: 8, fontWeight: "800", letterSpacing: 0.75, marginTop: 5 },
  sectionHeadingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  sectionHeading: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  refreshText: { color: GOLD, fontSize: 12, fontWeight: "800" },
  emptyState: { color: "#9BA9B9", backgroundColor: NAVY, padding: 16, borderRadius: 12, fontSize: 13, lineHeight: 19 },
  loadCard: { backgroundColor: NAVY, borderWidth: 1, borderColor: "#D4AF5730", borderRadius: 14, padding: 14, marginBottom: 10 },
  selectedFleetCard: { borderColor: GOLD, borderWidth: 2 },
  selectedText: { color: GOLD, fontSize: 10, fontWeight: "900", letterSpacing: 1, marginTop: 8 },
  kycRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, backgroundColor: "#0B1B2D", borderWidth: 1, borderColor: "#D4AF5720", borderRadius: 10, padding: 11, marginBottom: 7 },
  kycCopy: { flex: 1 },
  kycTitle: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  kycStatus: { borderRadius: 20, paddingHorizontal: 9, paddingVertical: 6 },
  kycStatusText: { color: "#071426", fontSize: 10, fontWeight: "900" },
  kycApproved: { backgroundColor: "#70D6A0" },
  kycPending: { backgroundColor: "#F3D27A" },
  kycRejectedPill: { backgroundColor: "#FF9B91" },
  kycRejected: { color: "#FF9B91", fontSize: 11, marginTop: 3 },
  loadRoute: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  loadMeta: { color: "#9BA9B9", fontSize: 12, marginTop: 7 },
  loadStatus: { color: GOLD, fontSize: 10, fontWeight: "900", letterSpacing: 1, marginTop: 10 },
  loadActions: { flexDirection: "row", gap: 10, marginTop: 14 },
  acceptButton: { flex: 1, backgroundColor: GOLD, borderRadius: 9, paddingVertical: 11, alignItems: "center" },
  acceptText: { color: NAVY, fontWeight: "900", fontSize: 12 },
  rejectButton: { borderWidth: 1, borderColor: "#D36B6B", borderRadius: 9, paddingHorizontal: 18, paddingVertical: 11, alignItems: "center" },
  rejectText: { color: "#FF9A9A", fontWeight: "800", fontSize: 12 },
  inlineMessage: { color: "#E7D7AE", fontSize: 12, lineHeight: 18, marginTop: 12 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 11 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: GOLD },
  featureText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600" },
  secondaryButton: { borderWidth: 1, borderColor: GOLD, borderRadius: 11, paddingVertical: 13, alignItems: "center", marginTop: 24 },
  secondaryText: { color: GOLD, fontWeight: "800" },
  footer: { textAlign: "center", color: "#65758A", fontSize: 10, letterSpacing: 1, marginTop: 24 },
});
