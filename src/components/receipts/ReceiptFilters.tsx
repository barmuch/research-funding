'use client'

import { useState } from 'react'
import { MagnifyingGlassIcon, FunnelIcon, XMarkIcon, CalendarIcon } from '@heroicons/react/24/outline'
import ExportButton from './ExportButton'
import type { ReceiptResponse } from '@/lib/validations/receipt'

export interface ReceiptFilters {
  search: string
  mimeType: string
  dateFrom: string
  dateTo: string
  sortBy: 'uploadedAt' | 'fileName' | 'size'
  sortOrder: 'asc' | 'desc'
}

interface ReceiptFiltersProps {
  filters: ReceiptFilters
  onFiltersChange: (filters: ReceiptFilters) => void
  totalReceipts: number
  filteredReceipts: ReceiptResponse[]
  workspaceName: string
}

export default function ReceiptFiltersComponent({ 
  filters, 
  onFiltersChange, 
  totalReceipts, 
  filteredReceipts, 
  workspaceName 
}: ReceiptFiltersProps) {
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)

  const handleFilterChange = (key: keyof ReceiptFilters, value: string) => {
    onFiltersChange({
      ...filters,
      [key]: value
    })
  }

  const clearFilters = () => {
    onFiltersChange({
      search: '',
      mimeType: '',
      dateFrom: '',
      dateTo: '',
      sortBy: 'uploadedAt',
      sortOrder: 'desc'
    })
  }

  const hasActiveFilters = filters.search || filters.mimeType || filters.dateFrom || filters.dateTo

  return (
    <div className="bg-white p-4 border-b border-gray-200 space-y-4">
      {/* Search Bar and Basic Controls */}
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search Input */}
        <div className="flex-1 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Search receipts by filename, OCR text..."
          />
        </div>

        {/* Sort Controls */}
        <div className="flex gap-2">
          <select
            value={filters.sortBy}
            onChange={(e) => handleFilterChange('sortBy', e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="uploadedAt">Upload Date</option>
            <option value="fileName">File Name</option>
            <option value="size">File Size</option>
          </select>

          <select
            value={filters.sortOrder}
            onChange={(e) => handleFilterChange('sortOrder', e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="desc">Newest First</option>
            <option value="asc">Oldest First</option>
          </select>
        </div>

        {/* Advanced Filters Toggle */}
        <button
          onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
          className={`inline-flex items-center px-3 py-2 border rounded-md text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            showAdvancedFilters || hasActiveFilters
              ? 'border-blue-300 text-blue-700 bg-blue-50 hover:bg-blue-100'
              : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50'
          }`}
        >
          <FunnelIcon className="h-4 w-4 mr-2" />
          Filters
          {hasActiveFilters && (
            <span className="ml-1 px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded-full">
              {[filters.search, filters.mimeType, filters.dateFrom, filters.dateTo].filter(Boolean).length}
            </span>
          )}
        </button>

        {/* Export Button */}
        <ExportButton
          receipts={filteredReceipts}
          dateFrom={filters.dateFrom}
          dateTo={filters.dateTo}
          workspaceName={workspaceName}
          disabled={!filters.dateFrom || !filters.dateTo}
        />
      </div>

      {/* Advanced Filters */}
      {showAdvancedFilters && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-gray-200">
          {/* File Type Filter */}
          <div>
            <label htmlFor="mimeType" className="block text-sm font-medium text-gray-700 mb-1">
              File Type
            </label>
            <select
              id="mimeType"
              value={filters.mimeType}
              onChange={(e) => handleFilterChange('mimeType', e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">All Types</option>
              <option value="image/jpeg">JPEG Images</option>
              <option value="image/png">PNG Images</option>
              <option value="image/webp">WebP Images</option>
              <option value="application/pdf">PDF Documents</option>
            </select>
          </div>

          {/* Date From */}
          <div>
            <label htmlFor="dateFrom" className="block text-sm font-medium text-gray-700 mb-1">
              From Date
            </label>
            <div className="relative">
              <input
                type="date"
                id="dateFrom"
                value={filters.dateFrom}
                onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Date To */}
          <div>
            <label htmlFor="dateTo" className="block text-sm font-medium text-gray-700 mb-1">
              To Date
            </label>
            <div className="relative">
              <input
                type="date"
                id="dateTo"
                value={filters.dateTo}
                onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Clear Filters */}
          <div className="flex items-end">
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <XMarkIcon className="h-4 w-4 mr-2" />
                Clear Filters
              </button>
            )}
          </div>
        </div>
      )}

      {/* Results Summary */}
      <div className="flex items-center justify-between text-sm text-gray-600">
        <div>
          {hasActiveFilters ? (
            <span>
              Showing filtered results • {totalReceipts} receipt{totalReceipts !== 1 ? 's' : ''} found
            </span>
          ) : (
            <span>
              {totalReceipts} receipt{totalReceipts !== 1 ? 's' : ''} total
            </span>
          )}
        </div>
        
        {/* Export Instructions */}
        {(!filters.dateFrom || !filters.dateTo) && (
          <div className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded">
            💡 Set date range to export images to PDF
          </div>
        )}
        
        {(filters.dateFrom && filters.dateTo) && (
          <div className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
            📄 Only image files will be exported to PDF
          </div>
        )}
      </div>
    </div>
  )
}
