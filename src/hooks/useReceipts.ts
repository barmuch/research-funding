'use client'

import useSWR from 'swr'
import { ReceiptsListResponse } from '@/lib/validations/receipt'

const fetcher = async (url: string) => {
  const token = localStorage.getItem('token')
  
  const response = await fetch(url, {
    headers: {
      'Authorization': token ? `Bearer ${token}` : '',
      'Content-Type': 'application/json'
    }
  })

  if (!response.ok) {
    const error = new Error('Failed to fetch receipts')
    ;(error as any).info = await response.text()
    ;(error as any).status = response.status
    throw error
  }

  const result = await response.json()
  return result.success ? result.data : null
}

interface UseReceiptsProps {
  workspaceId: string
  limit?: number
  offset?: number
}

export function useReceipts({ workspaceId, limit = 50, offset = 0 }: UseReceiptsProps) {
  const queryParams = new URLSearchParams({
    workspaceId,
    limit: limit.toString(),
    offset: offset.toString()
  })

  const { data, error, isLoading, mutate } = useSWR<ReceiptsListResponse>(
    workspaceId ? `/api/receipts?${queryParams}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      dedupingInterval: 30000, // 30 seconds
    }
  )

  return {
    receipts: data?.receipts || [],
    pagination: data?.pagination || { total: 0, limit, offset, hasMore: false },
    isLoading,
    error,
    mutate,
    refetch: () => mutate()
  }
}

// Helper function to delete a receipt
export async function deleteReceipt(receiptId: string): Promise<boolean> {
  try {
    const token = localStorage.getItem('token')
    
    const response = await fetch(`/api/receipts/${receiptId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': token ? `Bearer ${token}` : '',
        'Content-Type': 'application/json'
      }
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.message || 'Failed to delete receipt')
    }

    return true
  } catch (error) {
    console.error('Delete receipt error:', error)
    throw error
  }
}
