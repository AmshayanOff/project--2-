/**
 * Backend validation middleware for user profile updates
 */

const validateProfileUpdate = (data) => {
  const errors = {};

  // Name validation
  if (data.name !== undefined) {
    if (!data.name || typeof data.name !== 'string') {
      errors.name = "Name is required";
    } else if (data.name.trim().length < 2) {
      errors.name = "Name must be at least 2 characters";
    } else if (data.name.length > 50) {
      errors.name = "Name must not exceed 50 characters";
    } else if (!/^[a-zA-Z\s'-]+$/.test(data.name)) {
      errors.name = "Name contains invalid characters";
    }
  }

  // Phone validation
  if (data.phone !== undefined && data.phone !== null && data.phone !== "") {
    if (typeof data.phone !== 'string') {
      errors.phone = "Phone must be a string";
    } else {
      // Accept +94 followed by digits (flexible spacing)
      const phoneClean = data.phone.replace(/\s/g, '');
      if (!/^\+94\d{9}$/.test(phoneClean)) {
        errors.phone = "Phone format invalid: must be +94 followed by 9 digits";
      }
    }
  }

  // Birthday validation
  if (data.birthday !== undefined && data.birthday !== null && data.birthday !== "") {
    const birthDate = new Date(data.birthday);
    if (isNaN(birthDate.getTime())) {
      errors.birthday = "Invalid date format";
    } else {
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();

      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }

      if (age < 16) {
        errors.birthday = "User must be at least 16 years old";
      } else if (age > 120) {
        errors.birthday = "Invalid age";
      }
    }
  }

  // Gender validation
  if (data.gender !== undefined && data.gender !== "") {
    const validGenders = ["Male", "Female", "Other", "Prefer not to say"];
    if (!validGenders.includes(data.gender)) {
      errors.gender = "Invalid gender selection";
    }
  }

  // Language validation
  if (data.language !== undefined) {
    const validLanguages = ["English", "සිංහල", "தமிழ்"];
    if (!validLanguages.includes(data.language)) {
      errors.language = "Invalid language selection";
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
};

module.exports = { validateProfileUpdate };
