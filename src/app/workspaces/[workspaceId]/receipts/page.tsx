import { Metadata } from 'next'
import ReceiptList from '@/components/receipts/ReceiptList'
import ReceiptUploadForm from '@/components/receipts/ReceiptUploadForm'
import ClientReceiptsPage from '@/components/receipts/ClientReceiptsPage'

interface ReceiptsPageProps {
  params: Promise<{
    workspaceId: string
  }>
}

export const metadata: Metadata = {
  title: 'Receipts | Research Fund Tracker',
  description: 'View and manage uploaded receipts in your workspace',
}

export default async function ReceiptsPage({ params }: ReceiptsPageProps) {
  const { workspaceId } = await params
  
  return <ClientReceiptsPage workspaceId={workspaceId} />
}
