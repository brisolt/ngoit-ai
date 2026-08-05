import { NextResponse } from "next/server";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

export async function GET(req: Request) {
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });

    const {
        data: { user },
        error: userError
    } = await supabase.auth.getUser();

    if (userError || !user) {
        return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const { data, error: subError } = await supabase
        .from("SubscriptionData")
        .select()
        .eq("UserID", user.id)
        .eq("active", true)
        .single();

    if (subError) {
        return NextResponse.json({ priceId: "price_free" });
    }

    const planID = data.PlanID === "prod_SCDAG5bbwtuJl9" ? "price_pro" : data.PlanID === "prod_SCDAzZRJJeMobA" ? "price_basic" : "price_free"
    
    return NextResponse.json({ priceId: planID });
}
