import { z } from 'zod'

const NIGERIAN_PHONE_MSG =
  'Enter a valid Nigerian phone number (e.g. 08012345678 or +2348012345678)'

export const nigerianPhone = z
  .string()
  .regex(/^(\+?234|0)\d{10}$/, NIGERIAN_PHONE_MSG)

export const nigerianPhoneOptional = z
  .string()
  .regex(/^(\+?234|0)\d{10}$/, NIGERIAN_PHONE_MSG)
  .optional()
  .or(z.literal(''))
