"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";

export async function saveGuestBookingQuote(
  bookingId: string,
  companyQuote: number,
  driverPayout: number,
  validityDays: number
) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, message: "Please login again." };

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_hkloadx_admin");
  if (adminError || isAdmin !== true) return { success: false, message: "Admin access required." };

  if (!bookingId || !Number.isFinite(companyQuote) || companyQuote <= 0 ||
      !Number.isFinite(driverPayout) || driverPayout <= 0 ||
      !Number.isInteger(validityDays) || validityDays < 1 || validityDays > 30) {
    return { success: false, message: "Enter valid quote, payout and validity (1–30 days)." };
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
    .select("id")
    .maybeSingle();

  if (error) return { success: false, message: error.message };
  if (!data) return { success: false, message: "Booking is no longer editable. Refresh and check its status." };

  revalidatePath("/admin/guest-bookings");
  return { success: true, message: "Quote and driver payout saved. Customer quote is now marked as quoted." };
}
