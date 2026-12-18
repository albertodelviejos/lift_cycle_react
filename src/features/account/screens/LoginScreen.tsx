import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { View, type TextInputInstance } from 'react-native';

import { SIGN_IN_ERROR, signIn } from '@/features/account/auth';
import { validateEmail, validatePassword } from '@/features/account/validation';
import { useServices } from '@/lib/services';
import { AppText, Button, Card, Screen, TextField, spacing } from '@/ui';
import { InlineError } from '@/ui/InlineError';

import { AuthHeader } from './AuthHeader';
import { PasswordField } from './PasswordField';

export function LoginScreen() {
  const { supabase } = useServices();
  const router = useRouter();
  const passwordRef = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailError = submitted ? validateEmail(email) : null;
  const passwordError = submitted ? validatePassword(password, 'Enter your password') : null;

  async function submit() {
    setSubmitted(true);
    if (validateEmail(email) || validatePassword(password, 'Enter your password')) return;
    setLoading(true);
    setError(null);
    try {
      // On success the session guard replaces this screen with the app.
      await signIn(supabase, email, password);
    } catch {
      setError(SIGN_IN_ERROR);
      setLoading(false);
    }
  }

  return (
    <Screen centered>
      <View style={{ width: '100%', maxWidth: 420, alignSelf: 'center', gap: spacing.lg }}>
        <AuthHeader />
        <Card style={{ padding: spacing.lg }}>
          <AppText variant="titleLarge" style={{ fontWeight: '600' }}>
            Welcome back
          </AppText>
          <View style={{ gap: spacing.md, marginTop: spacing.md }}>
            <TextField
              label="Email"
              icon="email_outlined"
              value={email}
              onChangeText={setEmail}
              error={emailError}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="username"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              testID="login-email"
            />
            <PasswordField
              ref={passwordRef}
              label="Password"
              icon="lock_outline"
              value={password}
              onChangeText={setPassword}
              error={passwordError}
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={() => void submit()}
              testID="login-password"
            />
            {error ? <InlineError text={error} /> : null}
          </View>
          <View style={{ marginTop: spacing.lg, gap: spacing.md }}>
            <Button
              label="Sign in"
              icon="login"
              height={50}
              loading={loading}
              onPress={() => void submit()}
              testID="login-submit"
            />
            <Button
              label="Create account"
              variant="text"
              disabled={loading}
              onPress={() => {
                router.push('/register');
              }}
            />
          </View>
        </Card>
      </View>
    </Screen>
  );
}
