import {
  Button,
  Card,
  CircularProgress,
  Container,
  Link,
  TextField,
  Typography,
} from '@mui/material';
import {
  Controller,
  useForm,
  type Control,
  type Path,
  type RegisterOptions,
  type SubmitHandler,
} from 'react-hook-form';
import { Link as RouterLink } from 'react-router-dom';
import { useLoginMutation, useRegisterMutation } from './authApi';
import styled from '@emotion/styled';
import { useTranslation } from 'react-i18next';

const PASSWORD_MIN_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SignupPageContainer = styled(Container)`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
`;

const FormCard = styled(Card)`
  padding: 1rem;
`;

const FormContainer = styled('form')`
  display: flex;
  flex-direction: column;
  gap: 2rem;
`;

type SignupFormValues = {
  firstname: string;
  lastname: string;
  email: string;
  password: string;
  confirmPassword: string;
};

interface ISignupField {
  control: Control<SignupFormValues>;
  name: Path<SignupFormValues>;
  label: string;
  rules: RegisterOptions<SignupFormValues, Path<SignupFormValues>>;
  type?: 'text' | 'email' | 'password';
  autoComplete?: string;
}

const SignupField: React.FC<ISignupField> = ({
  control,
  name,
  label,
  rules,
  type = 'text',
  autoComplete,
}) => (
  <Controller
    name={name}
    control={control}
    rules={rules}
    render={({ field, fieldState }) => (
      <TextField
        {...field}
        label={label}
        type={type}
        autoComplete={autoComplete}
        required={Boolean(rules.required)}
        error={Boolean(fieldState.error)}
        helperText={fieldState.error?.message}
      />
    )}
  />
);

export function SignupPage() {
  const { t } = useTranslation();
  const [register, { isLoading: isRegistering, error: registerError }] =
    useRegisterMutation();
  const [login, { isLoading: isLoggingIn }] = useLoginMutation();

  const { control, handleSubmit } = useForm<SignupFormValues>({
    mode: 'onTouched',
    defaultValues: {
      firstname: '',
      lastname: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const required = t('auth.validation.required');

  const submitForm: SubmitHandler<SignupFormValues> = async values => {
    const email = values.email.trim();
    try {
      await register({
        firstname: values.firstname.trim(),
        lastname: values.lastname.trim(),
        email,
        password: values.password,
      }).unwrap();
      // Connexion automatique : AuthGate redirige vers "/" une fois le token reçu
      await login({ email, password: values.password });
    } catch (e) {
      console.log('[ERROR] signup', e);
    }
  };

  const isLoading = isRegistering || isLoggingIn;

  return (
    <SignupPageContainer>
      <FormCard elevation={2}>
        <FormContainer onSubmit={handleSubmit(submitForm)} noValidate>
          <Typography variant="h2" color="primary">
            {t('auth.signup')}
          </Typography>
          <SignupField
            control={control}
            name="firstname"
            label={t('auth.firstname')}
            autoComplete="given-name"
            rules={{ required }}
          />
          <SignupField
            control={control}
            name="lastname"
            label={t('auth.lastname')}
            autoComplete="family-name"
            rules={{ required }}
          />
          <SignupField
            control={control}
            name="email"
            label={t('auth.email')}
            type="email"
            autoComplete="email"
            rules={{
              required,
              pattern: {
                value: EMAIL_PATTERN,
                message: t('auth.validation.invalidEmail'),
              },
            }}
          />
          <SignupField
            control={control}
            name="password"
            label={t('auth.password')}
            type="password"
            autoComplete="new-password"
            rules={{
              required,
              minLength: {
                value: PASSWORD_MIN_LENGTH,
                message: t('auth.validation.passwordMinLength', {
                  min: PASSWORD_MIN_LENGTH,
                }),
              },
            }}
          />
          <SignupField
            control={control}
            name="confirmPassword"
            label={t('auth.confirmPassword')}
            type="password"
            autoComplete="new-password"
            rules={{
              required,
              validate: (value, formValues) =>
                value === formValues.password ||
                t('auth.validation.passwordsMismatch'),
            }}
          />
          {isLoading ? (
            <CircularProgress />
          ) : (
            <Button variant="contained" type="submit">
              {t('common.confirm')}
            </Button>
          )}
          {Boolean(registerError) && (
            <Typography color="error">{t('auth.signupError')}</Typography>
          )}
          <Link component={RouterLink} to="/login">
            {t('auth.alreadyHaveAccount')}
          </Link>
        </FormContainer>
      </FormCard>
    </SignupPageContainer>
  );
}
