import { z } from "zod";

export const loginInputSchema = z.object({
  nickname: z
    .string()
    .trim()
    .min(1, "Nickname wajib diisi.")
    .max(50, "Nickname terlalu panjang."),
  pin: z
    .string()
    .length(6, "PIN harus 6 digit.")
    .regex(/^\d+$/, "PIN harus berupa angka."),
});

export type LoginInput = z.infer<typeof loginInputSchema>;
