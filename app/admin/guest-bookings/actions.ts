"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";
import { sendCustomerQuoteEmail } from "../../../lib/resend";

export async function saveGuestBookingQuote(
  bookingId: string,
  companyQuote: number,
  driverPayout: number,
  validityDays: number
) {
  const supabase = await createClient();
  const [authResult, adminResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);
  const { data: { user }, error: authError } = authResult;
  const { data: isAdmin, error: adminError } = adminResult;
  if (authError || !user) return { success: false, message: "Please login again." };
  if (adminError || isAdmin !== true) return { success: false, message: "Admin access required." };

  if (!bookingId || !Number.isFinite(companyQuote) || companyQuote <= 0 ||
      !Number.isFinite(driverPayout) || driverPayout <= 0 || driverPayout > companyQuote ||
      !Number.isInteger(validityDays) || validityDays < 1 || validityDays > 30) {
    return { success: false, message: "Driver payout must be positive and cannot exceed the customer quote. Check quote, payout and validity (1–30 days)." };
  }

  const quoteExpiresAt = new Date(Date.now() + validityDays * 86400000).toISOString();
  const { data, error } = await supabase
    .from("booking_requests")
    .update({
      company_quote: companyQuote,
      driver_payout: driverPayout,
      status: "quoted",
      quote_expires_at: quoteExpiresAt,
      updated_at: new Date().toISOString(),
    })
    .eq("id", bookingId)
    .in("status", ["pending", "quoted"])
    .is("converted_load_id", null)
    .select("id, booking_reference, email, company_name, pickup_city, destination_city")
    .maybeSingle();

  if (error) return { success: false, message: error.message };
  if (!data) return { success: false, message: "Booking is no longer editable. Refresh and check its status." };

  let emailMessage = " Customer email was not sent because no email address is saved for this booking.";
  if (data.email) {
    const emailResult = await sendCustomerQuoteEmail({
      to: data.email,
      bookingReference: data.booking_reference,
      companyName: data.company_name,
      pickupCity: data.pickup_city,
      destinationCity: data.destination_city,
      quote: companyQuote,
      expiresAt: quoteExpiresAt,
    });
    emailMessage = emailResult.sent
      ? " Customer quote email sent."
      : ` Quote saved, but customer email could not be sent: ${emailResult.reason}`;
  }

  revalidatePath("/admin/guest-bookings");
  return { success: true, message: "Quote and driver payout saved. Customer quote is now marked as quoted." + emailMessage };
}

export async function verifyAndConvertGuestBooking(input: {
  bookingId: string;
  dispatchWeight: number;
  dispatchVehicleType: string;
  businessAddress: string;
  gstin: string;
  insurerName: string;
  policyNumber: string;
  invoiceValue: number | null;
  insuredValue: number | null;
  policyStartDate: string;
  policyExpiryDate: string;
  theftCover: boolean;
  policyDocumentPath: string | null;
  companyAdvancePercent: number;
}) {
  const supabase = await createClient();
  const [authResult, adminResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);
  const { data: { user }, error: authError } = authResult;
  const { data: isAdmin, error: adminError } = adminResult;
  if (authError || !user) return { success: false, message: "Please login again." };
  if (adminError || isAdmin !== true) return { success: false, message: "Admin access required." };

  if (!input.bookingId || !Number.isFinite(input.dispatchWeight) || input.dispatchWeight <= 0 || !input.dispatchVehicleType.trim() || input.dispatchVehicleType.toLowerCase().includes("not sure") || !input.businessAddress.trim() || ![20, 30, 50].includes(input.companyAdvancePercent)) {
    return { success: false, message: "Complete the required business and load details." };
  }
  const hasInsurance = Boolean(input.insurerName.trim() || input.policyNumber.trim() || input.invoiceValue !== null || input.insuredValue !== null || input.policyStartDate || input.policyExpiryDate || input.policyDocumentPath);
  if (hasInsurance && (!input.insurerName.trim() || !input.policyNumber.trim() || !Number.isFinite(input.invoiceValue) || !Number.isFinite(input.insuredValue) || (input.invoiceValue as number) <= 0 || input.insuredValue !== input.invoiceValue || !input.policyStartDate || !input.policyExpiryDate || !input.policyDocumentPath)) {
    return { success: false, message: "Insurance is optional. If you submit it, complete all policy details and make insured value match the invoice." };
  }

  const { error: bookingUpdateError } = await supabase.from("booking_requests").update({
    weight: input.dispatchWeight,
    vehicle_type: input.dispatchVehicleType.trim(),
    updated_at: new Date().toISOString(),
  }).eq("id", input.bookingId).in("status", ["accepted", "verification_pending", "ready_for_load"]).is("converted_load_id", null);
  if (bookingUpdateError) return { success: false, message: bookingUpdateError.message };

  const { data, error } = await supabase.rpc("admin_verify_and_convert_guest_booking", {
    p_booking_id: input.bookingId,
    p_business_address: input.businessAddress.trim(),
    p_gstin: input.gstin.trim() || null,
    p_insurer_name: input.insurerName.trim() || null,
    p_policy_number: input.policyNumber.trim() || null,
    p_invoice_value: input.invoiceValue,
    p_insured_value: input.insuredValue,
    p_policy_start_date: input.policyStartDate || null,
    p_policy_expiry_date: input.policyExpiryDate || null,
    p_theft_cover: input.theftCover,
    p_policy_document_path: input.policyDocumentPath,
    p_company_advance_percent: input.companyAdvancePercent,
  });
  if (error) return { success: false, message: error.message };
  const result = data as { success?: boolean; message?: string; load_id?: string } | null;
  if (!result?.success || !result.load_id) return { success: false, message: result?.message || "Booking conversion failed." };

  revalidatePath("/admin/guest-bookings");
  revalidatePath("/admin/loads");
  revalidatePath("/admin");
  revalidatePath("/company");
  return { success: true, message: result.message || "Booking converted.", loadId: result.load_id };
}


export async function verifyAndLinkDirectShipperLoad(input: {
  bookingId: string;
  businessAddress: string;
  gstin: string;
  companyAdvancePercent: number;
}) {
  const supabase = await createClient();
  const [authResult, adminResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);
  const { data: { user }, error: authError } = authResult;
  const { data: isAdmin, error: adminError } = adminResult;
  if (authError || !user) return { success: false, message: "Please login again." };
  if (adminError || isAdmin !== true) return { success: false, message: "Admin access required." };

  if (!input.bookingId || input.businessAddress.trim().length < 8 ||
      (input.gstin.trim() && !/^[0-9A-Z]{15}$/.test(input.gstin.trim().toUpperCase())) ||
      ![20, 30, 50].includes(input.companyAdvancePercent)) {
    return { success: false, message: "Check the business address, GSTIN and advance percentage." };
  }

  const { data, error } = await supabase.rpc("admin_link_direct_shipper_load", {
    p_booking_id: input.bookingId,
    p_business_address: input.businessAddress.trim(),
    p_gstin: input.gstin.trim().toUpperCase() || null,
    p_company_advance_percent: input.companyAdvancePercent,
  });
  if (error) return { success: false, message: error.message };
  const result = data as { success?: boolean; message?: string; load_id?: string } | null;
  if (!result?.success || !result.load_id) {
    return { success: false, message: result?.message || "Shipper verification could not be completed." };
  }

  revalidatePath("/admin/guest-bookings");
  revalidatePath("/admin/loads");
  revalidatePath("/admin");
  revalidatePath("/company");
  return { success: true, message: result.message || "Shipper verified and original load linked.", loadId: result.load_id };
}
