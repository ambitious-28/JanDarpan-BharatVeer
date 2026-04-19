import { z } from 'zod';

export const aadhaarSchema = z.object({
  aadhaar: z.string().min(12).max(14),
});

export const otpVerifySchema = z.object({
  aadhaar: z.string().min(12).max(14),
  otp: z.string().regex(/^\d{6}$/),
});

export const completeProfileSchema = z.object({
  tempToken: z.string().min(10),
  age_range: z.enum(['18-25', '26-35', '36-50', '51-65', '65+']),
  gender: z.enum(['male', 'female', 'other']),
  constituency_id: z.number().int().positive(),
});

export const moderatorApplySchema = z.object({
  email: z.string().email(),
  full_name: z.string().min(2).max(150),
  designation: z.string().min(2).max(150),
  ministry: z.string().max(150).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
});

export const adminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(256),
});

export const moderatorLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(256),
});

export const acceptInviteSchema = z.object({
  inviteToken: z.string().min(10),
  password: z.string().min(8).max(256),
  full_name: z.string().min(2).max(150).optional(),
  designation: z.string().min(2).max(150),
  ministry: z.string().max(150).optional().nullable(),
});

const optionSchema = z.object({
  id: z.string().min(2).max(40),
  text: z.string().min(1).max(240),
});

const ratingSchema = z.object({
  min: z.number().int().min(1).max(10),
  max: z.number().int().min(1).max(10),
  labels: z.record(z.string(), z.string()).optional(),
});

export const pollCreateSchema = z
  .object({
    title: z.string().min(5).max(280),
    description: z.string().max(2000).optional().nullable(),
    question_type: z.enum(['yes_no', 'single_mcq', 'multi_mcq', 'rating']),
    options: z.any().optional().nullable(),
    scope_type: z.enum(['all_delhi', 'constituencies', 'all_india']),
    scope_constituency_ids: z.array(z.number().int().positive()).optional().nullable(),
    results_visibility: z.enum(['live', 'after_vote', 'after_close']),
    starts_at: z.string().datetime(),
    ends_at: z.string().datetime(),
  })
  .superRefine((value, ctx) => {
    const starts = new Date(value.starts_at).getTime();
    const ends = new Date(value.ends_at).getTime();
    if (ends <= starts) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'ends_at must be greater than starts_at',
        path: ['ends_at'],
      });
    }

    if (value.question_type === 'single_mcq' || value.question_type === 'multi_mcq') {
      const parsed = z.array(optionSchema).safeParse(value.options);
      if (!parsed.success || parsed.data.length < 2 || parsed.data.length > 6) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'options must contain 2 to 6 choices',
          path: ['options'],
        });
      }
    }

    if (value.question_type === 'rating') {
      const parsed = ratingSchema.safeParse(value.options);
      if (!parsed.success || parsed.data.max <= parsed.data.min) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'rating options must include valid min and max',
          path: ['options'],
        });
      }
    }

    if (value.question_type === 'yes_no' && value.options != null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'yes_no polls must not provide options',
        path: ['options'],
      });
    }

    if (value.scope_type === 'constituencies') {
      if (!value.scope_constituency_ids || value.scope_constituency_ids.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'scope_constituency_ids required when scope_type=constituencies',
          path: ['scope_constituency_ids'],
        });
      }
    }
  });

export const pollUpdateSchema = z.object({
  title: z.string().min(5).max(280).optional(),
  description: z.string().max(2000).optional().nullable(),
  ends_at: z.string().datetime().optional(),
});

export const voteChoiceSchema = z.object({
  choice: z
    .unknown()
    .refine((value) => value && typeof value === 'object' && !Array.isArray(value), {
      message: 'choice must be an object',
    }),
});

export const inviteModeratorSchema = z.object({
  email: z.string().email(),
});

export const rejectApplicationSchema = z.object({
  reason: z.string().min(3).max(500),
});

export const revokeModeratorSchema = z.object({
  reason: z.string().max(500).optional(),
});

export const removePollSchema = z.object({
  reason: z.string().max(500).optional(),
});
