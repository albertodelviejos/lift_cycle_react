import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { View, type TextInputInstance } from 'react-native';

import { CONFIRM_EMAIL_MESSAGE, SIGN_UP_ERROR, signUp } from '@/features/account/auth';
import {
  validateConfirmation,
  validateEmail,
  validatePassword,
} from '@/features/account/validation';
import { useServices } from '@/lib/services';
import { AppText, Button, Card, Screen, TextField, spacing } from '@/ui';
import { AppBar } from '@/ui/AppBar';
import { InlineError } from '@/ui/InlineError';
import { useSnackbar } from '@/ui/Snackbar';

export function RegisterScreen() {
  const { supabase } = useServices();
  const router = useRouter();
  const snackbar = useSnackbar();
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hidden, setHidden] = useState(true);

  const errors = {
    email: validateEmail(email),
    password: validatePassword(password, 'Enter a password'),
    confirmation: validateConfirmation(password, confirmation),
  };

  async function submit() {
    setSubmitted(true);
    if (errors.email || errors.password || errors.confirmation) return;
    setLoading(true);
    setError(null);
    try {
      const { signedIn } = await signUp(supabase, email, password);
      // With a session the guard opens the app. Without one, the address must be confirmed first.
      if (!signedIn) {
        setLoading(false);
        router.dismissTo('/login');
        snackbar.show(CONFIRM_EMAIL_MESSAGE);
      }
    } catch {
      setError(SIGN_UP_ERROR);
      setLoading(false);
    }
  }

  return (
    <Screen header={<AppBar title="Create account" />} centered>
      <Card style={{ padding: spacing.lg, width: '100%', maxWidth: 420, alignSelf: 'center' }}>
        <AppText variant="headlineSmall" style={{ fontWeight: '600' }}>
          Start your cycle
        </AppText>
        <AppText variant="bodyMedium" color="onSurfaceVariant" style={{ marginTop: spacing.xs }}>
          Create an account and save your workouts to the cloud.
        </AppText>
        <View style={{ gap: spacing.md, marginTop: spacing.lg }}>
          <TextField
            label="Email"
            icon="email_outlined"
            value={email}
            onChangeText={setEmail}
            error={submitted ? errors.email : null}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="username"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            testID="register-email"
          />
          {/* As in Flutter, one eye on Password shows or hides both passwords. */}
          <TextField
            ref={passwordRef}
            label="Password"
            icon="lock_outline"
            value={password}
            onChangeText={setPassword}
            error={submitted ? errors.password : null}
            secureTextEntry={hidden}
            suffix={{
              icon: hidden ? 'visibility_outlined' : 'visibility_off_outlined',
              label: hidden ? 'Show password' : 'Hide password',
              onPress: () => {
                setHidden((value) => !value);
              },
            }}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="next"
            onSubmitEditing={() => confirmRef.current?.focus()}
            testID="register-password"
          />
          <TextField
            ref={confirmRef}
            label="Confirm password"
            icon="lock_reset_outlined"
            value={confirmation}
            onChangeText={setConfirmation}
            error={submitted ? errors.confirmation : null}
            secureTextEntry={hidden}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={() => void submit()}
            testID="register-confirm"
          />
          {error ? <InlineError text={error} /> : null}
        </View>
        <View style={{ marginTop: spacing.lg, gap: spacing.md }}>
          <Button
            label="Create account"
            icon="person_add_alt_1"
            height={50}
            loading={loading}
            onPress={() => void submit()}
            testID="register-submit"
          />
          <Button
            label="I already have an account"
            variant="text"
            disabled={loading}
            onPress={() => {
              router.dismissTo('/login');
            }}
          />
        </View>
      </Card>
    </Screen>
  );
}
