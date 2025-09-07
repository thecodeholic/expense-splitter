/**
 * Validation utilities for forms and inputs
 */

export interface ValidationResult {
  isValid: boolean;
  message?: string;
}

export interface FormValidationErrors {
  [key: string]: string | undefined;
}

/**
 * Validate display name for group joining
 */
export function validateDisplayName(name: string): ValidationResult {
  const trimmed = name.trim();

  if (!trimmed) {
    return { isValid: false, message: 'Display name is required' };
  }

  if (trimmed.length < 1) {
    return { isValid: false, message: 'Display name must be at least 1 character' };
  }

  if (trimmed.length > 50) {
    return { isValid: false, message: 'Display name must be less than 50 characters' };
  }

  // Check for valid characters (any Unicode letters, numbers, spaces, basic punctuation)
  const validPattern = /^[\p{L}\p{N}\s\-_.,!?]+$/u;
  if (!validPattern.test(trimmed)) {
    return { isValid: false, message: 'Display name contains invalid characters' };
  }

  return { isValid: true };
}

/**
 * Normalize display name (trim, collapse spaces)
 */
export function normalizeDisplayName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/**
 * Validate expense title
 */
export function validateExpenseTitle(title: string): ValidationResult {
  const trimmed = title.trim();

  if (!trimmed) {
    return { isValid: false, message: 'Title is required' };
  }

  if (trimmed.length < 1) {
    return { isValid: false, message: 'Title must be at least 1 character' };
  }

  if (trimmed.length > 120) {
    return { isValid: false, message: 'Title must be less than 120 characters' };
  }

  return { isValid: true };
}

/**
 * Validate expense amount
 */
export function validateExpenseAmount(amount: string | number): ValidationResult {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;

  if (isNaN(numAmount)) {
    return { isValid: false, message: 'Amount must be a valid number' };
  }

  if (numAmount <= 0) {
    return { isValid: false, message: 'Amount must be greater than 0' };
  }

  if (numAmount > 999999.99) {
    return { isValid: false, message: 'Amount must be less than $1,000,000' };
  }

  return { isValid: true };
}

/**
 * Validate group name
 */
export function validateGroupName(name: string): ValidationResult {
  const trimmed = name.trim();

  if (!trimmed) {
    return { isValid: false, message: 'Group name is required' };
  }

  if (trimmed.length < 1) {
    return { isValid: false, message: 'Group name must be at least 1 character' };
  }

  if (trimmed.length > 255) {
    return { isValid: false, message: 'Group name must be less than 255 characters' };
  }

  return { isValid: true };
}

/**
 * Get validation class for input fields
 */
export function getValidationClass(hasError: boolean, isFocused: boolean = false): string {
  if (hasError) {
    return 'border-red-300 dark:border-red-600 focus:border-red-500 focus:ring-red-500';
  }
  if (isFocused) {
    return 'border-indigo-500 focus:border-indigo-500 focus:ring-indigo-500';
  }
  return 'border-gray-200 dark:border-gray-600 focus:border-indigo-500 focus:ring-indigo-500';
}

/**
 * Check if form is valid based on validation errors
 */
export function isFormValid(errors: FormValidationErrors): boolean {
  return Object.values(errors).every(error => !error);
}
