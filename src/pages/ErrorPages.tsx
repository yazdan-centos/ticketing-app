import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { fa } from '@/i18n/fa';

const Wrap = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[3]};
  padding: ${({ theme }) => `${theme.spacing[16]} ${theme.spacing[4]}`};
  text-align: center;
  .code { font-size: 4rem; font-weight: ${({ theme }) => theme.typography.weight.bold}; color: ${({ theme }) => theme.colors.brand}; line-height: 1; }
  h1 { font-size: ${({ theme }) => theme.typography.size['2xl']}; }
  p { color: ${({ theme }) => theme.colors.textMuted}; max-width: 420px; }
`;

const HomeLink = styled(Link)`
  margin-block-start: ${({ theme }) => theme.spacing[3]};
  padding: ${({ theme }) => `${theme.spacing[2]} ${theme.spacing[5]}`};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.colors.brand};
  color: ${({ theme }) => theme.colors.textOnBrand};
  &:hover { background: ${({ theme }) => theme.colors.brandHover}; color: ${({ theme }) => theme.colors.textOnBrand}; }
`;

const ErrorPage = ({ code, title, text }: { code: string; title: string; text: string }) => (
  <Wrap>
    <span className="code" aria-hidden="true">{code}</span>
    <h1>{title}</h1>
    <p>{text}</p>
    <HomeLink to="/">{fa.errors.backToHome}</HomeLink>
  </Wrap>
);

export const ForbiddenPage = () => (
  <ErrorPage code="۴۰۳" title={fa.errors.forbiddenTitle} text={fa.errors.forbiddenText} />
);

export const NotFoundPage = () => (
  <ErrorPage code="۴۰۴" title={fa.errors.pageNotFoundTitle} text={fa.errors.pageNotFoundText} />
);
