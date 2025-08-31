import { uploadToCloudinary, deleteFromCloudinary } from '@/lib/cloudinary'

/**
 * Upload file to Cloudinary
 * @param fileBuffer - The file buffer to upload
 * @param fileName - The original file name
 * @param mimeType - The file MIME type
 * @param workspaceId - The workspace ID for organizing files
 * @param receiptId - The receipt ID for organizing files
 * @returns Promise<{ downloadURL: string, storagePath: string, publicId: string }> - The download URL, storage path, and Cloudinary public ID
 */
export async function uploadReceiptFileAdmin(
  fileBuffer: Buffer,
  fileName: string,
  mimeType: string,
  workspaceId: string,
  receiptId: string
): Promise<{ downloadURL: string, storagePath: string, publicId: string }> {
  try {
    // Create folder path: receipts/workspaceId/receiptId
    const folder = `receipts/${workspaceId}/${receiptId}`
    
    // Upload to Cloudinary
    const uploadResult = await uploadToCloudinary(fileBuffer, fileName, folder) as any
    
    if (!uploadResult || !uploadResult.secure_url) {
      throw new Error('Failed to upload to Cloudinary')
    }

    return {
      downloadURL: uploadResult.secure_url,
      storagePath: uploadResult.public_id,
      publicId: uploadResult.public_id
    }
  } catch (error) {
    console.error('Upload error:', error)
    throw new Error(`Failed to upload file: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Delete file from Cloudinary
 * @param publicId - The Cloudinary public ID
 */
export async function deleteReceiptFile(publicId: string): Promise<void> {
  try {
    const result = await deleteFromCloudinary(publicId)
    if (result.result !== 'ok') {
      throw new Error(`Failed to delete file: ${result.result}`)
    }
  } catch (error) {
    console.error('Delete error:', error)
    throw new Error(`Failed to delete file: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Get download URL (for Cloudinary, this is just the secure_url)
 * @param publicId - The Cloudinary public ID
 * @returns The download URL
 */
export async function getReceiptDownloadURL(publicId: string): Promise<string> {
  try {
    // For Cloudinary, we can construct the URL directly
    // But we'll use the cloudinary SDK to ensure proper URL generation
    const cloudinary = require('cloudinary').v2
    const url = cloudinary.url(publicId, {
      secure: true,
      quality: 'auto',
      fetch_format: 'auto'
    })
    return url
  } catch (error) {
    console.error('Get download URL error:', error)
    throw new Error(`Failed to get download URL: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Simple upload function for basic file uploads
 * @param fileBuffer - The file buffer to upload  
 * @param fileName - The original file name
 * @param workspaceId - The workspace ID
 * @returns Promise<{ downloadURL: string, publicId: string }>
 */
export async function uploadFileToCloudinary(
  fileBuffer: Buffer, 
  fileName: string, 
  workspaceId: string
): Promise<{ downloadURL: string, publicId: string }> {
  try {
    const folder = `receipts/${workspaceId}`
    const uploadResult = await uploadToCloudinary(fileBuffer, fileName, folder) as any
    
    if (!uploadResult || !uploadResult.secure_url) {
      throw new Error('Failed to upload to Cloudinary')
    }

    return {
      downloadURL: uploadResult.secure_url,
      publicId: uploadResult.public_id
    }
  } catch (error) {
    console.error('Upload error:', error)
    throw new Error(`Failed to upload file: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}
