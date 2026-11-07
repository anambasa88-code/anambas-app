import { z } from "zod";

export const moderationTargetSchema = z.object({
  targetUserId: z.coerce.number().int().positive("targetUserId wajib diisi"),
});

export type ModerationTargetInput = z.infer<typeof moderationTargetSchema>;