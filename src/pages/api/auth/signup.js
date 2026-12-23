import { getSupabase } from "@/utils/database";
import { createMessage } from "@/utils/message";
import { customAlphabet } from "nanoid";

export default async function handler(req, res) {
    try {
        if (req.method !== "POST") {
            res.status(400).json({
                success: false,
                message: "Invalid Request Type",
            });
            return;
        }

        const { name, phone } = req.body;

        if (!name || !phone) {
            res.status(403).json({
                success: false,
                message: "Name and Phone are requrired.",
            });
            return;
        }

        const supabase = getSupabase();
        const { data: existingUser, error: fetchError } = await supabase
            .from("users")
            .select("id")
            .eq("phone", phone)
            .maybeSingle();

        if (fetchError) {
            throw fetchError;
        }

        if (existingUser) {
            res.status(403).json({
                success: false,
                message: "Phone number already taken.",
            });
            return;
        }

        const nanoid = customAlphabet("0987654321", 6);
        const otp = nanoid();
        createMessage(otp, "+91" + phone);

        const now = new Date().toISOString();
        const { error: insertError } = await supabase.from("users").insert({
            name,
            phone,
            otp,
            is_verified: false,
            created_at: now,
            updated_at: now,
        });

        if (insertError) {
            res.status(500).json({
                success: false,
                message: "Something went wrong.",
                error: insertError.message,
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: "User created successfully.",
        });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message || error });
    }
}
