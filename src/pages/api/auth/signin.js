import { getSupabase } from "@/utils/database";
import * as jwt from "jsonwebtoken";

export default async function handler(req, res) {
    try {
        if (req.method !== "POST") {
            res.status(400).json({
                success: false,
                message: "Invalid Request Type",
            });
            return;
        }

        const { phone, otp } = req.body;

        if (!phone || !otp) {
            res.status(403).json({
                success: false,
                message: "Phone and OTP are requrired.",
            });
            return;
        }

        const supabase = getSupabase();
        const { data: user, error: fetchError } = await supabase
            .from("users")
            .select("*")
            .eq("phone", phone)
            .maybeSingle();

        if (fetchError) {
            throw fetchError;
        }

        if (!user) {
            res.status(403).json({ success: false, message: "User not found" });
            return;
        }

        if (user.is_verified === false) {
            res.status(403).json({
                success: false,
                message: "User not verified",
            });
            return;
        }

        if (user.otp !== otp) {
            res.status(403).json({
                success: false,
                message: "Invalid OTP",
            });
            return;
        }

        const token = jwt.sign(
            {
                phone: user.phone,
            },
            process.env.NEXT_PUBLIC_ARGON_SECRET || "Hello@World",
            {
                expiresIn: "7d",
            },
        );

        await supabase
            .from("users")
            .update({
                otp: null,
                updated_at: new Date().toISOString(),
            })
            .eq("phone", phone);

        res.status(200).json({
            success: true,
            message: "User Signed in successfully.",
            token,
        });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message || error });
    }
}
