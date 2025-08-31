'use client'

import { useMemo, useState } from 'react'
import type { ReceiptResponse } from '@/lib/validations/receipt'
import type { ReceiptFilters } from '@/components/receipts/ReceiptFilters'

export function useReceiptsFilter(receipts: ReceiptResponse[] = []) {
  const [filters, setFilters] = useState<ReceiptFilters>({
    search: '',
    mimeType: '',
    dateFrom: '',
    dateTo: '',
    sortBy: 'uploadedAt',
    sortOrder: 'desc'
  })

  const filteredAndSortedReceipts = useMemo(() => {
    let filtered = [...receipts]

    // Apply search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase()
      filtered = filtered.filter(receipt => {
        const fileName = receipt.fileName?.toLowerCase() || ''
        const originalName = receipt.originalName?.toLowerCase() || ''
        const ocrText = receipt.ocrText?.toLowerCase() || ''
        const uploaderName = receipt.uploadedBy?.name?.toLowerCase() || ''
        const uploaderEmail = receipt.uploadedBy?.email?.toLowerCase() || ''
        
        return fileName.includes(searchLower) || 
               originalName.includes(searchLower) ||
               ocrText.includes(searchLower) || 
               uploaderName.includes(searchLower) ||
               uploaderEmail.includes(searchLower)
      })
    }

    // Apply mime type filter
    if (filters.mimeType) {
      filtered = filtered.filter(receipt => receipt.mimeType === filters.mimeType)
    }

    // Apply date range filters
    if (filters.dateFrom) {
      const fromDate = new Date(filters.dateFrom)
      fromDate.setHours(0, 0, 0, 0)
      filtered = filtered.filter(receipt => {
        const receiptDate = new Date(receipt.uploadedAt)
        return receiptDate >= fromDate
      })
    }

    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo)
      toDate.setHours(23, 59, 59, 999)
      filtered = filtered.filter(receipt => {
        const receiptDate = new Date(receipt.uploadedAt)
        return receiptDate <= toDate
      })
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let comparison = 0

      switch (filters.sortBy) {
        case 'uploadedAt':
          comparison = new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime()
          break
        case 'fileName':
          comparison = (a.fileName || '').localeCompare(b.fileName || '')
          break
        case 'size':
          comparison = (a.size || 0) - (b.size || 0)
          break
        default:
          comparison = 0
      }

      return filters.sortOrder === 'desc' ? -comparison : comparison
    })

    return filtered
  }, [receipts, filters])

  return {
    filters,
    setFilters,
    filteredReceipts: filteredAndSortedReceipts,
    totalReceipts: filteredAndSortedReceipts.length,
    originalCount: receipts.length
  }
}
