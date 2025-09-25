import UploadDocument from '@/components/UploadDocument';
import ChatInterface from '@/components/ChatInterface';

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            AI Document Understanding Chat
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Upload your documents and chat with them using advanced AI. Powered by Zilliz Cloud, Vercel AI Gateway, and Mistral models.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="md:col-span-1">
            <UploadDocument />
          </div>
          <div className="md:col-span-1">
            <ChatInterface />
          </div>
        </div>

        <div className="mt-12 text-center text-gray-500 text-sm">
          <p>Upload a document on the left, then chat about its contents on the right.</p>
          <p className="mt-2">Supports PDF, DOCX, and TXT files up to 50MB.</p>
        </div>
      </div>
    </main>
  );
}
