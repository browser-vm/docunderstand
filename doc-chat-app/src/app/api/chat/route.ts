import { NextRequest, NextResponse } from 'next/server';
import { createOpenAI } from '@ai-sdk/openai';
import { generateQueryEmbedding } from '@/lib/generateEmbeddings';
import { initZilliz, searchChunks } from '@/lib/zilliz';

const openai = createOpenAI({
  baseURL: process.env.VERCEL_AI_GATEWAY_URL || 'https://api.openai.com/v1',
  apiKey: process.env.VERCEL_AI_API_KEY || 'dummy-key',
});

const model = openai.chat('stealth/sonoma-dusk-alpha');

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query, docId, topK = 3 } = body;

    if (!query) {
      return NextResponse.json({ error: 'Query is required' }, { status: 400 });
    }

    // Generate query embedding and retrieve relevant chunks
    const queryEmbedding = await generateQueryEmbedding(query);
    const searchResults = await searchChunks(queryEmbedding, topK, docId);

    // Format context from retrieved chunks (assuming content is available in metadata or stored)
    const results = searchResults.results || [];
    const context = results
      .map((result: any) => result.entity || `Chunk ${result.chunk_index} from document ${result.doc_id}`)
      .join('\n\n');

    // RAG prompt
    const prompt = `You are a helpful assistant that answers questions based on the provided document context.

Context:
${context}

User Question: ${query}

Please provide a comprehensive answer based on the context above. If the context doesn't contain enough information to answer the question, say so and provide a general response.`;

    // Generate response using stealth/sonoma-dusk-alpha
    const response = await model.doGenerate({
      prompt: { messages: [{ role: 'user', content: prompt }] } as any,
      temperature: 0.7,
    });
    const text = (response.content[0] as any).text || '';

    return NextResponse.json({
      query,
      response: text,
      contextUsed: context.length > 0,
      retrievedCount: results.length,
    });
  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json(
      { error: 'Chat failed', message: (error as Error).message },
      { status: 500 }
    );
  }
}