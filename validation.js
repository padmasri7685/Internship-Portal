const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9\s().-]{7,20}$/;

function requiredText(value, field, maxLength, errors) {
  if (typeof value !== "string" || value.trim().length === 0) {
    errors[field] = "This field is required.";
    return "";
  }

  const normalized = value.trim();
  if (normalized.length > maxLength) {
    errors[field] = `Must be ${maxLength} characters or fewer.`;
  }
  return normalized;
}

function validateInternship(input) {
  const errors = {};
  const fields = {
    title: requiredText(input.title, "title", 120, errors),
    company: requiredText(input.company, "company", 100, errors),
    location: requiredText(input.location, "location", 100, errors),
    category: requiredText(input.category, "category", 60, errors),
    stipend: requiredText(input.stipend, "stipend", 80, errors),
    duration: requiredText(input.duration, "duration", 60, errors),
    description: requiredText(input.description, "description", 3000, errors),
  };

  let deadline = null;
  if (input.deadline !== undefined && input.deadline !== null && input.deadline !== "") {
    if (typeof input.deadline !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(input.deadline)) {
      errors.deadline = "Use a valid date in YYYY-MM-DD format.";
    } else {
      const parsed = new Date(`${input.deadline}T00:00:00.000Z`);
      if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== input.deadline) {
        errors.deadline = "Use a valid date in YYYY-MM-DD format.";
      } else {
        deadline = input.deadline;
      }
    }
  }

  let applicationUrl = null;
  if (input.applicationUrl !== undefined && input.applicationUrl !== null && input.applicationUrl !== "") {
    try {
      const parsed = new URL(input.applicationUrl);
      if (parsed.protocol !== "https:") {
        errors.applicationUrl = "Application links must use HTTPS.";
      } else {
        applicationUrl = parsed.toString();
      }
    } catch {
      errors.applicationUrl = "Enter a valid HTTPS application link.";
    }
  }

  return {
    value: { ...fields, deadline, applicationUrl },
    errors,
  };
}

function validateApplication(input) {
  const errors = {};
  const applicantName = requiredText(input.name, "name", 100, errors);
  const email = requiredText(input.email, "email", 254, errors).toLowerCase();
  const phone = requiredText(input.phone, "phone", 20, errors);
  const coverLetter = requiredText(input.coverLetter, "coverLetter", 2000, errors);

  if (email && !EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (phone && !PHONE_PATTERN.test(phone)) {
    errors.phone = "Enter a valid phone number.";
  }

  return {
    value: { applicantName, email, phone, coverLetter },
    errors,
  };
}

module.exports = { validateApplication, validateInternship };
