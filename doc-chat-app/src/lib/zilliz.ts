import { MilvusClient, FieldType } from '@zilliz/milvus2-sdk-node';

const COLLECTION_NAME = process.env.ZILLIZ_COLLECTION_NAME || 'doc_embeddings';
const EMBEDDING_DIM = 1024; // mistral-embed dimension

let client: MilvusClient | null = null;

export async function initZilliz() {
  if (client) return client;

  const uri = process.env.ZILLIZ_ENDPOINT;
  const token = process.env.ZILLIZ_API_KEY;

  if (!uri || !token) {
    throw new Error('Zilliz URI and token are required');
  }

  // Create client
  client = new MilvusClient(uri, token);

  // Create collection if not exists
  try {
    const hasCollection = await client.hasCollection({
      collection_name: COLLECTION_NAME,
    });

    if (!hasCollection) {
      // Define schema using FieldType
      const schema = [
        new FieldType({
          name: 'id',
          type: 'Int64',
          isPrimary: true,
          autoId: true,
        }),
        new FieldType({
          name: 'embedding',
          type: 'FloatVector',
          params: { dim: EMBEDDING_DIM },
        }),
        new FieldType({
          name: 'doc_id',
          type: 'VarChar',
          params: { max_length: 36 },
        }),
        new FieldType({
          name: 'chunk_index',
          type: 'Int64',
        }),
      ];

      await client.createCollection({
        collection_name: COLLECTION_NAME,
        fields: schema,
      });

      // Create index
      await client.createIndex({
        collection_name: COLLECTION_NAME,
        field_name: 'embedding',
        index_params: {
          index_type: 'IVF_FLAT',
          metric_type: 'L2',
          params: { nlist: 128 },
        },
      });

      // Load collection
      await client.loadCollection({
        collection_name: COLLECTION_NAME,
      });
    }
  } catch (error) {
    console.error('Zilliz initialization error:', error);
    throw error;
  }

  return client;
}

export async function insertChunks(
  chunks: Array<{
    embedding: number[];
    docId: string;
    chunkIndex: number;
  }>
) {
  const client = await initZilliz();

  const data = chunks.map(chunk => ({
    embedding: chunk.embedding,
    doc_id: chunk.docId,
    chunk_index: chunk.chunkIndex,
  }));

  const result = await client.insert({
    collection_name: COLLECTION_NAME,
    data: data,
  });

  return result;
}

export async function searchChunks(
  queryEmbedding: number[],
  topK: number = 5,
  docId?: string
) {
  const client = await initZilliz();

  const filter = docId ? `doc_id == "${docId}"` : '';

  const searchParams = {
    collection_name: COLLECTION_NAME,
    vector: queryEmbedding,
    filter: filter,
    params: { nprobe: 10 },
    limit: topK,
    metric_type: 'L2',
    output_fields: ['doc_id', 'chunk_index'],
  };

  const results = await client.search(searchParams);
  return results || []; // Return search results
}