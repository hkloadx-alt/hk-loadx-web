
import { NextResponse } from "next/server";
import { supabase } from "../../../lib/supabase";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const { enquiryType, fullName, mobile, email, message } = body;

    if (!enquiryType || !fullName || !mobile || !message) {
      return NextResponse.json(
        { success: false, message: "Please fill all required fields." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("enquiries")
      .insert([
        {
          enquiry_type: enquiryType,
          full_name: fullName,
          mobile: mobile,
          email: email || null,
message: message,
status: "New",
        },
      ]);

    if (error) {
      console.error("Enquiry insert error:", error);
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Enquiry submitted successfully!",
      data,
    });
  } catch (error) {
    console.error("Enquiry API error:", error);
    return NextResponse.json(
      { success: false, message: "Something went wrong." },
      { status: 500 }
    );
  }
}
