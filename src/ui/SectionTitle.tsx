import { AppText } from './AppText';

/**
 * Settings section titles: titleLarge, semi-bold. The Flutter screen puts 16 pt (`md`) or 32 pt
 * (`xl`) above each one; inside a 16 pt gap, `xl` adds the other 16.
 */
export function SectionTitle({
  children,
  space = 'md',
}: {
  children: string;
  space?: 'md' | 'xl';
}) {
  return (
    <AppText
      variant="titleLarge"
      accessibilityRole="header"
      style={{ fontWeight: '600', marginTop: space === 'xl' ? 16 : 0 }}
    >
      {children}
    </AppText>
  );
}
