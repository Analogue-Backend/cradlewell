const nodemailer = require('nodemailer');

const sentPasswordMail = async (generatePassword, email) => {
    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: "sravanivoggu123@gmail.com",
            pass: "rcuy pnez bxyl bjby" 
        }
    });

    const mailOptions = {
        from: "sravanivoggu123@gmail.com",
        to: email,
        subject: "Cradlewell - Your New Password",
        html: `
        <div style="font-family: Arial, sans-serif; color: #333; padding: 20px; line-height: 1.6;">
            <h2 style="color: #5F47FF;">Temporary Password</h2>
            <p>Dear Admin,</p>
            <p>Your new temporary password is:</p>
            <p style="font-size: 22px; background-color: #f4f4f4; color: #000; padding: 12px; border-radius: 6px; text-align: center; font-weight: bold;">
                ${generatePassword}
            </p>
            <p>You can use this password to log in. For security reasons, we strongly recommend that you update your password immediately after logging in from your profile settings.</p>
            
            <hr style="margin: 30px 0; border: none; border-top: 1px solid #ddd;">

            <h3 style="color: #5F47FF;">Cradlewell</h3>
            <p>Experience premium, compassionate care designed for the modern Indian family. We're more than just nurses; we're your partners in early parenthood.</p>

            <ul style="margin: 15px 0; padding-left: 20px;">
                <li><strong>Hospital-Grade Expertise:</strong> Certified nurses bring medical knowledge and best practices to your home.</li>
                <li><strong>Personalized Care Plans:</strong> Support tailored to your recovery needs and your baby’s development.</li>
                <li><strong>Flexible Scheduling (Daily & Overnight):</strong> Options that fit your family’s rhythm.</li>
                <li><strong>Continuous WhatsApp Support:</strong> Stay connected with your care team anytime.</li>
                <li><strong>Holistic Well-being Focus:</strong> We care for your physical recovery, emotional balance, and family adjustment.</li>
                <li><strong>Trusted & Vetted Professionals:</strong> All nurses undergo rigorous checks and training for peace of mind.</li>
            </ul>

            <p>Thank you for choosing <strong>Cradlewell</strong>.</p>
            <p style="margin-top: 20px;">Best regards,<br><strong>The Cradlewell Team</strong></p>
        </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        console.log(error.message);
        return false;
    }
};

module.exports = sentPasswordMail;
