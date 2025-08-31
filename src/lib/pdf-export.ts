'use client'

import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import { getOptimizedImageUrl } from '@/lib/cloudinary-client'
import type { ReceiptResponse } from '@/lib/validations/receipt'

export interface ExportOptions {
  dateFrom: string
  dateTo: string
  receipts: ReceiptResponse[]
  workspaceName: string
}

/**
 * Load image from URL and convert to canvas
 */
async function loadImageFromUrl(url: string): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    
    // Set timeout for image loading
    const timeout = setTimeout(() => {
      reject(new Error(`Image loading timeout: ${url}`))
    }, 10000) // 10 seconds timeout
    
    img.onload = () => {
      clearTimeout(timeout)
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      
      if (!ctx) {
        reject(new Error('Could not get canvas context'))
        return
      }
      
      // Set canvas dimensions
      canvas.width = img.width
      canvas.height = img.height
      
      // Draw image on canvas
      ctx.drawImage(img, 0, 0)
      resolve(canvas)
    }
    
    img.onerror = () => {
      clearTimeout(timeout)
      reject(new Error(`Failed to load image: ${url}`))
    }
    
    img.src = url
  })
}

/**
 * Format date for display
 */
function formatDateForPDF(dateString: string): string {
  return new Date(dateString).toLocaleDateString('id-ID', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

/**
 * Format file size for display
 */
function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

/**
 * Safe string truncation
 */
function truncateString(str: string | undefined | null, maxLength: number): string {
  const safeStr = str || 'Unknown'
  return safeStr.length > maxLength ? safeStr.substring(0, maxLength) + '...' : safeStr
}

/**
 * Export filtered receipts to PDF (Images Only)
 */
export async function exportReceiptsToPDF(options: ExportOptions): Promise<void> {
  const { dateFrom, dateTo, receipts, workspaceName } = options
  
  if (receipts.length === 0) {
    throw new Error('No receipts to export')
  }

  // Filter only image receipts
  const imageReceipts = receipts.filter(receipt => 
    receipt.mimeType?.startsWith('image/') && (receipt.downloadURL || receipt.storagePath)
  )

  if (imageReceipts.length === 0) {
    throw new Error('No image receipts found to export')
  }

  // Create PDF document
  const pdf = new jsPDF('p', 'mm', 'a4')
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 10
  const contentWidth = pageWidth - (margin * 2)
  const contentHeight = pageHeight - (margin * 2)
  
  let currentY = margin
  let isFirstPage = true

  // Add title page
  pdf.setFontSize(16)
  pdf.setFont('helvetica', 'bold')
  currentY += 10
  
  currentY += 10
  pdf.setFontSize(10)
  pdf.setFont('helvetica', 'normal')
  pdf.text(`${workspaceName} • ${formatDateForPDF(dateFrom)} - ${formatDateForPDF(dateTo)}`, pageWidth / 2, currentY, { align: 'center' })
  
  currentY += 10
  pdf.text(`${imageReceipts.length} images • Generated ${formatDateForPDF(new Date().toISOString())}`, pageWidth / 2, currentY, { align: 'center' })

  // Add images - each image on its own page
  for (let i = 0; i < imageReceipts.length; i++) {
    const receipt = imageReceipts[i]
    
    try {
      // Add new page for each image (except first one which uses title page)
      if (!isFirstPage) {
        pdf.addPage()
      } else {
        // On first page, add some space after title
        currentY += 20
      }
      
      currentY = margin
      
      // Add minimal receipt info at top
      pdf.setFontSize(8)
      pdf.setFont('helvetica', 'normal')
      pdf.setTextColor(100, 100, 100)
      const receiptTitle = receipt.originalName || receipt.fileName || 'Unknown File'
      const uploadDate = formatDateForPDF(receipt.uploadedAt)
      pdf.text(`${i + 1}. ${receiptTitle} • ${uploadDate}`, margin, currentY)
      
      currentY += 8
      
      // Get image URL - use downloadURL if available, otherwise generate from storagePath
      let imageUrl: string
      if (receipt.downloadURL) {
        imageUrl = receipt.downloadURL
      } else if (receipt.storagePath) {
        // storagePath contains Cloudinary public ID
        imageUrl = getOptimizedImageUrl(receipt.storagePath, { 
          width: 1200, 
          height: 1600, 
          quality: 90,
          crop: 'limit',
          fetch_format: 'auto'
        })
      } else {
        throw new Error('No image URL or storage path available')
      }
      
      // Load and add image
      const canvas = await loadImageFromUrl(imageUrl)
      const imgData = canvas.toDataURL('image/jpeg', 0.9)
      
      // Calculate image dimensions to fit page
      const availableHeight = contentHeight - 8 // Reserve space for title
      const aspectRatio = canvas.width / canvas.height
      
      let imgWidth = contentWidth
      let imgHeight = imgWidth / aspectRatio
      
      // If image is too tall, scale down
      if (imgHeight > availableHeight) {
        imgHeight = availableHeight
        imgWidth = imgHeight * aspectRatio
      }
      
      // Center image horizontally
      const imageX = margin + (contentWidth - imgWidth) / 2
      
      // Add image
      pdf.addImage(imgData, 'JPEG', imageX, currentY, imgWidth, imgHeight)
      
      // Reset color for next iteration
      pdf.setTextColor(0, 0, 0)
      
      isFirstPage = false
      
    } catch (error) {
      console.error(`Error loading image for receipt ${i + 1}:`, error)
      
      // Add error page
      if (!isFirstPage) {
        pdf.addPage()
      }
      
      currentY = margin + 50
      pdf.setFontSize(12)
      pdf.setFont('helvetica', 'bold')
      pdf.setTextColor(255, 0, 0)
      pdf.text('Image Load Error', pageWidth / 2, currentY, { align: 'center' })
      
      currentY += 10
      pdf.setFontSize(10)
      pdf.setFont('helvetica', 'normal')
      const receiptTitle = receipt.originalName || receipt.fileName || 'Unknown File'
      pdf.text(receiptTitle, pageWidth / 2, currentY, { align: 'center' })
      
      currentY += 8
      pdf.text(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`, pageWidth / 2, currentY, { align: 'center' })
      
      pdf.setTextColor(0, 0, 0)
      isFirstPage = false
    }
  }
  
  // Generate filename
  const startDate = formatDateForPDF(dateFrom).replace(/[^a-zA-Z0-9]/g, '-')
  const endDate = formatDateForPDF(dateTo).replace(/[^a-zA-Z0-9]/g, '-')
  const fileName = `receipt-images-${startDate}-to-${endDate}.pdf`
  
  // Save PDF
  pdf.save(fileName)
}

/**
 * Show export progress indicator
 */
export function createExportProgressModal(): {
  show: () => void
  hide: () => void
  updateProgress: (message: string) => void
} {
  let modal: HTMLDivElement | null = null
  let progressText: HTMLParagraphElement | null = null
  
  const show = () => {
    // Create modal backdrop
    modal = document.createElement('div')
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'
    
    // Create modal content
    const content = document.createElement('div')
    content.className = 'bg-white rounded-lg p-6 max-w-sm w-full mx-4'
    
    const title = document.createElement('h3')
    title.className = 'text-lg font-semibold text-gray-900 mb-4'
    title.textContent = 'Exporting Receipts to PDF'
    
    progressText = document.createElement('p')
    progressText.className = 'text-sm text-gray-600 mb-4'
    progressText.textContent = 'Preparing export...'
    
    const spinner = document.createElement('div')
    spinner.className = 'animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto'
    
    content.appendChild(title)
    content.appendChild(progressText)
    content.appendChild(spinner)
    modal.appendChild(content)
    
    document.body.appendChild(modal)
  }
  
  const hide = () => {
    if (modal && document.body.contains(modal)) {
      document.body.removeChild(modal)
    }
    modal = null
    progressText = null
  }
  
  const updateProgress = (message: string) => {
    if (progressText) {
      progressText.textContent = message
    }
  }
  
  return { show, hide, updateProgress }
}
