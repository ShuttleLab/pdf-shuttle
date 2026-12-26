import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { locales, type Locale } from '@/lib/i18n/config';
import { getCanonicalUrl } from '@/lib/seo';
import WorkflowPageClient from './WorkflowPageClient';

export function generateStaticParams() {
    return locales.map((locale) => ({ locale }));
}

interface WorkflowPageProps {
    params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: WorkflowPageProps): Promise<Metadata> {
    const { locale: localeParam } = await params;
    const locale = locales.includes(localeParam as Locale) ? (localeParam as Locale) : 'en';
    const t = await getTranslations({ locale, namespace: 'workflow' });

    return {
        title: t('metaTitle'),
        description: t('metaDescription'),
        alternates: { canonical: getCanonicalUrl(locale, '/workflow') },
        // Interactive builder page: keep it out of the index (and avoid it
        // inheriting the homepage canonical) while still following its links.
        robots: { index: false, follow: true },
    };
}

export default async function WorkflowPage({ params }: WorkflowPageProps) {
    const { locale } = await params;

    // Enable static rendering
    setRequestLocale(locale);

    return <WorkflowPageClient locale={locale as Locale} />;
}
