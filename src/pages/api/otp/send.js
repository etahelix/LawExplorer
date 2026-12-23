import { getSupabase } from "@/utils/database";
import { createMessage } from "@/utils/message";
import { phoneValidation } from "@/utils/middleware/phone";
import { customAlphabet } from "nanoid";

export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res
            .status(405)
            .json({ success: false, message: "Method Not Allowed" });
    }
    try {
        const cleanPhone = String(req.body?.phone || "").replace(/\D/g, "");
        if (!cleanPhone) {
            return res
                .status(400)
                .json({ success: false, message: "Phone number is required." });
        }
        if (!phoneValidation({ phone: cleanPhone })) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid 10-digit phone number.",
            });
        }

        const supabase = getSupabase();
        const { data: user, error: fetchError } = await supabase
            .from("users")
            .select("*")
            .eq("phone", cleanPhone)
            .maybeSingle();

        if (fetchError) {
            throw fetchError;
        }

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Account not found for this number. Please sign up first.",
            });
        }

        const nanoid = customAlphabet("0987654321", 6);
        const otp = nanoid();
        const smsResult = await createMessage(otp, "+91" + cleanPhone);

        const { error: updateError } = await supabase
            .from("users")
            .update({
                otp,
                updated_at: new Date().toISOString(),
            })
            .eq("phone", cleanPhone);

        if (updateError) {
            throw updateError;
        }

        return res.status(200).json({
            success: true,
            phone: cleanPhone,
            message: smsResult?.skipped
                ? "SMS service is not configured. Use the verification code shown below."
                : "OTP sent successfully.",
            ...(smsResult?.skipped ? { devOtp: otp } : {}),
        });
    } catch (error) {
        return res
            .status(400)
            .json({ success: false, message: error.message || String(error) });
    }
}
