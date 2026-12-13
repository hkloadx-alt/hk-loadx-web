import { NextResponse } from "next/server";
import { supabase } from "../../../lib/supabase";

export async function GET() {
	const { error } = await supabase.from("profiles").select("id").limit(1);

	if (error) {
		return NextResponse.json(
			{ success: false, message: error.message },
			{ status: 500 }
		);
	}

	return NextResponse.json({
		success: true,
		message: "HK LOADX Supabase Connection Successful",
	});
}
