import { NextRequest, NextResponse } from 'next/server';
import { initZilliz, searchChunks } from '@/lib/zilliz';
import { generateQueryEmbedding } from '@/lib/generateEmbeddings';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query, docId, topK = 5 } = body;

    if (!query) {
      return NextResponse.json({ error: 'Query is required' }, { status: 400 });
    }

    // Generate query embedding
    const queryEmbedding = await generateQueryEmbedding(query);

    // Search Zilliz for similar chunks
    const searchResult = await searchChunks(queryEmbedding, topK, docId);

    // Format results (content would need to be stored in Zilliz or fetched separately)
    const retrievedChunks = searchResult.results?.map((result: any) => ({
      id: result.id,
      metadata: {
        docId: result.doc_id,
        chunkIndex: result.chunk_index,
      },
      score: result.distance, // Lower is better for L2 distance
    })) || [];

    return NextResponse.json({
      query,
      retrievedChunks,
      count: retrievedChunks.length,
    });
  } catch (error) {
    console.error('Retrieval error:', error);
    return NextResponse.json(
      { error: 'Retrieval failed', message: (error as Error).message },
      { status: 500 }
    );
  }
}