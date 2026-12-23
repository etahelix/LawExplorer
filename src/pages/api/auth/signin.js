import { getSupabase } from "@/utils/database";
import { signAuthToken } from "@/utils/auth";

export default async function handler(req, res) {
    try {
        if (req.method !== "POST") {
            return res.status(405).json({
                success: false,
                message: "Method Not Allowed",
            });
        }

        const cleanPhone = String(req.body?.phone || "").replace(/\D/g, "");
        const cleanOtp = String(req.body?.otp || "").trim();

        if (!cleanPhone || !cleanOtp) {
            return res.status(400).json({
                success: false,
                message: "Phone number and OTP are required.",
            });
        }

        const supabase = getSupabase();
        const { data: userRecord, error: fetchError } = await supabase
            .from("users")
            .select("*")
            .eq("phone", cleanPhone)
            .maybeSingle();

        if (fetchError) {
            throw fetchError;
        }

        if (!userRecord) {
            return res.status(404).json({
                success: false,
                message: "User not found. Please sign up first.",
            });
        }

        if (String(userRecord.otp || "") !== cleanOtp) {
            return res.status(401).json({
                success: false,
                message: "Invalid OTP. Please check and try again.",
            });
        }

        await supabase
            .from("users")
            .update({
                otp: null,
                is_verified: true,
                updated_at: new Date().toISOString(),
            })
            .eq("phone", cleanPhone);

        const user = {
            name: userRecord.name || "Citizen",
            phone: userRecord.phone,
        };
        const token = signAuthToken(user);

        return res.status(200).json({
            success: true,
            message: "Signed in successfully.",
            token,
            user,
        });
    } catch (error) {
        return res
            .status(400)
            .json({ success: false, message: error.message || String(error) });
    }
}
