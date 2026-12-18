import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { usePrograms } from '@/features/account/queries';
import { activeProgram } from '@/features/training/api/catalog';
import { AppText, Button, Card, Screen, spacing, useTheme } from '@/ui';
import { IconButton } from '@/ui/IconButton';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Flutter's `DateFormat('EEEE, d MMM')`, upper-cased: "SUNDAY, 13 DEC". */
export function todayLabel(date: Date): string {
  const weekday = WEEKDAYS[date.getDay()] ?? '';
  const month = MONTHS[date.getMonth()] ?? '';
  return `${weekday}, ${date.getDate()} ${month}`.toUpperCase();
}

/** The Today tab. Phase 2 shows the header and the active program; phase 3 brings the rest. */
export function TodayScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const programs = usePrograms();
  const program = programs.data ? activeProgram(programs.data) : null;

  return (
    <Screen contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, gap: 24 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1, gap: spacing.sm }}>
          <AppText variant="labelSmall" color="onSurfaceVariant" style={{ letterSpacing: 1.8 }}>
            {todayLabel(new Date())}
          </AppText>
          <AppText variant="headlineLarge" accessibilityRole="header">
            Your next rep.
          </AppText>
        </View>
        <IconButton
          icon="tune_rounded"
          label="Profile and settings"
          variant="tonal"
          onPress={() => {
            router.push('/settings');
          }}
          testID="open-settings"
        />
      </View>
      {/* With no program Flutter's card is as wide as its text: its column aligns to the start. */}
      <Card
        style={{
          padding: spacing.lg,
          gap: spacing.sm,
          alignSelf: program ? 'stretch' : 'flex-start',
        }}
      >
        {program ? (
          <>
            <AppText variant="labelSmall" style={{ letterSpacing: 2, color: colors.primary }}>
              ACTIVE PROGRAM
            </AppText>
            <AppText variant="headlineSmall" testID="active-program">
              {program.name}
            </AppText>
          </>
        ) : programs.isPending ? null : (
          <>
            <AppText variant="headlineSmall">Build your routine</AppText>
            <AppText variant="bodyMedium">Choose a program to start your next session.</AppText>
            <View style={{ alignItems: 'flex-start', marginTop: spacing.sm }}>
              <Button
                label="View program"
                onPress={() => {
                  router.navigate('/programs');
                }}
              />
            </View>
          </>
        )}
      </Card>
    </Screen>
  );
}
