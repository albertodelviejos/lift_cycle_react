import { useState } from 'react';

import { IconButton } from '@/ui/IconButton';
import { TextField, type TextFieldProps } from '@/ui/TextField';

/** A password field with the show/hide toggle of the Flutter auth screens. */
export function PasswordField(props: Omit<TextFieldProps, 'secureTextEntry' | 'accessory'>) {
  const [hidden, setHidden] = useState(true);
  return (
    <TextField
      autoCapitalize="none"
      autoCorrect={false}
      {...props}
      secureTextEntry={hidden}
      accessory={
        <IconButton
          icon={hidden ? 'visibility' : 'visibility-off'}
          label={hidden ? 'Show password' : 'Hide password'}
          onPress={() => {
            setHidden((value) => !value);
          }}
        />
      }
    />
  );
}
