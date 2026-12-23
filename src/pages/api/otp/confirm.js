import { getSupabase } from "@/utils/database";
import * as jwt from "jsonwebtoken";

export default async function handler(req, res) {
    if (req.method == "POST") {
        try {
            const { phone } = req.query;
            const { otp } = req.body;

            const supabase = getSupabase();
            const { data: validity, error: fetchError } = await supabase
                .from("users")
                .select("*")
                .eq("phone", phone)
                .maybeSingle();

            if (fetchError) {
                throw fetchError;
            }

            if (!validity) {
                return res.status(400).json({
                    success: false,
                    error: "Signup using the correct method!",
                });
            }
            if (otp != validity.otp) {
                return res
                    .status(400)
                    .json({ success: false, error: "Invalid OTP" });
            }

            await supabase
                .from("users")
                .update({
                    updated_at: new Date().toISOString(),
                    is_verified: true,
                    otp: null,
                })
                .eq("phone", phone);

            const token = jwt.sign(
                {
                    phone: phone,
                },
                process.env.NEXT_PUBLIC_ARGON_SECRET || "Hello@World",
                {
                    expiresIn: "7d",
                },
            );
            res.status(200).json({
                success: true,
                message: "OTP Verified",
                token,
            });
        } catch (error) {
            res.status(400).json({ success: false, error: error.message || error });
        }
    }
}
