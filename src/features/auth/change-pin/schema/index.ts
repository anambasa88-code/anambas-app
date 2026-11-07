import { z } from 'zod';

export const changePinInputSchema = z
  .object({
    old_pin: z
      .string()
      .length(6, 'PIN lama harus 6 digit.')
      .regex(/^\d+$/, 'PIN lama harus berupa angka.'),
    new_pin: z
      .string()
      .length(6, 'PIN baru harus 6 digit.')
      .regex(/^\d+$/, 'PIN baru harus berupa angka.'),
  })
  .refine((d) => d.old_pin !== d.new_pin, {
    message: 'PIN baru tidak boleh sama dengan PIN lama.',
    path: ['new_pin'],
  });

export type ChangePinInput = z.infer<typeof changePinInputSchema>;