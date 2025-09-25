import fs from 'fs';
import path from 'path';
import pdf from 'pdf-parse';
import mammoth from 'mammoth';
import fetch from 'node-fetch';
import { v4 as uuidv4 } from 'uuid';

interface ProcessResult {
  text: string;
  docId: string;
}

export async function processDocument(blobUrl: string, fileName: string): Promise<ProcessResult> {
  try {
    // Validate inputs
    if (!blobUrl || !fileName) {
      throw new Error('Blob URL and filename are required');
    }

    // Fetch the file from blob URL
    const response = await fetch(blobUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch document: ${response.status} ${response.statusText}`);
    }
    const buffer = await response.arrayBuffer();

    // Validate buffer
    if (buffer.byteLength === 0) {
      throw new Error('Downloaded document is empty');
    }

    // Determine file type from extension
    const ext = path.extname(fileName).toLowerCase();
    let text = '';

    switch (ext) {
      case '.pdf':
        const pdfData = await pdf(Buffer.from(buffer));
        text = pdfData.text || '';
        break;
      case '.docx':
        const docxResult = await mammoth.extractRawText({ buffer: Buffer.from(buffer) });
        text = docxResult.value || '';
        break;
      case '.txt':
        text = Buffer.from(buffer).toString('utf-8');
        break;
      default:
        throw new Error(`Unsupported file type: ${ext}`);
    }

    // Validate extracted text
    if (!text.trim()) {
      throw new Error('No text could be extracted from the document');
    }

    if (text.length < 10) {
      throw new Error('Extracted text is too short - document may be corrupted or password protected');
    }

    if (text.length > 10_000_000) { // 10MB limit for text
      throw new Error('Extracted text is too large - document may be corrupted or contain binary data');
    }

    const docId = uuidv4(); // Generate if not provided, or use existing

    return { text, docId };
  } catch (error) {
    console.error('Document processing error:', error);
    throw new Error(`Processing failed: ${(error as Error).message}`);
  }
}