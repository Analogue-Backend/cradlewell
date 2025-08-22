const moment = require("moment");
const { validate } = require("../Models/SlotAssignmentModel");

module.exports = {
    isValidPhoneNumber: (phone) => {
        if (!phone) {
            return 'Phone number is required';
        }

        if (typeof phone !== 'string') {
            return 'Phone number must be a string';
        }
        if (/^\s|\s$/.test(phone)) {
            return 'Phone number must not contain leading or trailing spaces';
        }

        phone = phone.trim();

        // if (/\s/.test(phone)) {
        //     return 'Phone number must not contain spaces';
        // }

        if (/[a-zA-Z]/.test(phone)) {
            return 'Phone number must not contain alphabets';
        }

        if (!/^\+?\d+$/.test(phone)) {
            return 'Phone number must not contain special characters';
        }

        if (phone.startsWith('+91')) {
            if (phone.length !== 13) {
                return 'Phone number with country code must be 13 digits long';
            }
            phone = phone.slice(3); // Remove +91 for further validation
        }

        if (!/^\d{10}$/.test(phone)) {
            return 'Phone number must be exactly 10 digits';
        }

        if (!/^[9876]/.test(phone)) {
            return 'Phone number must start with 9, 8, 7, or 6';
        }

        return null;
    },

    isValidAadhaarOrPanCard: (input) => {
        if (!input) {
            return 'Aadhaar/PAN number cannot be empty.';
        }

        const originalInput = input;
        const trimmedInput = input.trim().toUpperCase();

        if (originalInput !== trimmedInput) {
            return 'AdhaarOrPanNumber should not have leading or trailing spaces.';
        }

        const aadhaarRegex = /^[2-9][0-9]{11}$/;
        const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

        if (aadhaarRegex.test(trimmedInput)) {
            // Aadhaar is valid
            return null;
        }

        if (panRegex.test(trimmedInput)) {
            // PAN is valid
            return null;
        }

        // If it doesn't match either pattern
        return 'Invalid AadhaarOrPanNumber. Aadhaar must be 12 digits starting with 2-9, PAN must be 5 letters, 4 digits, 1 letter.';
    },

    validateInstagramId: (instagramId) => {

        if (!instagramId.startsWith('@')) {
            return "Instagram ID must start with '@'";
        }

        const username = instagramId.slice(1); // Remove '@' before validating
        const regex = /^(?!.*\.\.)(?!.*\.$)[a-zA-Z0-9._]{1,30}$/;

        if (!regex.test(username)) {
            return "Invalid Instagram username. Use only letters, numbers, underscores, and periods.";
        }

        return null;
    },

    validateAddress: (address) => {
        if (!address || typeof address !== 'string' || address.trim() === "") {
            return "Address is required.";
        }

        const trimmedAddress = address.trim();

        if (trimmedAddress.length < 4) {
            return "Address must be at least 4 characters long.";
        }

        if (trimmedAddress.length > 200) {
            return "Address must not exceed 200 characters.";
        }

        if (/^\d+$/.test(address)) {
            return 'Address cannot contain only numbers';
        }

        if (/^[^a-zA-Z0-9]+$/.test(address)) {
            return 'Address cannot contain only special characters';
        }
        // Allow letters, numbers, space, comma, dot, hyphen, and forward slash
        // const invalidChars = /[^a-zA-Z0-9\s,.\-\/]/;
        // if (invalidChars.test(trimmedAddress)) {
        //     return "Address contains invalid characters.";
        // }

        return null;
    },


    validatePincode: (pincode) => {
        if (!pincode || pincode.trim() === "") {
            return "Pincode is required";
        }

        if (typeof pincode !== 'string') {
            return "Pincode must be a string";
        }

        pincode = pincode.trim();

        if (/\s/.test(pincode)) {
            return "Pincode must not contain spaces";
        }

        if (!/^\d{6}$/.test(pincode)) {
            return "Pincode must be exactly 6 digits";
        }

        if (!/^[1-9]/.test(pincode)) {
            return "Pincode must not start with 0";
        }

        return null;
    },



    validateUpiId: (upiId) => {
        if (!upiId || typeof upiId !== "string" || upiId.trim() === "") {
            return "UPI ID is required";
        }

        const trimmedUpi = upiId.trim();

        // ✅ Full length check
        if (trimmedUpi.length < 6 || trimmedUpi.length > 50) {
            return "UPI ID must be between 6 and 50 characters";
        }

        // ✅ Must contain only one "@"
        const parts = trimmedUpi.split("@");
        if (parts.length !== 2) {
            return "UPI ID must be in the format username@bank";
        }

        const [username, bank] = parts;

        // ✅ Username must start with a letter or number
        if (!/^[a-zA-Z0-9]/.test(username)) {
            return "UPI ID username must start with a letter or number";
        }

        // ✅ Username allowed characters & length
        const usernameRegex = /^[a-zA-Z0-9.-_]{3,30}$/;
        if (!usernameRegex.test(username)) {
            return "Invalid UPI username. Only letters, numbers, dots and underscores allowed (3-30 chars)";
        }

        // ✅ Allowed bank handles
        const validBanks = [
            "ybl", "oksbi", "okhdfcbank", "okaxis", "okicici", "okpaytm", "upi", "ibl",
            "yesbank", "aubank", "idfc", "kotak", "boi", "barodampay", "airtel", "paytm",
            "okunionbank", "okbob", "okcanara", "okfederal", "okicicibank", "okhdfc", "okyesbank",
            "okidbi", "okpnb", "okboi", "okkotak", "oksaraswat", "okjkb", "okciti", "okscb",
            "okhsbc", "okdbs", "okrbl", "oksouthindian", "okindus"
        ];

        if (!validBanks.includes(bank.toLowerCase())) {
            return `Unsupported UPI handle: @${bank}`;
        }

        return null; // ✅ Valid
    },



    validEmail: (email) => {
        const trimmedEmail = email.trim();
        if (trimmedEmail.length === 0) {
            return "Email address is required and cannot be empty. Please provide a valid email address";
        }
        if (/^[!#$%&'*+/=?^_`{|}~.]/.test(trimmedEmail)) {
            return "Invalid email format. Email addresses cannot start with a special character or period. Please enter a valid email address.";
        }
        if (email !== trimmedEmail) {
            return "Email contains leading or trailing spaces";
        }
        if (!email || email.length === 0) {
            return "Invalid email";
        }
        if (email !== email.trim()) {
            return "Email contains leading or trailing spaces";
        }
        if (trimmedEmail !== trimmedEmail.toLowerCase()) {
            return "Email addresses are case-insensitive. Please enter the email address in lowercase.";
        }
        // const emailRegex = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/;
        // const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z][A-Za-z0-9-]*(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,4}$/;
        const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,6}$/;
        if (!emailRegex.test(trimmedEmail)) {
            return "Please provide a valid email address.";
        }
        const domainParts = trimmedEmail.split('@')[1]?.split('.');
        const tld = domainParts?.[domainParts.length - 1];

        if (!tld || !/^[a-zA-Z]{2,}$/.test(tld)) {
            return `Invalid top-level domain '${tld}'. TLD should be alphabetic and at least 2 characters.`;
        }
        // if (!emailRegex.test(trimmedEmail)) {
        //     const domainParts = trimmedEmail.split('@')[1]?.split('.');
        //     if (domainParts && domainParts.length > 2 && domainParts[domainParts.length - 2] === domainParts[domainParts.length - 1]) {
        //     }
        //     return { status: 400, error: "Invalid email", message: "Please provide a valid email address." };
        // }
        return false;
    },
    validateFirstName: (firstName) => {
        const nameRegex = /^[A-Za-z'-]+$/;
        const minLength = 3;
        const maxLength = 30;
        if (!firstName || firstName.trim().length === 0) {
            return "First name cannot be empty.";
        }
        if (firstName.length < minLength || firstName.length > maxLength) {
            return `First name should be between ${minLength} and ${maxLength} characters.`;
        }

        if (!nameRegex.test(firstName)) {
            return "First name should only contain letters, hyphens, and apostrophes.";
        }
        return null;
    },

    validateLastName: (lastName) => {
        const nameRegex = /^[A-Za-z]+$/; // Only letters
        const minLength = 2;
        const maxLength = 30;

        if (!lastName || lastName.trim().length === 0) {
            return "Last name cannot be empty.";
        }

        if (lastName.length < minLength || lastName.length > maxLength) {
            return `Last name should be between ${minLength} and ${maxLength} characters.`;
        }

        if (!nameRegex.test(lastName)) {
            return "Last name should only contain letters without hyphens or special characters.";
        }

        return null;
    },

    validateName: (name) => {
        const nameRegex = /^[A-Za-z'-]+(?: [A-Za-z'-]+)*$/; // Allows spaces between name parts
        const minLength = 3;
        const maxLength = 30;

        if (!name || name.trim().length === 0) {
            return "Name cannot be empty.";
        }

        const trimmedName = name.trim();

        if (trimmedName.length < minLength || trimmedName.length > maxLength) {
            return `Name should be between ${minLength} and ${maxLength} characters.`;
        }

        if (!nameRegex.test(trimmedName)) {
            return "Name should only contain letters, spaces, hyphens, and apostrophes.";
        }
        if (name !== trimmedName) {
            return "Name should not have leading or trailing spaces.";
        }

        return null;
    },

    validateGender: (gender) => {
        const validGenderOptions = ["male", "female", "non-binary", "others", "prefer not to say"];
        gender = gender.trim().toLowerCase();

        if (!gender || !validGenderOptions.includes(gender)) {
            return "Please select a valid gender.";
        }
        if (gender === "other") {
            return "Gender validated as: Other";
        }

        return null;
    },
    validatePassword: (newPassword) => {
        if (!newPassword) {
            return 'Password is required';
        }
        if (newPassword.includes(' ')) {
            return 'Password cannot have leading or trailing spaces';
        }
        if (typeof newPassword !== 'string') {
            return 'Password must be a string';
        }
        if (newPassword.length < 8) {
            return 'Password must be at least 8 characters';
        }

        if (newPassword.length > 13) {
            return 'Password must be less than 13 characters';
        }
        return null;
    },
    validateDOB: (dob) => {
        const dobPattern = /^([0-2][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/;
        if (!dobPattern.test(dob)) {
            return "Please enter a valid date in the format dd/mm/yyyy.";
        }
        const [day, month, year] = dob.split('/').map(Number);

        const date = new Date(year, month - 1, day);
        if (date.getDate() !== day || date.getMonth() !== month - 1 || date.getFullYear() !== year) {
            return "Please enter a valid date.";
        }
        const currentDate = new Date();
        const age = currentDate.getFullYear() - year;
        const monthDiff = currentDate.getMonth() + 1 - month;
        const dayDiff = currentDate.getDate() - day;
        if (age < 18 || (age === 18 && (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)))) {
            return "You must be at least 18 years old.";
        }

        return null;
    },
    requiredFeilds: (feilds) => {
        for (const [key, value] of Object.entries(feilds)) {
            if (!value) {
                return `${key} is required`;
            }
        }
        return null;
    },
    otpValidation: (otp) => {
        if (!otp) {
            return "Otp Required";
        }
        if (otp.length < 4) {
            return "otp should be 4 digits";
        }
        if (!/^\d+$/.test(otp)) {
            return "Invalid OTP";
        }
        return null;
    },
    imageValidation: async (image) => {
        const imagePath = sharp(image.buffer);
        const metadata = await imagePath.metadata();
        if (metadata.width !== 86 || metadata.height !== 86) {
            return "imaga width shoud be 86 × 86";
        }
    },


    // ✅ Name validation (alphabets + spaces, min/max length)
   // ✅ Improved name validation (handles spaces, unicode letters, min/max length)
validateName: (name, min = 2, max = 50) => {
    if (typeof name !== "string" || !name.trim()) {
        return "Name is required";
    }

    const trimmedName = name.trim();

    // Allow alphabets (including accented), spaces, apostrophes, and hyphens
    const regex = /^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/;

    if (!regex.test(trimmedName)) {
        return "Name must contain only alphabets, spaces, hyphens, or apostrophes";
    }

    if (trimmedName.length < min || trimmedName.length > max) {
        return `Name must be between ${min} and ${max} characters`;
    }

    return null; // ✅ Valid name
},


    // ✅ DOB validation
    validateDOB: (dob) => {
        if (!moment(dob, "YYYY-MM-DD", true).isValid()) {
            return "Invalid Date of Birth format (use YYYY-MM-DD)";
        }
        if (moment(dob).isAfter(moment())) {
            return "Date of Birth cannot be in the future";
        }
        return null;
    },

    // ✅ Aadhaar validation
    isValidAadhaar: (aadharNumber) => {
        if (!/^[0-9]{12}$/.test(aadharNumber)) {
            return "Aadhaar number must be exactly 12 digits";
        }
        return null;
    },

    // ✅ PAN validation (if you use it elsewhere)
    isValidPan: (panNumber) => {
        if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(panNumber)) {
            return "Invalid PAN number format";
        }
        return null;
    },

    // ✅ Phone number validation (India format: 10 digits)
    isValidPhoneNumber: (phone) => {
        if (!/^[6-9]\d{9}$/.test(phone)) {
            return "Invalid phone number format";
        }
        return null;
    },

    // ✅ Email validation
    validEmail: (email) => {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!re.test(email)) {
            return "Invalid email format";
        }
        return null;
    },

    validateVaccine: (vaccine) => {
        if (!vaccine || typeof vaccine !== 'string' || vaccine.trim() === "") {
            return "Vaccine name is required.";
        }
        const trimmedVaccine = vaccine.trim();
        if (trimmedVaccine.length < 2 || trimmedVaccine.length > 50) {
            return "Vaccine name must be between 2 and 50 characters.";
        }
        if (/[^a-zA-Z0-9\s]/.test(trimmedVaccine)) {
            return "Vaccine name can only contain letters, numbers, and spaces.";
        }
        return null;
    },

    // ✅ Number validation (with field name + min/max)
    isNumber: (value, min = 0, max = Number.MAX_SAFE_INTEGER, fieldName = "Value") => {
        const num = Number(value);

        if (isNaN(num)) return `${fieldName} must be a number`;
        if (num < min || num > max) return `${fieldName} must be between ${min} and ${max}`;

        return null; // no error
    },


    // ✅ Boolean validation
    isBoolean: (value) => {
        if (value !== true && value !== false && value !== "true" && value !== "false") {
            return "Value must be true or false";
        }
        return null;
    },

    // ✅ String validation with min/max
    validateString: (value, min = 1, max = 255) => {
        if (typeof value !== "string") return "Value must be a string";
        if (value.length < min || value.length > max) {
            return `Value must be between ${min} and ${max} characters`;
        }
        return null;
    },

    // ✅ Enum validation
    isIn: (value, allowedValues) => {
        if (!allowedValues.includes(value)) {
            return `Value must be one of: ${allowedValues.join(", ")}`;
        }
        return null;
    },
}

