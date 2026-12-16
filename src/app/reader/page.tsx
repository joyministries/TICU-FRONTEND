import ReaderFrame from './ReaderFrame';

export const dynamic = 'force-dynamic';

export default function ReaderPage({
  searchParams,
}: {
  searchParams?: { url?: string | string[] };
}) {
  const raw = Array.isArray(searchParams?.url) ? searchParams?.url[0] : searchParams?.url;
  return <ReaderFrame url={typeof raw === 'string' ? raw : ''} />;
}
