import { getSupabase } from "@/utils/database";
import { createMessage } from "@/utils/message";
import { phoneValidation } from "@/utils/middleware/phone";
import { customAlphabet } from "nanoid";

export default async function handler(req, res) {
    try {
        if (req.method !== "POST") {
            return res.status(405).json({
                success: false,
                message: "Method Not Allowed",
            });
        }

        const cleanName = String(req.body?.name || "").trim();
        const cleanPhone = String(req.body?.phone || "").replace(/\D/g, "");

        if (!cleanName || !cleanPhone) {
            return res.status(400).json({
                success: false,
                message: "Name and 10-digit Phone Number are required.",
            });
        }

        if (!phoneValidation({ phone: cleanPhone })) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid 10-digit phone number.",
            });
        }

        const supabase = getSupabase();
        const { data: existingUser, error: fetchError } = await supabase
            .from("users")
            .select("id")
            .eq("phone", cleanPhone)
            .maybeSingle();

        if (fetchError) {
            throw fetchError;
        }

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Phone number is already registered. Please sign in.",
            });
        }

        const nanoid = customAlphabet("0987654321", 6);
        const otp = nanoid();
        const smsResult = await createMessage(otp, "+91" + cleanPhone);

        const now = new Date().toISOString();
        const { error: insertError } = await supabase.from("users").insert({
            name: cleanName,
            phone: cleanPhone,
            otp,
            is_verified: false,
            created_at: now,
            updated_at: now,
        });

        if (insertError) {
            return res.status(500).json({
                success: false,
                message: "Could not create account.",
                error: insertError.message,
            });
        }

        return res.status(200).json({
            success: true,
            phone: cleanPhone,
            message: smsResult?.skipped
                ? "Account created. SMS service is not configured, use the verification code shown below."
                : "Account created and OTP sent.",
            ...(smsResult?.skipped ? { devOtp: otp } : {}),
        });
    } catch (error) {
        return res
            .status(400)
            .json({ success: false, message: error.message || String(error) });
    }
}
