// Full validation for phone / CNIC / IMEI wherever they are entered.
// Phone: exactly 11 digits, authentic Pakistani mobile (03XXXXXXXXX).
// CNIC: exactly 13 digits. IMEI: exactly 13 digits (as directed).
// Dashes/spaces typed by the user are stripped before checking, and the
// clean digit-only value is what gets saved.

export const digitsOnly = (v: unknown): string => String(v ?? '').replace(/\D/g, '')

export const isValidPhone = (v: unknown): boolean => /^03\d{9}$/.test(digitsOnly(v))
export const isValidCnic = (v: unknown): boolean => /^\d{13}$/.test(digitsOnly(v))
export const isValidImei = (v: unknown): boolean => /^\d{13}$/.test(digitsOnly(v))

export const PHONE_ERROR = 'Phone number must be exactly 11 digits and start with 03 (e.g. 03262630381)'
export const CNIC_ERROR = 'CNIC must be exactly 13 digits'
export const IMEI_ERROR = 'IMEI must be exactly 13 digits'

type Kind = 'phone' | 'cnic' | 'imei'
const CHECKS: Record<Kind, { ok: (v: unknown) => boolean; error: string }> = {
  phone: { ok: isValidPhone, error: PHONE_ERROR },
  cnic: { ok: isValidCnic, error: CNIC_ERROR },
  imei: { ok: isValidImei, error: IMEI_ERROR },
}

/**
 * Validate named fields on a request body. Empty values are allowed only
 * when the field is not listed in `required`. Returns an error message or
 * null, and normalizes accepted values to digit-only in place.
 */
export function validateFields(
  body: Record<string, any>,
  spec: Partial<Record<Kind, string[]>>,
  required: string[] = [],
): string | null {
  for (const kind of Object.keys(spec) as Kind[]) {
    for (const field of spec[kind] || []) {
      const raw = body[field]
      if (raw === undefined || raw === null || String(raw).trim() === '') {
        if (required.includes(field)) return CHECKS[kind].error
        continue
      }
      if (!CHECKS[kind].ok(raw)) return CHECKS[kind].error
      body[field] = digitsOnly(raw)
    }
  }
  return null
}

/** Validate a list of IMEI values (purchase lines / cart items). */
export function validateImeiList(values: unknown[]): string | null {
  for (const v of values) {
    if (v === undefined || v === null || String(v).trim() === '') continue
    if (!isValidImei(v)) return IMEI_ERROR
  }
  return null
}
