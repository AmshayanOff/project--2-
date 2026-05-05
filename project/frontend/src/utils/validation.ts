/**
 * Validation utilities for form data
 */

export const VALIDATION_RULES = {
  name: {
    minLength: 2,
    maxLength: 50,
    pattern: /^[a-zA-Z\s'-]+$/,
    error: "Name must be 2-50 characters and contain only letters, spaces, hyphens, and apostrophes"
  },
  phone: {
    pattern: /^\+94\s\d{2}\s\d{3}\s\d{4}$/,
    error: "Phone must be in format: +94 XX XXX XXXX"
  },
  email: {
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    error: "Invalid email format"
  },
  birthday: {
    minAge: 16,
    maxAge: 120,
    error: "Age must be between 16 and 120 years"
  },
  gender: {
    validValues: ["Male", "Female", "Other", "Prefer not to say"],
    error: "Invalid gender selection"
  }
};

export const validateName = (name: string): { valid: boolean; error?: string } => {
  if (!name?.trim()) return { valid: false, error: "Name is required" };
  if (name.length < VALIDATION_RULES.name.minLength || name.length > VALIDATION_RULES.name.maxLength) {
    return { valid: false, error: VALIDATION_RULES.name.error };
  }
  if (!VALIDATION_RULES.name.pattern.test(name)) {
    return { valid: false, error: VALIDATION_RULES.name.error };
  }
  return { valid: true };
};

export const validatePhone = (phone: string): { valid: boolean; error?: string } => {
  if (!phone?.trim()) return { valid: false, error: "Phone is required" };
  if (!VALIDATION_RULES.phone.pattern.test(phone)) {
    return { valid: false, error: VALIDATION_RULES.phone.error };
  }
  return { valid: true };
};

export const formatPhone = (value: string): string => {
  // Remove all non-digits
  const digits = value.replace(/\D/g, '');
  
  // If it doesn't start with 94, assume it's Sri Lankan number
  let formatted = digits.startsWith('94') ? digits : '94' + digits;
  
  // Remove leading 0 if present after 94
  if (formatted.startsWith('940')) {
    formatted = '94' + formatted.slice(3);
  }
  
  // Format as +94 XX XXX XXXX
  if (formatted.length >= 12) {
    return '+' + formatted.slice(0, 2) + ' ' + formatted.slice(2, 4) + ' ' + formatted.slice(4, 7) + ' ' + formatted.slice(7, 11);
  }
  
  return '+' + formatted;
};

export const validateBirthday = (date: string): { valid: boolean; error?: string } => {
  if (!date) return { valid: true }; // Optional field
  
  const birthDate = new Date(date);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  if (age < VALIDATION_RULES.birthday.minAge || age > VALIDATION_RULES.birthday.maxAge) {
    return { valid: false, error: VALIDATION_RULES.birthday.error };
  }
  
  return { valid: true };
};

export const validateGender = (gender: string): { valid: boolean; error?: string } => {
  if (!gender) return { valid: true }; // Optional
  if (!VALIDATION_RULES.gender.validValues.includes(gender)) {
    return { valid: false, error: VALIDATION_RULES.gender.error };
  }
  return { valid: true };
};
