import { getSupabase } from "@/utils/database";
import { createMessage } from "@/utils/message";
import { phoneValidation } from "@/utils/middleware/phone";
import { customAlphabet } from "nanoid";

export default async function handler(req, res) {
    if (req.method === "POST") {
        try {
            const { phone } = req.body;
            if (!phone) {
                return res
                    .status(404)
                    .json({ success: false, error: "Phone number missing" });
            }
            const nanoid = customAlphabet("0987654321", 6);
            const otp = nanoid();
            if (!phoneValidation({ phone })) {
                return res
                    .status(400)
                    .json({ success: false, error: "Invalid phone number" });
            }
            createMessage(otp, "+91" + phone);

            const supabase = getSupabase();
            const { error: updateError } = await supabase
                .from("users")
                .update({
                    otp,
                    updated_at: new Date().toISOString(),
                })
                .eq("phone", phone);

            if (updateError) {
                throw updateError;
            }

            res.status(200).json({
                success: true,
                phone,
                message: "OTP sent successfully",
            });
        } catch (error) {
            res.status(400).json({ success: false, error: error.message || error });
        }
    }
}
