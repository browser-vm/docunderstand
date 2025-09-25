import { NextRequest, NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { v4 as uuidv4 } from 'uuid';
import { processDocument } from '@/lib/processDocument';
import { chunkText } from '@/lib/chunkText';
import { generateEmbeddings } from '@/lib/generateEmbeddings';
import { insertChunks } from '@/lib/zilliz';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    const maxSize = 50 * 1024 * 1024; // 50MB

    if (!file.type) {
      return NextResponse.json({ error: 'Invalid file type - no MIME type detected' }, { status: 400 });
    }

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Unsupported file type. Only PDF, DOCX, TXT allowed.' }, { status: 400 });
    }

    if (file.size > maxSize) {
      return NextResponse.json({ error: 'File too large. Max 50MB.' }, { status: 400 });
    }

    // Additional validation for file name
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    if (!fileExtension || !['pdf', 'docx', 'txt'].includes(fileExtension)) {
      return NextResponse.json({ error: 'Invalid file extension. Only PDF, DOCX, TXT allowed.' }, { status: 400 });
    }

    // Check for empty file
    if (file.size === 0) {
      return NextResponse.json({ error: 'File is empty' }, { status: 400 });
    }

    const docId = uuidv4();
    const fileName = `${docId}_${file.name}`;
    const blob = await put(fileName, file.stream(), {
      access: 'public',
    });

    // Trigger processing, chunking, embedding, and storage
    try {
      const { text, docId: processedDocId } = await processDocument(blob.url, file.name);
      const chunks = chunkText(text, docId);
      
      // Generate embeddings for chunks
      const embeddings = await generateEmbeddings(chunks.map(c => c.content));
      
      // Prepare data for Zilliz insert
      const chunkData = chunks.map((chunk, index) => ({
        embedding: embeddings[index],
        docId: chunk.metadata.docId,
        chunkIndex: chunk.metadata.chunkIndex,
      }));

      // Insert into Zilliz
      await insertChunks(chunkData);

      return NextResponse.json({
        docId,
        url: blob.url,
        message: 'Document processed and embedded successfully',
        processed: true,
      });
    } catch (processError) {
      console.error('Processing error:', processError);
      return NextResponse.json({
        docId,
        url: blob.url,
        message: 'File uploaded but processing failed',
        error: (processError as Error).message,
      }, { status: 201 });
    }
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}

// Note: For local dev, you may need to adjust formidable for serverless; this uses FormData directly for Vercel compatibility.