/**
 * Simplified Upload API for Development
 * 
 * This endpoint handles file upload using client-side Firebase SDK
 * and saves metadata to MongoDB
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { uploadFileToStorage } from '@/lib/storageSimple'
import { verifyWorkspaceAccess } from '@/lib/middleware/workspace-auth'
import { createErrorResponse, createSuccessResponse } from '@/lib/api-response'
import connectDB from '@/lib/mongodb'
import Receipt from '@/models/Receipt'

// Validation schema
const uploadSchema = z.object({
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
    .max(10 * 1024 * 1024, 'File size cannot exceed 10MB'),
  fileData: z.string().min(1, 'File data is required') // Base64 encoded file
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate input
    const validation = uploadSchema.safeParse(body)
    if (!validation.success) {
      return createErrorResponse('Validation failed', 400, validation.error.flatten().fieldErrors)
    }

    const { workspaceId, fileName, mimeType, size, fileData } = validation.data

    // Verify workspace access
    const accessCheck = await verifyWorkspaceAccess(request, workspaceId)
    if (!accessCheck.success) {
      return createErrorResponse(accessCheck.message, accessCheck.status)
    }

    // Convert base64 to file blob
    const base64Data = fileData.split(',')[1] // Remove data:image/jpeg;base64, prefix
    const buffer = Buffer.from(base64Data, 'base64')
    const blob = new Blob([buffer], { type: mimeType })
    const file = new File([blob], fileName, { type: mimeType })

    // Upload file to Firebase Storage
    const { downloadURL, storagePath } = await uploadFileToStorage(file, workspaceId)

    // Connect to database
    await connectDB()

    // Create receipt record
    const receipt = new Receipt({
      workspaceId,
      fileName: storagePath.split('/').pop(), // Extract generated filename
      originalName: fileName,
      mimeType,
      size,
      storagePath,
      uploadedBy: accessCheck.data.user.userId,
      uploadedAt: new Date()
    })

    await receipt.save()

    // Populate for response
    await receipt.populate('uploadedBy', 'name email')

    return createSuccessResponse('File uploaded and receipt saved successfully', {
      receipt: {
        id: (receipt._id as any).toString(),
        workspaceId: (receipt.workspaceId as any).toString(),
        fileName: receipt.fileName,
        originalName: receipt.originalName,
        mimeType: receipt.mimeType,
        size: receipt.size,
        storagePath: receipt.storagePath,
        downloadURL, // Include download URL for immediate use
        uploadedBy: {
          id: (receipt.uploadedBy as any)._id.toString(),
          name: (receipt.uploadedBy as any).name,
          email: (receipt.uploadedBy as any).email
        },
        uploadedAt: receipt.uploadedAt.toISOString(),
        createdAt: receipt.createdAt.toISOString(),
        updatedAt: receipt.updatedAt.toISOString()
      }
    })

  } catch (error) {
    console.error('POST /api/receipts/upload-simple error:', error)
    return createErrorResponse('Failed to upload file', 500)
  }
}
