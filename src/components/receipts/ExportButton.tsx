'use client'

import { useState } from 'react'
import { ArrowDownTrayIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import { exportReceiptsToPDF, createExportProgressModal, type ExportOptions } from '@/lib/pdf-export'
import type { ReceiptResponse } from '@/lib/validations/receipt'

interface ExportButtonProps {
  receipts: ReceiptResponse[]
  dateFrom: string
  dateTo: string
  workspaceName: string
  disabled?: boolean
}

export default function ExportButton({ 
  receipts, 
  dateFrom, 
  dateTo, 
  workspaceName,
  disabled = false 
}: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false)

  const handleExport = async () => {
    if (receipts.length === 0) {
      toast.error('No receipts to export')
      return
    }

    if (!dateFrom || !dateTo) {
      toast.error('Please select both start and end dates for export')
      return
    }

    // Debug: Log all receipts to understand the structure
    console.log('All receipts data:', receipts)
    console.log('Receipts with mimeType check:', receipts.map(r => ({
      id: r.id,
      fileName: r.fileName,
      originalName: r.originalName,
      mimeType: r.mimeType,
      downloadURL: r.downloadURL,
      storagePath: r.storagePath,
      hasDownloadURL: !!r.downloadURL,
      isImage: r.mimeType?.startsWith('image/')
    })))

    // Validate date range
    const fromDate = new Date(dateFrom)
    const toDate = new Date(dateTo)
    
    if (fromDate > toDate) {
      toast.error('Start date cannot be after end date')
      return
    }

    // Check if date range is too large (more than 1 year)
    const daysDiff = Math.abs((toDate.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24))
    if (daysDiff > 365) {
      toast.error('Date range cannot exceed 1 year')
      return
    }

    setIsExporting(true)
    const progress = createExportProgressModal()
    
    try {
      progress.show()
      progress.updateProgress('Preparing PDF document...')

      // Validate receipts data and filter only images
      const validReceipts = receipts.filter(receipt => {
        const hasBasicData = receipt && 
               receipt.uploadedAt && 
               (receipt.originalName || receipt.fileName) &&
               receipt.uploadedBy

        const isImageFile = receipt.mimeType?.startsWith('image/')
        
        // For images, we need either downloadURL or storagePath
        const hasImageSource = receipt.downloadURL || receipt.storagePath

        const isValid = hasBasicData && isImageFile && hasImageSource

        if (!isValid) {
          console.warn('Invalid or non-image receipt data:', {
            hasReceipt: !!receipt,
            hasUploadedAt: !!receipt?.uploadedAt,
            hasName: !!(receipt?.originalName || receipt?.fileName),
            hasUploadedBy: !!receipt?.uploadedBy,
            isImage: isImageFile,
            hasDownloadURL: !!receipt?.downloadURL,
            hasStoragePath: !!receipt?.storagePath,
            mimeType: receipt?.mimeType,
            receipt: receipt
          })
        }
        
        return isValid
      })

      console.log('Valid receipts for export:', validReceipts.length, validReceipts)

      if (validReceipts.length === 0) {
        // More specific error message
        const imageCount = receipts.filter(r => r.mimeType?.startsWith('image/')).length
        const totalCount = receipts.length
        
        if (imageCount === 0) {
          throw new Error(`No image files found in the ${totalCount} selected receipts. Only image files (JPEG, PNG, WebP) can be exported to PDF.`)
        } else {
          throw new Error(`Found ${imageCount} image files but none have valid download URLs. Please try refreshing the page and try again.`)
        }
      }

      if (validReceipts.length < receipts.length) {
        const nonImageCount = receipts.length - validReceipts.length
        console.warn(`Filtered out ${nonImageCount} non-image receipts (only images can be exported to PDF)`)
      }

      const exportOptions: ExportOptions = {
        receipts: validReceipts,
        dateFrom,
        dateTo,
        workspaceName
      }

      progress.updateProgress(`Loading ${validReceipts.length} receipt images...`)
      
      await exportReceiptsToPDF(exportOptions)
      
      progress.updateProgress('Download starting...')
      
      // Small delay to show completion message
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      if (validReceipts.length < receipts.length) {
        const nonImageCount = receipts.length - validReceipts.length
        toast.success(`Successfully exported ${validReceipts.length} images to PDF (${nonImageCount} non-image files were skipped)`)
      } else {
        toast.success(`Successfully exported ${validReceipts.length} receipt images to PDF`)
      }
    } catch (error) {
      console.error('Export error:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to export receipts')
    } finally {
      progress.hide()
      setIsExporting(false)
    }
  }

  return (
    <button
      onClick={handleExport}
      disabled={disabled || isExporting || receipts.length === 0}
      className={`inline-flex items-center px-4 py-2 text-sm font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
        disabled || isExporting || receipts.length === 0
          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
          : 'bg-blue-600 text-white hover:bg-blue-700'
      }`}
      title={
        receipts.length === 0 
          ? 'No receipts to export' 
          : !dateFrom || !dateTo 
          ? 'Please select date range' 
          : `Export ${receipts.filter(r => r.mimeType?.startsWith('image/') && (r.downloadURL || r.storagePath)).length} image receipt${receipts.filter(r => r.mimeType?.startsWith('image/') && (r.downloadURL || r.storagePath)).length !== 1 ? 's' : ''} to PDF`
      }
    >
      <ArrowDownTrayIcon className="w-4 h-4 mr-2" />
      {isExporting ? 'Exporting Images...' : 'Export Images PDF'}
    </button>
  )
}
