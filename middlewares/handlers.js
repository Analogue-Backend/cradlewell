const jwt = require('jsonwebtoken');
const nodemailer= require("nodemailer");
const axios = require('axios')
const moment = require('moment')

const generateOtp = () => {
    return Math.floor(1000 + Math.random() * 9000);
}

const generatePassword =(length = 12) => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+";
    let password = "";
    for (let i = 0; i < length; i++) {
        const randomIndex = Math.floor(Math.random() * chars.length);
        password += chars[randomIndex];
    }

    return password;
}
const sendOtp = async(otp, phone) => {
  try {
    const otpExpiry = new Date();
    otpExpiry.setMinutes(otpExpiry.getMinutes() + 30);
    const params = {
        authkey: process.env.MSG91_AUTH_KEY,
        mobiles: `${phone}`,
       message: `Your one time passcode ${otp}.Thank you for choosing Care Cradle
-TENDERKIN WELLNESS PRIVATE LIMITED`,
        sender: process.env.SENDER_ID,
        route: '4',
        country: '91',
        DLT_TE_ID: process.env.DLT_TEMPLATE_ID,
    };
    const response = await axios.post('https://api.msg91.com/api/sendhttp.php', null, { params });
  
    if (response.status === 200) {
      console.log("otpsent")
        return {
            message: "Otp sent successfully",
            otp: otp,
        };
    }
    return { error: "Failed to send OTP or create user" };
} catch (error) {
    console.log(error);
    return {error:"Failed To send OTP"}
}
}

function validateImage(filePath) {
    const validImageTypes = ['.jpg', '.jpeg', '.png', '.gif'];
    const maxFileSize = 10 * 1024 * 1024; // 10MB

    // Check if the file exists
    if (!fs.existsSync(filePath)) {
        throw new Error('File not found');
    }

    const stats = fs.statSync(filePath);
    const fileSize = stats.size;

    // Get the file extension
    const extname = path.extname(filePath).toLowerCase();

    // Check image type
    if (!validImageTypes.includes(extname)) {
        throw new Error('Invalid image format');
    }

    // Check file size
    if (fileSize > maxFileSize) {
        throw new Error('File size exceeds the limit');
    }

    return true; // If all validations pass
}

function validateAudio(filePath) {
    const validAudioTypes = ['audio/mpeg', 'audio/wav', 'audio/ogg'];
    const maxFileSize = 20 * 1024 * 1024; // 20MB

    // Check if the file exists
    if (!fs.existsSync(filePath)) {
        throw new Error('File not found');
    }

    const stats = fs.statSync(filePath);
    const fileSize = stats.size;

    // Get the MIME type
    const mimeType = path.extname(filePath).toLowerCase();

    // Check MIME type
    if (!validAudioTypes.includes(mimeType)) {
        throw new Error('Invalid audio format');
    }

    // Check file size
    if (fileSize > maxFileSize) {
        throw new Error('File size exceeds the limit');
    }

    return true; // If all validations pass
}

function validateVideo(filePath) {
    const validVideoTypes = ['video/mp4', 'video/webm', 'video/ogg'];
    const maxFileSize = 50 * 1024 * 1024; // 50MB

    // Check if the file exists
    if (!fs.existsSync(filePath)) {
        throw new Error('File not found');
    }

    const stats = fs.statSync(filePath);
    const fileSize = stats.size;

    // Get the MIME type
    const mimeType = path.extname(filePath).toLowerCase();

    // Check MIME type
    if (!validVideoTypes.includes(mimeType)) {
        throw new Error('Invalid video format');
    }

    // Check file size
    if (fileSize > maxFileSize) {
        throw new Error('File size exceeds the limit');
    }

    // Optional: Check video duration (if using a library like 'fluent-ffmpeg')
    // Here we can check the duration of the video if needed

    return true; // If all validations pass
}

const dateFormater = (date) => {
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear(); // Get the full year
    return `${year}-${month}-${day}`
}

const transport =nodemailer.createTransport({
    service:"gmail",
    auth: {
        user: "swarnachityala16@gmail.com",
        pass: "kojk kjqe xico iyys",
      },
})
const sendEmails=async(to,subject,otp,type="forgetPassword")=>{
let message;

switch (type) {
    case 'forgetPassword':
      message = `
        <p>Hello,</p>
        <p>You requested to reset your password. Your One-Time Password (OTP) for resetting your password is:</p>
        <div class="otp-code">${otp}</div>
        <p>Please use this OTP to complete your password reset process. The OTP is valid for 5 minutes only.</p>
      `;
      break;
}

const mailOptions = {
    from: process.env.EMAIL_USER,
    to,
    subject,
    html: `
      <html>
        <head>
          <style>
            body {
              font-family: Arial, sans-serif;
              color: #333;
              background-color: #f4f4f4;
              margin: 0;
              padding: 20px;
            }
            .container {
              background-color: #ffffff;
              padding: 30px;
              border-radius: 8px;
              box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
              max-width: 600px;
              margin: 0 auto;
            }
            .header {
              text-align: center;
              font-size: 24px;
              color: #142F40;
              margin-bottom: 20px;
            }
            .otp-code {
              font-size: 36px;
              font-weight: bold;
              color: #142F40;
              text-align: center;
              margin: 20px 0;
            }
            .footer {
              font-size: 14px;
              color: #777;
              text-align: center;
              margin-top: 30px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">${subject}</div>
            ${message}
            <div class="footer">
              <p>If you did not request this, please ignore this email.</p>
            </div>
          </div>
        </body>
      </html>
    `,
  };
 try{
 console.log("your otp",otp)
  await transport.sendMail(mailOptions);
 }catch(error){
  console.log("send mail",error)
  throw error;
 }
}




module.exports = {
    generateOtp,
    sendOtp,
    sendEmails,
    dateFormater,
    generatePassword 
    
}