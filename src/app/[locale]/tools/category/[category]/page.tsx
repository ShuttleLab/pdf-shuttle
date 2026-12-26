import { getTranslations, setRequestLocale } from 'next-intl/server';
import { locales, type Locale } from '@/lib/i18n/config';
import { generateBaseMetadata } from '@/lib/seo';
import { siteConfig } from '@/config/site';
import { TOOL_CATEGORIES, type ToolCategory } from '@/types/tool';
import CategoryPageClient from './CategoryPageClient';
import { notFound } from 'next/navigation';

const CATEGORY_TRANSLATION_KEYS: Record<ToolCategory, string> = {
    'edit-annotate': 'editAnnotate',
    'convert-to-pdf': 'convertToPdf',
    'convert-from-pdf': 'convertFromPdf',
    'organize-manage': 'organizeManage',
    'optimize-repair': 'optimizeRepair',
    'secure-pdf': 'securePdf',
};

export function generateStaticParams() {
    return locales.flatMap((locale) =>
        TOOL_CATEGORIES.map((category) => ({
            locale,
            category,
        }))
    );
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; category: string }> }) {
    const { locale: localeParam, category } = await params;
    const locale = locales.includes(localeParam as Locale) ? (localeParam as Locale) : 'en';
    const validCategory = TOOL_CATEGORIES.includes(category as ToolCategory) ? (category as ToolCategory) : null;

    if (!validCategory) {
        return { title: siteConfig.name };
    }

    const t = await getTranslations({ locale, namespace: 'home' });
    const categoryKey = CATEGORY_TRANSLATION_KEYS[validCategory];
    const categoryName = t(`categories.${categoryKey}`);
    const categoryDescription = t(`categoriesDescription.${categoryKey}`);

    return generateBaseMetadata({
        locale,
        path: `/tools/category/${category}`,
        title: `${categoryName} - ${siteConfig.name}`,
        description: categoryDescription,
    });
}

export default async function CategoryPage({ params }: { params: Promise<{ locale: string; category: string }> }) {
    const { locale, category } = await params;

    // Validate category
    if (!TOOL_CATEGORIES.includes(category as ToolCategory)) {
        notFound();
    }

    // Enable static rendering
    setRequestLocale(locale);

    // Get localized content for tools
    const { tools } = await import('@/config/tools');
    const { getToolContent } = await import('@/config/tool-content');

    const localizedToolContent = tools.reduce((acc, tool) => {
        const content = getToolContent(locale as Locale, tool.id);
        if (content) {
            acc[tool.id] = {
                title: content.title,
                description: content.metaDescription
            };
        }
        return acc;
    }, {} as Record<string, { title: string; description: string }>);

    return (
        <CategoryPageClient
            locale={locale as Locale}
            category={category as ToolCategory}
            localizedToolContent={localizedToolContent}
        />
    );
}
