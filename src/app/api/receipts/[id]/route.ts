import { NextRequest, NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import Receipt from '@/models/Receipt'
import { deleteReceiptSchema } from '@/lib/validations/receipt'
import { verifyWorkspaceAccess } from '@/lib/middleware/workspace-auth'
import { createErrorResponse, createSuccessResponse } from '@/lib/api-response'
import { deleteReceiptFile } from '@/lib/storageCloudinary'

// DELETE /api/receipts/[id] - Delete a receipt
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: receiptId } = await params

    // Validate receipt ID
    const validation = deleteReceiptSchema.safeParse({ id: receiptId })
    if (!validation.success) {
      return createErrorResponse('Invalid receipt ID', 400, validation.error.flatten().fieldErrors)
    }

    // Connect to database
    await connectDB()

    // Find receipt first to get workspace ID and verify ownership
    const receipt = await Receipt.findById(receiptId)
    if (!receipt) {
      return createErrorResponse('Receipt not found', 404)
    }

    // Verify workspace access
    const accessCheck = await verifyWorkspaceAccess(request, receipt.workspaceId.toString())
    if (!accessCheck.success) {
      return createErrorResponse(accessCheck.message, accessCheck.status)
    }

    // Additional check: only the uploader or workspace owner can delete
    const canDelete = accessCheck.data.isOwner || 
      receipt.uploadedBy.toString() === accessCheck.data.user.userId

    if (!canDelete) {
      return createErrorResponse(
        'You can only delete receipts that you uploaded or if you are the workspace owner', 
        403
      )
    }

    // Delete the receipt from database
    await Receipt.findByIdAndDelete(receiptId)

    // Delete file from Cloudinary
    try {
      await deleteReceiptFile(receipt.storagePath) // storagePath contains the publicId for Cloudinary
    } catch (storageError) {
      console.error('Error deleting file from Cloudinary:', storageError)
      // Continue even if storage deletion fails - receipt is already deleted from DB
    }

    return createSuccessResponse('Receipt deleted successfully', {
      deletedReceiptId: receiptId
    })

  } catch (error) {
    console.error('DELETE /api/receipts/[id] error:', error)
    return createErrorResponse('Failed to delete receipt', 500)
  }
}
