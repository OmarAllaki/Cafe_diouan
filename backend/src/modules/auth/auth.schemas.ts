import { z } from 'zod';

const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
const moroccanPhoneRegex = /^(\+212|0)[5-7]\d{8}$/;

export const passwordSchema = z
  .string()
  .min(8, 'Le mot de passe doit contenir au moins 8 caractères.')
  .regex(passwordRegex, 'Le mot de passe doit contenir au moins une lettre et un chiffre.');

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, 'Le prénom est requis.').max(100),
  lastName: z.string().trim().min(1, 'Le nom est requis.').max(100),
  email: z.string().trim().email('Adresse e-mail invalide.').transform((v) => v.toLowerCase()),
  password: passwordSchema,
  phone: z
    .string()
    .trim()
    .regex(moroccanPhoneRegex, 'Numéro de téléphone marocain invalide.')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  marketingOptIn: z.boolean().optional().default(false),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Identifiant requis.'),
  password: z.string().min(1, 'Mot de passe requis.'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Adresse e-mail invalide.').transform((v) => v.toLowerCase()),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(1, 'Jeton requis.'),
  newPassword: passwordSchema,
});
