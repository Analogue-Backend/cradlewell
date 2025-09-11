const nodemailer=require('nodemailer')
const sentMail=async(generatedOtp,email)=>{
            const transporter = nodemailer.createTransport({
                service: "gmail",
                auth: {
                    user: "sravanivoggu64@gmail.com",
                    pass: "qjlp hcqs ifys crkl"
                }
            });
            const mailOptions = {
                from: "sravanivoggu64@gmail.com",
                to: email,
                subject: "VERIFICATION MAIL",
                html: `
                <h2 style="color: #333;">OTP Verification</h2>
                <p>Dear User,</p>
                <p>Your one-time password (OTP) is:</p>
                <p style="font-size: 24px; background-color: #ffffff; color: #000000; padding: 10px; border-radius: 5px; text-align: center;">
                    ${generatedOtp}
                </p>
                <p>Please, Don't share your OTP with anyone. It is valid for only 10 minutes.</p>
                <p>Thank you for using EduConnect.</p>
                <p>Best regards,</p>
                <p><strong>The EduConnect Team</strong></p>
                `};
            try {
                await transporter.sendMail(mailOptions);
                return true
            } catch (error) {
                console.log(error);
               return false
            }
}
module.exports=sentMail;