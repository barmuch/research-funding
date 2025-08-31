// Client-side Cloudinary utilities
// These functions can be used in React components

/**
 * Generate optimized image URL from Cloudinary public ID
 * This is a client-safe function that doesn't require the full Cloudinary SDK
 */
export function getOptimizedImageUrl(publicId: string, options: any = {}) {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dhgbfzu3c'
  
  // Build transformation string
  const transformations = []
  
  if (options.width) transformations.push(`w_${options.width}`)
  if (options.height) transformations.push(`h_${options.height}`)
  if (options.crop) transformations.push(`c_${options.crop}`)
  if (options.gravity) transformations.push(`g_${options.gravity}`)
  if (options.quality) transformations.push(`q_${options.quality}`)
  
  // Add default optimizations
  transformations.push('f_auto') // Auto format
  if (!options.quality) transformations.push('q_auto') // Auto quality
  
  const transformationString = transformations.join(',')
  
  // Build the URL
  const baseUrl = `https://res.cloudinary.com/${cloudName}/image/upload`
  const url = transformationString 
    ? `${baseUrl}/${transformationString}/${publicId}`
    : `${baseUrl}/${publicId}`
    
  return url
}

/**
 * Generate video URL from Cloudinary public ID
 */
export function getVideoUrl(publicId: string, options: any = {}) {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dhgbfzu3c'
  
  const transformations = []
  if (options.width) transformations.push(`w_${options.width}`)
  if (options.height) transformations.push(`h_${options.height}`)
  if (options.crop) transformations.push(`c_${options.crop}`)
  
  const transformationString = transformations.join(',')
  
  const baseUrl = `https://res.cloudinary.com/${cloudName}/video/upload`
  const url = transformationString 
    ? `${baseUrl}/${transformationString}/${publicId}`
    : `${baseUrl}/${publicId}`
    
  return url
}

/**
 * Generate thumbnail URL for any file type
 */
export function getThumbnailUrl(publicId: string, mimeType: string) {
  if (mimeType.startsWith('image/')) {
    return getOptimizedImageUrl(publicId, {
      width: 40,
      height: 40,
      crop: 'fill',
      gravity: 'center'
    })
  } else if (mimeType.startsWith('video/')) {
    return getVideoUrl(publicId, {
      width: 40,
      height: 40,
      crop: 'fill'
    })
  }
  
  return null
}
