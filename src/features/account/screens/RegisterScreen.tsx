import MaterialIcons from '@expo/vector-icons/MaterialIcons';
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
import { AppText, Button, Card, Screen, TextField, spacing, useTheme } from '@/ui';
import { AppBar } from '@/ui/AppBar';
import { InlineError } from '@/ui/InlineError';
import { useSnackbar } from '@/ui/Snackbar';

import { PasswordField } from './PasswordField';

export function RegisterScreen() {
  const { supabase } = useServices();
  const router = useRouter();
  const snackbar = useSnackbar();
  const { colors } = useTheme();
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    <Screen
      header={<AppBar title="Create account" />}
      contentContainerStyle={{
        padding: spacing.lg,
        width: '100%',
        maxWidth: 420,
        alignSelf: 'center',
      }}
    >
      <Card style={{ padding: spacing.lg, gap: spacing.md }}>
        <AppText variant="headlineSmall" style={{ fontWeight: '600' }}>
          Start your cycle
        </AppText>
        <AppText variant="bodyMedium" color="onSurfaceVariant">
          Create an account and save your workouts to the cloud.
        </AppText>
        <TextField
          label="Email"
          icon="mail-outline"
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
        <PasswordField
          ref={passwordRef}
          label="Password"
          icon="lock-outline"
          value={password}
          onChangeText={setPassword}
          error={submitted ? errors.password : null}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="next"
          onSubmitEditing={() => confirmRef.current?.focus()}
          testID="register-password"
        />
        <PasswordField
          ref={confirmRef}
          label="Confirm password"
          icon="lock-reset"
          value={confirmation}
          onChangeText={setConfirmation}
          error={submitted ? errors.confirmation : null}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={() => void submit()}
          testID="register-confirm"
        />
        {error ? <InlineError text={error} /> : null}
        <Button
          label="Create account"
          icon={<MaterialIcons name="person-add-alt-1" size={18} color={colors.onPrimary} />}
          loading={loading}
          onPress={() => void submit()}
          testID="register-submit"
        />
        <View style={{ alignItems: 'center' }}>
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
