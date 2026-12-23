import { getSupabase } from "@/utils/database";
import { signAuthToken } from "@/utils/auth";

export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res
            .status(405)
            .json({ success: false, message: "Method Not Allowed" });
    }
    try {
        const cleanPhone = String(
            req.query?.phone || req.body?.phone || "",
        ).replace(/\D/g, "");
        const cleanOtp = String(req.body?.otp || "").trim();

        if (!cleanPhone || !cleanOtp) {
            return res.status(400).json({
                success: false,
                message: "Phone number and OTP are required.",
            });
        }

        const supabase = getSupabase();
        const { data: validity, error: fetchError } = await supabase
            .from("users")
            .select("*")
            .eq("phone", cleanPhone)
            .maybeSingle();

        if (fetchError) {
            throw fetchError;
        }

        if (!validity) {
            return res.status(404).json({
                success: false,
                message: "Account not found. Please sign up first.",
            });
        }
        if (cleanOtp !== String(validity.otp || "")) {
            return res
                .status(400)
                .json({ success: false, message: "Invalid OTP. Please try again." });
        }

        await supabase
            .from("users")
            .update({
                updated_at: new Date().toISOString(),
                is_verified: true,
                otp: null,
            })
            .eq("phone", cleanPhone);

        const user = {
            name: validity.name || "Citizen",
            phone: cleanPhone,
        };
        const token = signAuthToken(user);

        return res.status(200).json({
            success: true,
            message: "OTP verified successfully.",
            token,
            user,
        });
    } catch (error) {
        return res
            .status(400)
            .json({ success: false, message: error.message || String(error) });
    }
}
