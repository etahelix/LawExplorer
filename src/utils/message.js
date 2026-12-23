import twilio from "twilio";

export const createMessage = async (body, to) => {
    const accountSid =
        process.env.TWILIO_ACCOUNT_SID ||
        process.env.NEXT_PUBLIC_TWILIO_ACCOUNT_SID;
    const authToken =
        process.env.TWILIO_AUTH_TOKEN ||
        process.env.NEXT_PUBLIC_TWILIO_AUTH_TOKEN;
    const messagingServiceSid =
        process.env.TWILIO_MESSAGING_SERVICE_SID ||
        process.env.NEXT_PUBLIC_TWILIO_MESSAGING_SERVICE_SID;

    if (
        !accountSid ||
        !accountSid.startsWith("AC") ||
        !authToken ||
        !messagingServiceSid
    ) {
        console.warn("Twilio not configured — skipping SMS delivery.");
        return { skipped: true };
    }

    const client = twilio(accountSid, authToken);
    return client.messages.create({
        body: `Your OTP is ${body}`,
        messagingServiceSid,
        to,
    });
};
