import * as yup from 'yup';
import { fa } from '@/i18n/fa';

/** Persian default messages for every yup rule (imported once in main.tsx). */
yup.setLocale({
  mixed: {
    required: fa.validation.required,
    notType: () => fa.validation.required,
  },
  string: {
    email: fa.validation.email,
    min: ({ min }) => fa.validation.minLength(min),
    max: ({ max }) => fa.validation.maxLength(max),
  },
});
