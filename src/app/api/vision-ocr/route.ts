import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { uploadFileToCloudinary } from '@/lib/storageCloudinary'
import connectDB from '@/lib/mongodb'
import Receipt from '@/models/Receipt'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'

interface ExtractedItem {
  item: string
  price: string
}

export async function POST(req: NextRequest) {
  try {
    const { imageBase64, workspaceId } = await req.json();

    // Validate input
    if (!imageBase64) {
      return NextResponse.json(
        { success: false, message: "Image data is required", items: [] },
        { status: 400 }
      );
    }

    if (!workspaceId) {
      return NextResponse.json(
        { success: false, message: "Workspace ID is required", items: [] },
        { status: 400 }
      );
    }

    // Get user from JWT token
    const authHeader = req.headers.get('authorization')
    let userId = null
    
    if (authHeader?.startsWith('Bearer ')) {
      try {
        const token = authHeader.substring(7)
        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any
        userId = decoded.userId
        console.log('🔐 JWT decoded successfully, userId:', userId)
      } catch (error) {
        console.error('JWT verification error:', error)
      }
    } else {
      console.log('❌ No Authorization header found')
    }

    // Check if API key is configured
    if (!process.env.OPENROUTER_API_KEY_VISION) {
      console.error("OPENROUTER_API_KEY_VISION not configured");
      return NextResponse.json(
        { success: false, message: "OCR service not configured", items: [] },
        { status: 500 }
      );
    }

  const body = {
    model: "google/gemma-3-27b-it:free",
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Ekstrak semua item belanja dan harga dari gambar nota/struk ini. Format hasil dalam JSON array dengan struktur: [{\"item\":\"nama_barang\",\"price\":\"harga_numerik\"}]. Contoh: [{\"item\":\"Buku Tulis\",\"price\":\"5000\"},{\"item\":\"Pulpen\",\"price\":\"3000\"}]. Hanya berikan array JSON tanpa teks lain."
          },
          {
            type: "image_url",
            image_url: {
              url: `data:image/png;base64,${imageBase64}`
            }
          }
        ]
      }
    ],
    max_tokens: 1000
  };

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY_VISION}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://finance-tracker.vercel.app",
      "X-Title": "Research Fund Tracker"
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    console.error("OpenRouter API error:", response.status, response.statusText);
    return NextResponse.json(
      { success: false, message: "Failed to process image", items: [] },
      { status: 500 }
    );
  }

  const result = await response.json();
  const text = result?.choices?.[0]?.message?.content || "";
  
  // Extract JSON array from response
  const match = text.match(/\[[\s\S]*\]/);
  let items = [];
  
  try {
    if (match) {
      items = JSON.parse(match[0]);
      // Validate items structure
      items = items.filter((item: any) => 
        item && 
        typeof item.item === 'string' && 
        (typeof item.price === 'string' || typeof item.price === 'number')
      ).map((item: any) => ({
        item: item.item,
        price: String(item.price)
      }));
    }
  } catch (parseError) {
    console.error("JSON parsing error:", parseError);
    items = [];
  }

  // Upload image to Cloudinary and save to receipts if items were found
  let receiptData = null
  if (items.length > 0 && workspaceId) {
    try {
      // Convert base64 to buffer
      const base64Data = imageBase64.replace(/^data:image\/[a-z]+;base64,/, "")
      const imageBuffer = Buffer.from(base64Data, 'base64')
      
      // Upload to Cloudinary
      const uploadResult = await uploadFileToCloudinary(
        imageBuffer, 
        `ocr_receipt_${Date.now()}.jpg`, 
        workspaceId
      )
      
      if (uploadResult.downloadURL) {
        // Connect to database
        await connectDB()
        
        // If no userId from token, get workspace owner as fallback
        let uploaderUserId = userId
        if (!uploaderUserId) {
          const Workspace = (await import('@/models/Workspace')).default
          const workspace = await Workspace.findById(workspaceId)
          if (workspace) {
            uploaderUserId = workspace.owner.toString()
            console.log('📝 Using workspace owner as uploader:', uploaderUserId)
          }
        }
        
        // Skip receipt creation if still no user found
        if (!uploaderUserId) {
          console.log('❌ No uploader found, skipping receipt creation')
          receiptData = {
            message: 'OCR processed but receipt not saved (no user found)'
          }
        } else {
          // Create receipt record
          const receipt = new Receipt({
            fileName: `OCR Receipt ${new Date().toLocaleDateString()}`,
            originalName: `ocr_receipt_${Date.now()}.jpg`,
            size: imageBuffer.length,
            mimeType: 'image/jpeg',
            storagePath: uploadResult.publicId, // Cloudinary public ID
            workspaceId: new mongoose.Types.ObjectId(workspaceId),
            uploadedBy: new mongoose.Types.ObjectId(uploaderUserId),
            ocrText: `Auto-generated from OCR processing. Items found: ${items.length}`,
            parsedItems: items.map((item: ExtractedItem) => ({
              description: item.item || 'Unknown item',
              amount: parseFloat(item.price.replace(/[^\d.-]/g, '')) || 0,
              confidence: 0.8 // Default confidence for OCR items
            }))
          })
          
          const savedReceipt = await receipt.save()
          receiptData = {
            receiptId: savedReceipt._id,
            downloadURL: uploadResult.downloadURL,
            message: 'Receipt saved automatically'
          }
          
          console.log('✅ Receipt saved successfully:', {
            id: savedReceipt._id,
            workspaceId: savedReceipt.workspaceId,
            fileName: savedReceipt.fileName,
            uploadedBy: savedReceipt.uploadedBy
          })
        }
      }
    } catch (uploadError) {
      console.error('Error saving receipt:', uploadError)
      // Continue without failing the OCR process
    }
  }

  return NextResponse.json({ 
    success: true, 
    message: "Image processed successfully", 
    items,
    receipt: receiptData
  });

  } catch (error) {
    console.error("Vision OCR Error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error", items: [] },
      { status: 500 }
    );
  }
}
