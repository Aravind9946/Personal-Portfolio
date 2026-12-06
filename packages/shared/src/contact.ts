import { z } from 'zod';
import { reasonForContactValues, viewValues } from './enums';

/** Limits for the contact form (docs/PLAN.md §5). Used by the API and the site's form. */
export const contactLimits = {
  senderNameMax: 80,
  senderEmailMax: 254,
  messageTextMin: 10,
  messageTextMax: 4000,
} as const;

/**
 * `POST /api/public/contact` body. `website` is a honeypot: hidden from people, so it is empty
 * for real visitors. Bots that fill it in get a normal-looking reply and nothing is saved.
 */
export const contactFormSchema = z.object({
  senderName: z
    .string()
    .trim()
    .min(1, 'Please enter your name.')
    .max(
      contactLimits.senderNameMax,
      `Keep your name under ${contactLimits.senderNameMax} characters.`,
    ),
  senderEmail: z
    .string()
    .trim()
    .max(contactLimits.senderEmailMax)
    .pipe(z.email('Please enter a valid email address.')),
  reasonForContact: z.enum(reasonForContactValues),
  interestedIn: z.enum(viewValues),
  messageText: z
    .string()
    .trim()
    .min(
      contactLimits.messageTextMin,
      `Please write at least ${contactLimits.messageTextMin} characters.`,
    )
    .max(
      contactLimits.messageTextMax,
      `Keep your message under ${contactLimits.messageTextMax} characters.`,
    ),
  website: z.string().max(200).optional().default(''),
});

export type ContactFormInput = z.input<typeof contactFormSchema>;
export type ContactForm = z.output<typeof contactFormSchema>;

/** `201` response of `POST /api/public/contact`. */
export const contactResponseSchema = z.object({ ok: z.literal(true) });
export type ContactResponse = z.infer<typeof contactResponseSchema>;
