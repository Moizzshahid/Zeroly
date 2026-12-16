import SuggestForm from '@/components/SuggestForm';

export const metadata = {
  title: 'Suggest a tool or an offer | Zeroly',
  description: 'Know a tool or an offer that belongs on Zeroly? Send it over and we’ll take a look.',
  alternates: { canonical: '/suggest' },
};

export default function SuggestPage({ searchParams }) {
  return (
    <>
      <section className="page-head">
        <h1>Suggest a <em>tool</em></h1>
        <p>Know a tool that’s missing, or an offer we haven’t listed? Tell us. We read every one, and we only add what we can check on the official page.</p>
      </section>
      <SuggestForm initialKind={searchParams?.kind === 'offer' ? 'offer' : 'tool'} />
    </>
  );
}
