interface Chunk {
  content: string;
  metadata: {
    docId: string;
    chunkIndex: number;
  };
}

export function chunkText(text: string, docId: string, chunkSize: number = 500, overlap: number = 100): Chunk[] {
  // Simple word-based token approximation (actual tokens would use a tokenizer like tiktoken)
  const words = text.split(/\s+/).filter(word => word.length > 0);
  const chunks: Chunk[] = [];
  let startIndex = 0;

  while (startIndex < words.length) {
    const endIndex = Math.min(startIndex + chunkSize, words.length);
    let chunkContent = words.slice(startIndex, endIndex).join(' ');

    // Ensure chunk is not too short (except for last one)
    if (endIndex - startIndex < chunkSize / 2 && endIndex < words.length) {
      chunkContent += ' ' + words.slice(endIndex, endIndex + (chunkSize - (endIndex - startIndex))).join(' ');
    }

    chunks.push({
      content: chunkContent.trim(),
      metadata: {
        docId,
        chunkIndex: chunks.length,
      }
    });

    // Move start for next chunk with overlap (in words, approx tokens)
    startIndex = endIndex - overlap;
    if (startIndex < 0) startIndex = endIndex; // Avoid infinite loop
  }

  return chunks.filter(chunk => chunk.content.length > 50); // Filter very short chunks
}