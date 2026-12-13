
import { NextResponse } from "next/server";
import { supabase } from "../../../lib/supabase";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const { enquiryType, fullName, mobile, email, message } = body;

    if (
      !["Company", "Driver", "Transporter", "Other"].includes(enquiryType) ||
      !fullName?.trim() ||
      !mobile?.trim() ||
      !message?.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "Please fill all required fields." },
        { status: 400 }
      );
    }

    const { error } = await supabase.from("enquiries").insert({
      enquiry_type: enquiryType,
      full_name: fullName.trim(),
      mobile: mobile.trim(),
      email: email?.trim() || null,
      message: message.trim(),
    });

    if (error) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Your enquiry has been submitted successfully.",
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Unable to submit enquiry." },
      { status: 500 }
    );
  }
}
