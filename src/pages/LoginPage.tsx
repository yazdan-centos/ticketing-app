import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { yupResolver } from '@hookform/resolvers/yup';
import styled from 'styled-components';
import * as yup from 'yup';
import { getErrorMessage } from '@/api/errors';
import MapnaLogo from '@/assets/logo/MapnaLogo.jsx';
import { useAuth } from '@/auth';
import { LogoMark } from '@/components/layout/Sidebar';
import { Alert } from '@/components/ui/Alert';
import { EyeIcon, EyeOffIcon } from '@/components/ui/icons';
import { Button, IconButton } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ThemeToggle } from '@/theme/ThemeToggle';
import { fa } from '@/i18n/fa';

const schema = yup.object({
  username: yup.string().trim().required(),
  password: yup.string().required(),
});
type LoginForm = yup.InferType<typeof schema>;

const Page = styled.div`
  display: grid;
  min-height: 100vh;
  background: ${({ theme }) => theme.colors.bg};
  ${({ theme }) => theme.media.up.lg} { grid-template-columns: 1fr 1fr; }
`;

const BrandPanel = styled.aside`
  display: none;
  flex-direction: column;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing[4]};
  padding: ${({ theme }) => theme.spacing[16]};
  background:
    radial-gradient(ellipse at bottom left, rgba(42, 196, 190, 0.12), transparent 60%),
    linear-gradient(145deg, ${({ theme }) => theme.palette.primary[800]}, ${({ theme }) => theme.palette.primary[900]});
  color: #fff;
  h2 { font-size: ${({ theme }) => theme.typography.size['3xl']}; }
  p { color: ${({ theme }) => theme.palette.primary[100]}; font-size: ${({ theme }) => theme.typography.size.lg}; max-width: 420px; }
  ${LogoMark} { width: 56px; height: 56px; background: rgba(255, 255, 255, 0.16); }
  ${({ theme }) => theme.media.up.lg} { display: flex; }
`;

const FormPanel = styled.main`
  display: grid;
  place-items: center;
  padding: ${({ theme }) => theme.spacing[6]};
  background: ${({ theme }) => theme.colors.surface};
`;

const Panel = styled.div`
  width: min(420px, 100%);
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing[5]};
  h1 { font-size: ${({ theme }) => theme.typography.size['2xl']}; }
  .subtitle { color: ${({ theme }) => theme.colors.textMuted}; margin-block-start: ${({ theme }) => theme.spacing[1]}; }
`;

const Form = styled.form`display: flex; flex-direction: column; gap: ${({ theme }) => theme.spacing[4]};`;

export const LoginPage = () => {
  const { login, sessionExpired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginForm>({
    resolver: yupResolver(schema),
    defaultValues: { username: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await login(values);
      navigate(from, { replace: true });
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    }
  });

  return (
    <Page>
      <BrandPanel>
        <div style={{ display: 'flex', alignItems: 'center', width: "6.125rem",height:"6.125rem", gap: '1rem' }}>
          <MapnaLogo size="100%" backgroundColor="transparent" title={fa.app.name} />
        </div>
        <h2>{fa.app.name}</h2>
        <p>{fa.app.tagline}</p>
      </BrandPanel>

      <FormPanel>
        <Panel>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h1>{fa.auth.loginTitle}</h1>
              <ThemeToggle />
            </div>
            <p className="subtitle">{fa.auth.loginSubtitle}</p>
          </div>

          {sessionExpired && !error && <Alert tone="info">{fa.auth.sessionExpired}</Alert>}
          {error && <Alert tone="danger">{error}</Alert>}

          <Form onSubmit={(event) => { void onSubmit(event); }} noValidate>
            <Input
              ltr
              label={fa.auth.username}
              autoComplete="username"
              autoFocus
              required
              error={errors.username?.message}
              {...register('username')}
            />
            <Input
              ltr
              type={showPassword ? 'text' : 'password'}
              action={
                <IconButton
                  label={showPassword ? fa.auth.hidePassword : fa.auth.showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </IconButton>
              }
              label={fa.auth.password}
              autoComplete="current-password"
              required
              error={errors.password?.message}
              {...register('password')}
            />
            <Button type="submit" fullWidth loading={isSubmitting}>
              {isSubmitting ? fa.auth.loggingIn : fa.auth.login}
            </Button>
          </Form>
        </Panel>
      </FormPanel>
    </Page>
  );
};
