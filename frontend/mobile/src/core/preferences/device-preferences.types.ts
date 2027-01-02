/** Nazwa ustawienia zapamiętywanego na urządzeniu. */
export type DevicePreferenceKey = "theme" | "locale";

/** Trwały zapis ustawień; `null` w `write` usuwa wybór. */
export interface DevicePreferencesStorage {
  read: (key: DevicePreferenceKey) => Promise<string | null>;
  write: (key: DevicePreferenceKey, value: string | null) => Promise<void>;
}
