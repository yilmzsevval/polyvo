import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import type { ExpoSpeechRecognitionModule, ExpoSpeechRecognitionNativeEventMap } from 'expo-speech-recognition';

type ExpoSpeechRecognitionModuleType = typeof ExpoSpeechRecognitionModule;

/**
 * Speech-to-text, loaded safely: the native module is missing in Expo Go,
 * so there `speechRecognition` is null and the UI falls back to typing.
 * Use a development build (npx expo run:ios / run:android) for real voice input.
 */
export const speechRecognition: ExpoSpeechRecognitionModuleType | null =
  Platform.OS === 'web'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('expo-speech-recognition').ExpoSpeechRecognitionModule
    : requireOptionalNativeModule<ExpoSpeechRecognitionModuleType>('ExpoSpeechRecognition');

export function useSpeechEvent<K extends keyof ExpoSpeechRecognitionNativeEventMap>(
  event: K,
  listener: (e: ExpoSpeechRecognitionNativeEventMap[K]) => void,
) {
  const ref = useRef(listener);
  ref.current = listener;
  useEffect(() => {
    if (!speechRecognition) return;
    const sub = speechRecognition.addListener(event, ((e: ExpoSpeechRecognitionNativeEventMap[K]) => ref.current(e)) as never);
    return () => sub.remove();
  }, [event]);
}
