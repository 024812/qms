import { getRequestConfig } from 'next-intl/server';
import { hasLocale, type AbstractIntlMessages } from 'next-intl';
import enMessages from '../../messages/en.json';
import zhMessages from '../../messages/zh.json';
import { routing } from './routing';

type AppLocale = (typeof routing.locales)[number];

const messagesByLocale: Record<AppLocale, AbstractIntlMessages> = {
  en: enMessages,
  zh: zhMessages,
};

export default getRequestConfig(async ({ requestLocale }) => {
  // This typically corresponds to the `[locale]` segment
  const requestedLocale = await requestLocale;

  // Ensure that a valid locale is used
  const locale: AppLocale = hasLocale(routing.locales, requestedLocale)
    ? requestedLocale
    : routing.defaultLocale;

  return {
    locale,
    messages: messagesByLocale[locale],
  };
});
