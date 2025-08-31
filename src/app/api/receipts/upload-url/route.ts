/**
 * API: Generate signed URL for file upload
 * 
 * POST /api/receipts/upload-url
 * Returns: { uploadUrl: string, storagePath: string, fileName: string }
 * 
 * Usage:
 * 1. Client calls this endpoint with file metadata
 * 2. Client uploads directly to returned uploadUrl using PUT
 * 3. Client calls /api/receipts/confirm to save metadata to DB
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { generateUploadSignedUrl } from '@/lib/storageNew'
import { verifyWorkspaceAccess } from '@/lib/middleware/workspace-auth'
import { createErrorResponse, createSuccessResponse } from '@/lib/api-response'

// Validation schema
const uploadUrlSchema = z.object({
  workspaceId: z
    .string()
    .min(1, 'Workspace ID is required')
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid workspace ID format'),
  fileName: z
    .string()
    .min(1, 'File name is required')
    .max(255, 'File name cannot exceed 255 characters'),
  mimeType: z
    .enum(['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
    .refine((val) => ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(val), {
      message: 'Invalid file type. Only JPEG, PNG, WebP, and PDF are allowed'
    }),
  size: z
    .number()
    .min(1, 'File size must be greater than 0')
    .max(10 * 1024 * 1024, 'File size cannot exceed 10MB')
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate input
    const validation = uploadUrlSchema.safeParse(body)
    if (!validation.success) {
      return createErrorResponse('Validation failed', 400, validation.error.flatten().fieldErrors)
    }

    const { workspaceId, fileName, mimeType, size } = validation.data

    // Verify workspace access
    const accessCheck = await verifyWorkspaceAccess(request, workspaceId)
    if (!accessCheck.success) {
      return createErrorResponse(accessCheck.message, accessCheck.status)
    }

    // Generate signed upload URL
    const { uploadUrl, storagePath } = await generateUploadSignedUrl(
      workspaceId,
      fileName,
      mimeType
    )

    return createSuccessResponse('Upload URL generated successfully', {
      uploadUrl,
      storagePath,
      fileName: storagePath.split('/').pop(), // Extract generated filename
      originalName: fileName,
      mimeType,
      size
    })

  } catch (error) {
    console.error('POST /api/receipts/upload-url error:', error)
    return createErrorResponse('Failed to generate upload URL', 500)
  }
}
