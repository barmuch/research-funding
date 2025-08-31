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
    // Create a unique filename with timestamp
    const timestamp = Date.now()
    const fileExtension = fileName.split('.').pop()
    const uniqueFileName = `receipt_${receiptId}_${timestamp}.${fileExtension}`
    
    // Create storage path
    const storagePath = `receipts/${workspaceId}/${uniqueFileName}`
    
    // Create storage reference
    const storageRef = ref(storage, storagePath)
    
    // Convert buffer to blob
    const uint8Array = new Uint8Array(fileBuffer)
    const blob = new Blob([uint8Array], { type: mimeType })
    
    // Upload file
    const snapshot = await uploadBytes(storageRef, blob)
    
    // Get download URL
    const downloadURL = await getDownloadURL(snapshot.ref)
    
    return { downloadURL, storagePath }
  } catch (error) {
    console.error('Error uploading file:', error)
    throw new Error('Failed to upload file to storage')
  }
}

/**
 * Delete file from Firebase Storage
 * @param storagePath - The storage path of the file to delete
 * @returns Promise<void>
 */
export async function deleteReceiptFile(storagePath: string): Promise<void> {
  try {
    const storageRef = ref(storage, storagePath)
    await deleteObject(storageRef)
  } catch (error) {
    console.error('Error deleting file:', error)
    throw new Error('Failed to delete file from storage')
  }
}

/**
 * Get download URL from storage path
 * @param storagePath - The storage path of the file
 * @returns Promise<string> - The download URL
 */
export async function getReceiptFileURL(storagePath: string): Promise<string> {
  try {
    const storageRef = ref(storage, storagePath)
    const downloadURL = await getDownloadURL(storageRef)
    return downloadURL
  } catch (error) {
    console.error('Error getting download URL:', error)
    throw new Error('Failed to get file URL from storage')
  }
}

/**
 * Extract storage path from full URL for deletion
 * @param url - The full download URL
 * @returns string - The storage path
 */
export function extractStoragePathFromURL(url: string): string {
  try {
    const urlObj = new URL(url)
    const pathSegments = urlObj.pathname.split('/')
    // Find the path after /o/ (Firebase Storage URL structure)
    const oIndex = pathSegments.indexOf('o')
    if (oIndex !== -1 && oIndex + 1 < pathSegments.length) {
      return decodeURIComponent(pathSegments[oIndex + 1])
    }
    throw new Error('Invalid Firebase Storage URL')
  } catch (error) {
    console.error('Error extracting storage path:', error)
    throw new Error('Failed to extract storage path from URL')
  }
}
