import { useState } from 'react';

import { TextField, type TextFieldProps } from '@/ui/TextField';

/** A password field with the show/hide toggle of the Flutter auth screens. */
export function PasswordField(props: Omit<TextFieldProps, 'secureTextEntry' | 'suffix'>) {
  const [hidden, setHidden] = useState(true);
  return (
    <TextField
      autoCapitalize="none"
      autoCorrect={false}
      {...props}
      secureTextEntry={hidden}
      suffix={{
        icon: hidden ? 'visibility_outlined' : 'visibility_off_outlined',
        label: hidden ? 'Show password' : 'Hide password',
        onPress: () => {
          setHidden((value) => !value);
        },
      }}
    />
  );
}
