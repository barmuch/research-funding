import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IReceipt extends Document {
  _id: mongoose.Types.ObjectId
  workspaceId: mongoose.Types.ObjectId
  fileName: string
  originalName: string
  mimeType: string
  size: number
  storagePath: string
  ocrText?: string
  parsedItems?: Array<{
    description: string
    amount: number
    confidence: number
  }>
  uploadedBy: mongoose.Types.ObjectId
  uploadedAt: Date
  createdAt: Date
  updatedAt: Date
}

export interface IReceiptModel extends Model<IReceipt> {
  getReceiptsByWorkspace(workspaceId: string, limit?: number, offset?: number): Promise<IReceipt[]>
  getReceiptCount(workspaceId: string): Promise<number>
}

const receiptSchema = new Schema<IReceipt>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: [true, 'Workspace ID is required'],
      index: true
    },
    fileName: {
      type: String,
      required: [true, 'File name is required'],
      trim: true,
      maxlength: [255, 'File name cannot exceed 255 characters']
    },
    originalName: {
      type: String,
      required: [true, 'Original file name is required'],
      trim: true,
      maxlength: [255, 'Original file name cannot exceed 255 characters']
    },
    mimeType: {
      type: String,
      required: [true, 'MIME type is required'],
      trim: true,
      enum: {
        values: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
        message: 'Invalid file type. Only JPEG, PNG, WebP, and PDF are allowed'
      }
    },
    size: {
      type: Number,
      required: [true, 'File size is required'],
      min: [1, 'File size must be greater than 0'],
      max: [10 * 1024 * 1024, 'File size cannot exceed 10MB'] // 10MB limit
    },
    storagePath: {
      type: String,
      required: [true, 'Storage path is required'],
      trim: true
    },
    ocrText: {
      type: String,
      trim: true,
      maxlength: [10000, 'OCR text cannot exceed 10000 characters']
    },
    parsedItems: [{
      description: {
        type: String,
        required: true,
        trim: true,
        maxlength: [200, 'Item description cannot exceed 200 characters']
      },
      amount: {
        type: Number,
        required: true,
        min: [0, 'Amount must be positive']
      },
      confidence: {
        type: Number,
        required: true,
        min: [0, 'Confidence must be between 0 and 1'],
        max: [1, 'Confidence must be between 0 and 1']
      }
    }],
    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Uploader is required'],
      index: true
    },
    uploadedAt: {
      type: Date,
      required: [true, 'Upload date is required'],
      default: Date.now,
      index: true
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform: function(doc, ret: Record<string, unknown>) {
        ret.id = ret._id
        delete ret._id
        delete ret.__v
        return ret
      }
    }
  }
)

// Indexes for performance
receiptSchema.index({ workspaceId: 1, uploadedAt: -1 }) // Main query: workspace receipts sorted by date
receiptSchema.index({ workspaceId: 1, uploadedBy: 1 }) // Filter by uploader
receiptSchema.index({ workspaceId: 1, mimeType: 1 }) // Filter by file type

// Static methods
receiptSchema.statics.getReceiptsByWorkspace = async function(
  workspaceId: string, 
  limit: number = 50, 
  offset: number = 0
): Promise<IReceipt[]> {
  const workspaceObjectId = new mongoose.Types.ObjectId(workspaceId)
  return this.find({ workspaceId: workspaceObjectId })
    .populate('uploadedBy', 'name email')
    .sort({ uploadedAt: -1 })
    .skip(offset)
    .limit(limit)
    .exec()
}

receiptSchema.statics.getReceiptCount = async function(workspaceId: string): Promise<number> {
  const workspaceObjectId = new mongoose.Types.ObjectId(workspaceId)
  return this.countDocuments({ workspaceId: workspaceObjectId }).exec()
}

// Populate uploadedBy by default
receiptSchema.pre(['find', 'findOne'], function() {
  this.populate('uploadedBy', 'name email')
})

const Receipt = (mongoose.models.Receipt as IReceiptModel) || 
  mongoose.model<IReceipt, IReceiptModel>('Receipt', receiptSchema)

export default Receipt
