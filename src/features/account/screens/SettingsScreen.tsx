import Constants from 'expo-constants';
import { useState } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';

import { latestMetric } from '@/domain/body/metrics';
import { deleteAccount, signOut } from '@/features/account/auth';
import { SEX_OPTIONS, type Profile } from '@/features/account/profile';
import {
  useBodyMetrics,
  useChangeWeightUnits,
  useProfile,
  useSaveTodayMetric,
  useUpdateProfile,
  useUserId,
} from '@/features/account/queries';
import { validateDetails, validateName } from '@/features/account/validation';
import type { BodyMetric } from '@/features/body/metrics';
import { ageInYears, localDateKey, parseDateKey } from '@/lib/dates';
import { formatOneDecimal, parseDecimal, parseInteger } from '@/lib/numbers';
import { useServices } from '@/lib/services';
import { AppText, Button, Card, Screen, TextField, radius, spacing, useTheme } from '@/ui';
import { AppBar } from '@/ui/AppBar';
import { BottomSheet } from '@/ui/BottomSheet';
import { DateField } from '@/ui/DateField';
import { Icon, type IconName } from '@/ui/Icon';
import { ListRow, SwitchRow } from '@/ui/ListRow';
import { SectionTitle } from '@/ui/SectionTitle';
import { SelectField } from '@/ui/SelectField';
import { useSnackbar } from '@/ui/Snackbar';

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

export function SettingsScreen() {
  const profile = useProfile();
  const metrics = useBodyMetrics();
  const [deleting, setDeleting] = useState(false);
  const user = profile.data ?? null;

  return (
    // Flutter's ListView: 16 pt padding, then 16 pt more above the first title.
    <Screen header={<AppBar title="Settings" />} contentContainerStyle={{ gap: spacing.md }}>
      <SectionTitle space="xl">Account</SectionTitle>
      <AccountCard profile={user} />
      <SectionTitle space="xl">Personal details</SectionTitle>
      <DetailsAndUnits profile={user} metrics={metrics.data ?? null} />
      <SectionTitle space="xl">About</SectionTitle>
      <Card>
        <ListRow icon="fitness_center" title="Lift Cycle" subtitle={`Version ${APP_VERSION}`} />
        <ListRow
          icon="info_outline"
          title="About"
          subtitle="Smart workout tracker for cyclical strength programs"
          onPress={() => {
            Alert.alert(
              'Lift Cycle',
              `Version ${APP_VERSION}\n\nTrack your strength training progress with cyclical programs, smart suggestions, and comprehensive analytics.`,
              [{ text: 'Close' }],
            );
          }}
        />
      </Card>
      <View style={{ marginTop: spacing.md }}>
        <DeleteAccountCard
          disabled={user === null}
          deleting={deleting}
          onDeletingChange={setDeleting}
        />
      </View>
    </Screen>
  );
}

function AccountCard({ profile }: { profile: Profile | null }) {
  const { supabase } = useServices();
  const snackbar = useSnackbar();
  const update = useUpdateProfile();
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [seen, setSeen] = useState<Profile | null>(null);

  // Like the Flutter screen: a profile that arrives fills the name if the field is empty.
  if (profile !== seen) {
    setSeen(profile);
    if (profile && name === '') setName(profile.name);
  }

  async function saveName() {
    if (!profile) return;
    const error = validateName(name);
    setNameError(error);
    if (error) return;
    try {
      await update.mutateAsync({
        profile,
        changes: {
          name: name.trim(),
          sex: profile.sex,
          birth_date: profile.birth_date,
          height_cm: profile.height_cm,
        },
      });
      snackbar.show('Profile updated');
    } catch {
      snackbar.show("Couldn't save profile");
    }
  }

  return (
    <Card style={{ padding: spacing.md, gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <IconTile icon="person_outline" background="primaryContainer" />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <AppText variant="titleMedium" style={{ fontWeight: '600' }} testID="account-name">
            {profile?.name ?? 'User'}
          </AppText>
          <AppText variant="bodySmall" color="onSurfaceVariant">
            {profile?.email ?? ''}
          </AppText>
        </View>
        <Button
          label="Sign out"
          variant="text"
          disabled={update.isPending}
          icon="logout"
          onPress={() => {
            signOut(supabase).catch(() => {
              snackbar.show("Couldn't sign out");
            });
          }}
        />
      </View>
      <TextField
        label="Name"
        icon="badge_outlined"
        value={name}
        onChangeText={setName}
        error={nameError}
        autoComplete="name"
        textContentType="name"
        returnKeyType="done"
        testID="settings-name"
      />
      <Button
        label="Save changes"
        height={48}
        loading={update.isPending}
        loadingLabel="Saving..."
        disabled={profile === null}
        icon="save_outlined"
        onPress={() => void saveName()}
        testID="settings-save-name"
      />
    </Card>
  );
}

function DetailsAndUnits({
  profile,
  metrics,
}: {
  profile: Profile | null;
  metrics: BodyMetric[] | null;
}) {
  const snackbar = useSnackbar();
  const updateProfile = useUpdateProfile();
  const saveMetric = useSaveTodayMetric();
  const changeUnits = useChangeWeightUnits();
  const [sex, setSex] = useState<string | null>(null);
  const [birthDate, setBirthDate] = useState<string | null>(null);
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [bodyFat, setBodyFat] = useState('');
  const [steps, setSteps] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const useKg = profile?.use_kg ?? true;

  const [seenProfile, setSeenProfile] = useState<Profile | null>(null);
  const [seenMetrics, setSeenMetrics] = useState<BodyMetric[] | null>(null);

  // Like the Flutter screen: data that arrives fills the fields the user left empty.
  if (profile !== seenProfile) {
    setSeenProfile(profile);
    if (profile) {
      if (sex === null) setSex(profile.sex);
      if (birthDate === null) setBirthDate(profile.birth_date);
      if (height === '' && profile.height_cm !== null)
        setHeight(formatOneDecimal(profile.height_cm));
    }
  }
  if (metrics !== seenMetrics) {
    setSeenMetrics(metrics);
    const latest = metrics ? latestMetric(metrics) : null;
    if (latest) {
      if (weight === '' && latest.weight !== null) setWeight(formatOneDecimal(latest.weight));
      if (bodyFat === '' && latest.body_fat !== null) setBodyFat(formatOneDecimal(latest.body_fat));
      if (steps === '' && latest.steps !== null) setSteps(String(latest.steps));
    }
  }

  async function save() {
    if (!profile) return;
    const values = {
      height: parseDecimal(height),
      weight: parseDecimal(weight),
      bodyFat: parseDecimal(bodyFat),
      steps: parseInteger(steps),
    };
    const problem = validateDetails(values);
    setError(problem);
    if (problem || values.steps === undefined) return;
    const stepsValue = values.steps;
    setSaving(true);
    try {
      // Empty fields keep what is stored, as in the Flutter app.
      await updateProfile.mutateAsync({
        profile,
        changes: {
          name: profile.name,
          sex: sex !== null && sex.trim() !== '' ? sex : profile.sex,
          birth_date: birthDate ?? profile.birth_date,
          height_cm: values.height ?? profile.height_cm,
        },
      });
      if (values.weight !== null || values.bodyFat !== null || stepsValue !== null) {
        await saveMetric.mutateAsync({
          metrics: metrics ?? [],
          values: { weight: values.weight, bodyFat: values.bodyFat, steps: stepsValue },
        });
      }
      snackbar.show('Details saved');
    } catch {
      snackbar.show("Couldn't save details");
    } finally {
      setSaving(false);
    }
  }

  async function toggleUnits(next: boolean) {
    try {
      await changeUnits.mutateAsync(next);
      // The latest weight is filled again in the new unit once the metrics reload.
      setWeight('');
    } catch {
      snackbar.show('Could not change weight units. Please retry.');
    }
  }

  const now = new Date();
  const birth = birthDate ? parseDateKey(birthDate) : null;
  const age = birth ? ageInYears(birth, now) : null;
  const yearsAgo = (years: number) =>
    new Date(now.getFullYear() - years, now.getMonth(), now.getDate());

  return (
    <>
      <Card style={{ padding: spacing.md, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <IconTile icon="manage_accounts_outlined" background="secondaryContainer" />
          <View style={{ flex: 1, gap: spacing.xs }}>
            <AppText variant="titleMedium" style={{ fontWeight: '600' }}>
              Profile
            </AppText>
            <AppText variant="bodySmall" color="onSurfaceVariant">
              Used for calculations like calories and progress.
            </AppText>
          </View>
        </View>
        <SelectField
          label="Sex"
          icon="wc_outlined"
          value={SEX_OPTIONS.find((option) => option.value === sex)?.value ?? null}
          options={SEX_OPTIONS}
          onChange={setSex}
          disabled={saving}
        />
        <DateField
          label="Date of birth"
          icon="cake_outlined"
          value={birth}
          display={birthDate ?? 'Select'}
          hint={age !== null ? `${age} yrs` : null}
          initial={yearsAgo(25)}
          minimum={yearsAgo(120)}
          maximum={now}
          onChange={(date) => {
            setBirthDate(localDateKey(date));
          }}
          disabled={saving}
        />
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <TextField
              label="Height (cm)"
              icon="height_outlined"
              value={height}
              onChangeText={setHeight}
              keyboardType="decimal-pad"
              testID="settings-height"
            />
          </View>
          <View style={{ flex: 1 }}>
            <TextField
              label={useKg ? 'Weight (kg)' : 'Weight (lb)'}
              icon="monitor_weight_outlined"
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
              testID="settings-weight"
            />
          </View>
        </View>
        <TextField
          label="Body fat (%)"
          icon="percent_outlined"
          value={bodyFat}
          onChangeText={setBodyFat}
          keyboardType="decimal-pad"
          testID="settings-body-fat"
        />
        <TextField
          label="Steps (today)"
          icon="directions_walk_outlined"
          value={steps}
          onChangeText={setSteps}
          keyboardType="number-pad"
          testID="settings-steps"
        />
        {error ? (
          <AppText
            variant="bodySmall"
            color="error"
            accessibilityRole="alert"
            style={{ marginTop: -spacing.sm }}
          >
            {error}
          </AppText>
        ) : null}
        <Button
          label="Save details"
          height={48}
          loading={saving}
          loadingLabel="Saving..."
          disabled={profile === null || changeUnits.isPending}
          icon="save_outlined"
          onPress={() => void save()}
          testID="settings-save-details"
        />
        <AppText variant="bodySmall" color="onSurfaceVariant" style={{ marginTop: -spacing.sm }}>
          Tip: weight, body fat and steps are saved as today&apos;s body metrics.
        </AppText>
      </Card>
      <SectionTitle>Preferences</SectionTitle>
      <Card>
        <SwitchRow
          title="Use Kilograms"
          subtitle={useKg ? 'Currently using kg' : 'Currently using lb'}
          value={useKg}
          disabled={profile === null || changeUnits.isPending || saving}
          onValueChange={(next) => void toggleUnits(next)}
        />
      </Card>
    </>
  );
}

function DeleteAccountCard({
  disabled,
  deleting,
  onDeletingChange,
}: {
  disabled: boolean;
  deleting: boolean;
  onDeletingChange: (deleting: boolean) => void;
}) {
  const { supabase, store } = useServices();
  const userId = useUserId();
  const { colors } = useTheme();
  const snackbar = useSnackbar();
  const [confirming, setConfirming] = useState(false);

  async function confirm() {
    setConfirming(false);
    onDeletingChange(true);
    try {
      // On success the session ends and the guard shows the login screen.
      await deleteAccount(supabase, store, userId);
    } catch {
      onDeletingChange(false);
      snackbar.show("Couldn't delete your account. Check your connection and try again.");
    }
  }

  return (
    <Card>
      <ListRow
        icon="delete_forever_outlined"
        iconColor="error"
        title="Delete account"
        titleColor="error"
        subtitle="Permanently delete your account and all its data"
        disabled={disabled || deleting}
        trailing={deleting ? <ActivityIndicator size="small" color={colors.error} /> : null}
        onPress={() => {
          setConfirming(true);
        }}
        testID="settings-delete-account"
      />
      <BottomSheet
        visible={confirming}
        onClose={() => {
          setConfirming(false);
        }}
      >
        <View style={{ gap: spacing.sm }}>
          <AppText variant="titleLarge" style={{ fontWeight: '600' }}>
            Delete account?
          </AppText>
          <AppText variant="bodyMedium" color="onSurfaceVariant">
            {
              "This permanently deletes your account and everything in it: programs, exercises, workout history, body metrics and food log. Workouts on this phone that haven't been uploaded yet are deleted too.\n\nThis can't be undone."
            }
          </AppText>
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg }}>
          <View style={{ flex: 1 }}>
            <Button
              label="Cancel"
              variant="outlined"
              onPress={() => {
                setConfirming(false);
              }}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              label="Delete"
              tone="error"
              onPress={() => void confirm()}
              testID="confirm-delete-account"
            />
          </View>
        </View>
      </BottomSheet>
    </Card>
  );
}

function IconTile({
  icon,
  background,
}: {
  icon: IconName;
  background: 'primaryContainer' | 'secondaryContainer';
}) {
  const { colors } = useTheme();
  const foreground =
    background === 'primaryContainer' ? 'onPrimaryContainer' : 'onSecondaryContainer';
  return (
    <View
      style={{
        width: 42,
        height: 42,
        borderRadius: radius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors[background],
      }}
    >
      <Icon name={icon} color={colors[foreground]} />
    </View>
  );
}
