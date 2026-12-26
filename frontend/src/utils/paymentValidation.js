export function formatCardNumber(value) {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

export function formatExpiry(value) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function detectCardBrand(cardNumber) {
  const digits = cardNumber.replace(/\D/g, "");
  if (/^4/.test(digits)) return "Visa";
  if (/^5[1-5]/.test(digits) || /^2(2[2-9]|[3-6]\d|7[01]|720)/.test(digits)) {
    return "Mastercard";
  }
  if (/^3[47]/.test(digits)) return "Amex";
  if (/^(60|65|81|82|508)/.test(digits)) return "RuPay";
  return "Card";
}

export function luhnCheck(cardNumber) {
  const digits = cardNumber.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) return false;

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

export function validateCardDetails({ name, number, expiry, cvv }) {
  const errors = {};
  const digits = number.replace(/\D/g, "");

  if (!name.trim() || name.trim().length < 2) {
    errors.name = "Enter the cardholder name.";
  }

  if (digits.length < 13 || !luhnCheck(digits)) {
    errors.number = "Invalid card number (failed Luhn check).";
  }

  const expiryMatch = expiry.match(/^(\d{2})\/(\d{2})$/);
  if (!expiryMatch) {
    errors.expiry = "Use MM/YY format.";
  } else {
    const month = Number(expiryMatch[1]);
    const year = 2000 + Number(expiryMatch[2]);
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    if (month < 1 || month > 12) {
      errors.expiry = "Month must be between 01 and 12.";
    } else if (year < currentYear || (year === currentYear && month < currentMonth)) {
      errors.expiry = "This test card is expired.";
    }
  }

  if (!/^\d{3,4}$/.test(cvv.trim())) {
    errors.cvv = "CVV must be 3 or 4 digits.";
  }

  return errors;
}

export function validateUpiId(upiId) {
  const cleaned = upiId.trim();
  if (!cleaned) return "Enter a test UPI ID (e.g. success@upi).";
  if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(cleaned)) {
    return "Invalid UPI ID format. Example: yourname@upi";
  }
  return "";
}

export function generateId(prefix) {
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  const timePart = Date.now().toString().slice(-4);
  return `${prefix}_${timePart}${randomPart}`;
}
