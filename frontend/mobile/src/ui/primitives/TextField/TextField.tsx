import { Text, TextInput, View, type TextInputProps } from "react-native";
import { cn } from "@core/styles/cn";
import { useThemeRoles } from "@core/theme/use-theme-roles";

type TextFieldProps = TextInputProps & {
  label?: string;
  error?: string;
};

/**
 * Bazowe pole tekstowe formularzy.
 *
 * Dlaczego istnieje:
 * formularze auth, profilu i adresów mają wspólny sposób renderowania
 * etykiety, inputa i błędu walidacji.
 */
export function TextField({
  label,
  error,
  className,
  ...props
}: TextFieldProps) {
  const roles = useThemeRoles();
  return (
    <View className="gap-1">
      {label ? <Text className="text-sm font-medium">{label}</Text> : null}
      <TextInput
        className={cn(
          "h-12 rounded-md border border-input bg-card px-3 py-0 text-base text-foreground",
          error && "border-destructive",
          className,
        )}
        placeholderTextColor={roles["muted-foreground"]}
        {...props}
        showSoftInputOnFocus
      />
      {error ? <Text className="text-sm text-destructive">{error}</Text> : null}
    </View>
  );
}
