import { z } from "zod";

export const shareWithUsersSchema = z.object({
  fileId: z.string().min(1, "File ID is required"),
  userIds: z.array(z.string()).min(1, "At least one user must be specified"),
  expiresAt: z.string().optional(),
});

export const generateShareLinkSchema = z.object({
  fileId: z.string().min(1, "File ID is required"),
  expiresAt: z.string().optional(),
});

export type ShareWithUsersInput = z.infer<typeof shareWithUsersSchema>;
export type GenerateShareLinkInput = z.infer<typeof generateShareLinkSchema>;
