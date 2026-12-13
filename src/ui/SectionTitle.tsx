import { AppText } from './AppText';

/** Settings section titles: titleLarge, semi-bold. */
export function SectionTitle({ children }: { children: string }) {
  return (
    <AppText variant="titleLarge" accessibilityRole="header" style={{ marginTop: 8 }}>
      {children}
    </AppText>
  );
}
