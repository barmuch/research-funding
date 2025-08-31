import { z } from 'zod'

// Schema untuk query receipts
export const getReceiptsSchema = z.object({
  workspaceId: z
    .string()
    .min(1, 'Workspace ID is required')
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid workspace ID format'),
  limit: z
    .string()
    .optional()
    .transform((val) => val ? parseInt(val, 10) : 50)
    .refine((val) => val > 0 && val <= 100, 'Limit must be between 1 and 100'),
  offset: z
    .string()
    .optional()
    .transform((val) => val ? parseInt(val, 10) : 0)
    .refine((val) => val >= 0, 'Offset must be non-negative')
})

// Schema untuk create receipt (dari upload flow)
export const createReceiptSchema = z.object({
  workspaceId: z
    .string()
    .min(1, 'Workspace ID is required')
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid workspace ID format'),
  fileName: z
    .string()
    .min(1, 'File name is required')
    .max(255, 'File name cannot exceed 255 characters')
    .trim(),
  originalName: z
    .string()
    .min(1, 'Original file name is required')
    .max(255, 'Original file name cannot exceed 255 characters')
    .trim(),
  mimeType: z
    .enum(['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
    .refine((val) => ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(val), {
      message: 'Invalid file type. Only JPEG, PNG, WebP, and PDF are allowed'
    }),
  size: z
    .number()
    .min(1, 'File size must be greater than 0')
    .max(10 * 1024 * 1024, 'File size cannot exceed 10MB'),
  storagePath: z
    .string()
    .min(1, 'Storage path is required')
    .trim(),
  ocrText: z
    .string()
    .max(10000, 'OCR text cannot exceed 10000 characters')
    .trim()
    .optional(),
  parsedItems: z
    .array(
      z.object({
        description: z
          .string()
          .min(1, 'Item description is required')
          .max(200, 'Item description cannot exceed 200 characters')
          .trim(),
        amount: z
          .number()
          .min(0, 'Amount must be positive'),
        confidence: z
          .number()
          .min(0, 'Confidence must be between 0 and 1')
          .max(1, 'Confidence must be between 0 and 1')
      })
    )
    .optional()
    .default([])
})

// Schema untuk delete receipt
export const deleteReceiptSchema = z.object({
  id: z
    .string()
    .min(1, 'Receipt ID is required')
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid receipt ID format')
})

// Type exports untuk TypeScript
export type GetReceiptsInput = z.infer<typeof getReceiptsSchema>
export type CreateReceiptInput = z.infer<typeof createReceiptSchema>
export type DeleteReceiptInput = z.infer<typeof deleteReceiptSchema>

// Response types
export interface ReceiptResponse {
  id: string
  workspaceId: string
  fileName: string
  originalName: string
  mimeType: string
  size: number
  storagePath: string
  downloadURL?: string // Added for image download URL
  ocrText?: string
  parsedItems?: Array<{
    description: string
    amount: number
    confidence: number
  }>
  uploadedBy: {
    id: string
    name: string
    email: string
  }
  uploadedAt: string
  createdAt: string
  updatedAt: string
}

export interface ReceiptsListResponse {
  receipts: ReceiptResponse[]
  pagination: {
    total: number
    limit: number
    offset: number
    hasMore: boolean
  }
}
