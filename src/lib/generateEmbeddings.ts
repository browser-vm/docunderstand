import { createOpenAI } from '@ai-sdk/openai';

const openai = createOpenAI({
  baseURL: process.env.VERCEL_AI_GATEWAY_URL || 'https://ai-gateway.vercel.sh/v1',
  apiKey: process.env.VERCEL_AI_API_KEY || 'dummy-key', // Gateway may not need API key if authenticated via URL
});

const embeddingModel = openai.embedding('mistral/mistral-embed');

export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) {
    return [];
  }

  try {
    // Validate input texts
    const validTexts = texts.filter(text => text && text.trim().length > 0);
    if (validTexts.length === 0) {
      throw new Error('No valid texts provided for embedding generation');
    }

    if (validTexts.length !== texts.length) {
      console.warn(`Filtered out ${texts.length - validTexts.length} empty or invalid texts`);
    }

    const embeddings = await Promise.all(
      validTexts.map(async (text) => {
        if (text.length > 8192) { // Mistral-embed approximate max length
          console.warn('Text truncated for embedding - exceeds max length');
          text = text.substring(0, 8192);
        }

        const { embeddings: resultEmbeddings } = await embeddingModel.doEmbed({
          values: [text],
        });

        if (!resultEmbeddings || resultEmbeddings.length === 0) {
          throw new Error('No embeddings returned from API');
        }

        const embedding = resultEmbeddings[0];
        if (!Array.isArray(embedding) || embedding.length !== 1024) {
          throw new Error(`Invalid embedding format: expected 1024 dimensions, got ${embedding.length}`);
        }

        return embedding;
      })
    );

    return embeddings;
  } catch (error) {
    console.error('Embedding generation error:', error);
    throw new Error(`Failed to generate embeddings: ${(error as Error).message}`);
  }
}

// For single text embedding (for query)
export async function generateQueryEmbedding(text: string): Promise<number[]> {
  const embeddings = await generateEmbeddings([text]);
  return embeddings[0];
}