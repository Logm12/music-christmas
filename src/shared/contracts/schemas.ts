import { z } from "zod";
import { AUDIO_LIMITS, FIELD_LIMITS } from "./constants";
import { normalizeOptionalText } from "./normalize";

const uuidSchema = z.string().uuid("Mã định danh không hợp lệ.");

const optionalHttpUrlSchema = z.preprocess(
  (value) => (typeof value === "string" ? normalizeOptionalText(value) : value ?? null),
  z
    .string()
    .max(FIELD_LIMITS.REFERENCE_URL_MAX, `Link tối đa ${FIELD_LIMITS.REFERENCE_URL_MAX} ký tự.`)
    .refine((value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    }, "Link tham khảo phải là URL http:// hoặc https:// hợp lệ.")
    .nullable()
    .optional(),
);

const optionalNicknameSchema = z.preprocess(
  (value) => (typeof value === "string" ? normalizeOptionalText(value) : value ?? null),
  z
    .string()
    .max(FIELD_LIMITS.NICKNAME_MAX, `Biệt danh tối đa ${FIELD_LIMITS.NICKNAME_MAX} ký tự.`)
    .nullable()
    .optional(),
);

const optionalTrackIdSchema = z.preprocess(
  (value) => (typeof value === "string" ? normalizeOptionalText(value) : value ?? null),
  uuidSchema.nullable().optional(),
);

export const submitRequestSchema = z.object({
  idempotency_key: uuidSchema,
  title: z
    .string()
    .transform((val) => val.trim())
    .pipe(
      z
        .string()
        .min(FIELD_LIMITS.TITLE_MIN, "Vui lòng nhập tên bài hát.")
        .max(FIELD_LIMITS.TITLE_MAX, `Tên bài hát tối đa ${FIELD_LIMITS.TITLE_MAX} ký tự.`),
    ),
  artist: z
    .string()
    .transform((val) => val.trim())
    .pipe(
      z
        .string()
        .min(FIELD_LIMITS.ARTIST_MIN, "Vui lòng nhập tên nghệ sĩ.")
        .max(FIELD_LIMITS.ARTIST_MAX, `Tên nghệ sĩ tối đa ${FIELD_LIMITS.ARTIST_MAX} ký tự.`),
    ),
  reference_url: optionalHttpUrlSchema,
  nickname: optionalNicknameSchema,
  selected_track_id: optionalTrackIdSchema,
});

export type SubmitRequestInput = z.input<typeof submitRequestSchema>;
export type SubmitRequestParsed = z.output<typeof submitRequestSchema>;

export const adminRequestDecisionSchema = z
  .object({
    action: z.enum(["accept_existing", "accept_new_draft", "reject"]),
    expected_revision: z.number().int().nonnegative(),
    target_track_id: uuidSchema.nullable().optional(),
    draft_title: z.string().trim().min(1).max(FIELD_LIMITS.TITLE_MAX).optional(),
    draft_artist: z.string().trim().min(1).max(FIELD_LIMITS.ARTIST_MAX).optional(),
    draft_version_label: z.string().trim().max(FIELD_LIMITS.VERSION_MAX).nullable().optional(),
    internal_note: z
      .string()
      .transform((v) => v.trim())
      .pipe(z.string().max(FIELD_LIMITS.INTERNAL_NOTE_MAX))
      .nullable()
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.action === "accept_existing" && !data.target_track_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["target_track_id"],
        message: "Cần chọn bài hát đích để ghép yêu cầu.",
      });
    }
    if (data.action === "accept_new_draft" && (!data.draft_title || !data.draft_artist)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["draft_title"],
        message: "Cần nhập tên bài và nghệ sĩ cho bản nháp mới.",
      });
    }
  });

export const createTrackDraftSchema = z.object({
  title: z.string().trim().min(FIELD_LIMITS.TITLE_MIN).max(FIELD_LIMITS.TITLE_MAX),
  artist: z.string().trim().min(FIELD_LIMITS.ARTIST_MIN).max(FIELD_LIMITS.ARTIST_MAX),
  version_label: z
    .string()
    .transform((v) => normalizeOptionalText(v))
    .pipe(z.string().max(FIELD_LIMITS.VERSION_MAX).nullable())
    .optional(),
  sort_order: z.number().int().min(0).max(100_000).optional(),
});

// Strictly forbids mutating status, active_asset_id, or selection_count via metadata PATCH
export const updateTrackMetadataSchema = z
  .object({
    expected_revision: z.number().int().nonnegative(),
    title: z.string().trim().min(FIELD_LIMITS.TITLE_MIN).max(FIELD_LIMITS.TITLE_MAX).optional(),
    artist: z.string().trim().min(FIELD_LIMITS.ARTIST_MIN).max(FIELD_LIMITS.ARTIST_MAX).optional(),
    version_label: z
      .string()
      .transform((v) => normalizeOptionalText(v))
      .pipe(z.string().max(FIELD_LIMITS.VERSION_MAX).nullable())
      .optional(),
    sort_order: z.number().int().min(0).max(100_000).optional(),
  })
  .strict();

export const createUploadIntentSchema = z.object({
  file_name: z.string().trim().min(1).max(255),
  declared_bytes: z
    .number()
    .int()
    .positive("Tệp âm thanh rỗng.")
    .max(AUDIO_LIMITS.MAX_BYTES, "Tệp vượt quá giới hạn 20 MiB."),
  declared_mime: z.string().trim().max(100).optional(),
});

export const listenConfirmationSchema = z.object({
  content_hash: z.string().regex(/^[0-9a-f]{64}$/, "Mã hash nội dung không hợp lệ."),
});

export const trackRevisionActionSchema = z.object({
  expected_revision: z.number().int().nonnegative(),
});

export const activateTrackAssetSchema = z.object({
  asset_id: uuidSchema,
  expected_revision: z.number().int().nonnegative(),
});

export const updateEventSettingsSchema = z.object({
  expected_revision: z.number().int().nonnegative(),
  title: z.string().trim().min(1).max(FIELD_LIMITS.EVENT_TITLE_MAX).optional(),
  intro_text: z.string().trim().min(1).max(FIELD_LIMITS.EVENT_INTRO_MAX).optional(),
  accepting_requests: z.boolean().optional(),
  playlist_enabled: z.boolean().optional(),
});
