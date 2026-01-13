import { Suspense } from 'react';
import SessionSparringClient from './SessionSparringClient';

interface PageProps {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const SessionPage = async ({ params, searchParams }: PageProps) => {
  const { sessionId } = await params;
  const search = await searchParams;
  const token = typeof search.t === 'string' ? search.t : undefined;
  const lang = typeof search.lang === 'string' ? search.lang : 'fi';

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="flex items-center gap-3 text-gray-400">
            <svg
              className="animate-spin h-6 w-6"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <span>Loading session...</span>
          </div>
        </div>
      }
    >
      <SessionSparringClient
        sessionId={sessionId}
        initialToken={token}
        initialLang={lang as 'fi' | 'sv'}
      />
    </Suspense>
  );
};

export default SessionPage;
