declare module '@zilliz/milvus2-sdk-node' {
  export class MilvusClient {
    constructor(uri: string, token: string);
    hasCollection(params: any): Promise<boolean>;
    createCollection(params: any): Promise<void>;
    createIndex(params: any): Promise<void>;
    loadCollection(params: any): Promise<void>;
    insert(params: any): Promise<any>;
    search(params: any): Promise<any>;
  }

  export class FieldType {
    constructor(params: any);
  }

  export const DataType: any;
  export const IndexType: any;
  export const MetricType: any;
}