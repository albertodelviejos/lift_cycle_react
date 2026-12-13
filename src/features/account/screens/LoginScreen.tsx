import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { View, type TextInputInstance } from 'react-native';

import { SIGN_IN_ERROR, signIn } from '@/features/account/auth';
import { validateEmail, validatePassword } from '@/features/account/validation';
import { useServices } from '@/lib/services';
import { AppText, Button, Card, Screen, TextField, spacing, useTheme } from '@/ui';
import { InlineError } from '@/ui/InlineError';

import { AuthHeader } from './AuthHeader';
import { PasswordField } from './PasswordField';

export function LoginScreen() {
  const { supabase } = useServices();
  const router = useRouter();
  const { colors } = useTheme();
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
    <Screen
      contentContainerStyle={{
        padding: spacing.lg,
        gap: spacing.lg,
        width: '100%',
        maxWidth: 420,
        alignSelf: 'center',
      }}
    >
      <AuthHeader />
      <Card style={{ padding: spacing.lg, gap: spacing.md }}>
        <AppText variant="titleLarge" style={{ fontWeight: '600' }}>
          Welcome back
        </AppText>
        <TextField
          label="Email"
          icon="mail-outline"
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
          icon="lock-outline"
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
        <Button
          label="Sign in"
          icon={<MaterialIcons name="login" size={18} color={colors.onPrimary} />}
          loading={loading}
          onPress={() => void submit()}
          testID="login-submit"
        />
        <View style={{ alignItems: 'center' }}>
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
    </Screen>
  );
}
