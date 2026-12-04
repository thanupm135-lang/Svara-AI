import { useCallback, useEffect, useRef, useState } from 'react';

const SPEECH_ERROR_MESSAGES = {
  'not-allowed':
    'Microphone permission was denied. Click the lock/site-settings icon in your browser address bar, allow Microphone access, and try again — or type your complaint manually below.',
  'service-not-allowed':
    'Speech recognition service is blocked by browser settings. You can still type your complaint manually below.',
  'no-speech':
    'No speech was detected. Please speak clearly closer to your microphone and retry, or enter text manually.',
  'audio-capture':
    'No working microphone was found on this device. Connect a microphone or enter your complaint manually below.',
  network:
    'Browser speech recognition could not connect to its speech service. Check your internet connection or enter your complaint manually below.',
  aborted: 'Speech recording stopped.',
};

export function useSpeechRecognition({ language, onTranscriptChange }) {
  const SpeechRecognitionClass =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const isSupported = Boolean(SpeechRecognitionClass);
  const recognitionRef = useRef(null);
  const manualStopRef = useRef(false);

  const [isRecording, setIsRecording] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [speechError, setSpeechError] = useState('');

  const stopRecording = useCallback(() => {
    manualStopRef.current = true;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already stopped
      }
    }
    setIsRecording(false);
    setInterimTranscript('');
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Cleanup on unmount
        }
      }
    };
  }, []);

  // Stop active recording if user switches language
  useEffect(() => {
    if (isRecording) {
      stopRecording();
    }
  }, [language]); // eslint-disable-line react-hooks/exhaustive-deps

  const startRecording = useCallback(() => {
    if (!SpeechRecognitionClass) {
      setSpeechError(
        'Browser Web Speech API is not supported in this browser. Please use Google Chrome or Microsoft Edge for voice input, or type your complaint manually below.'
      );
      return;
    }

    setSpeechError('');
    setInterimTranscript('');
    manualStopRef.current = false;

    try {
      const recognition = new SpeechRecognitionClass();
      recognition.lang = language; // Strict: 'kn-IN' or 'hi-IN'
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsRecording(true);
      };

      recognition.onresult = (event) => {
        let finalChunk = '';
        let interimChunk = '';

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result[0]?.transcript || '';
          if (result.isFinal) {
            finalChunk += `${text} `;
          } else {
            interimChunk += text;
          }
        }

        setInterimTranscript(interimChunk.trim());

        if (finalChunk.trim()) {
          onTranscriptChange((prev) => {
            const base = (prev || '').trim();
            const addition = finalChunk.trim();
            return base ? `${base} ${addition}` : addition;
          });
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'aborted' && manualStopRef.current) {
          return;
        }
        const message =
          SPEECH_ERROR_MESSAGES[event.error] ||
          `Speech recognition error (${event.error}). You can type your complaint manually below.`;
        setSpeechError(message);
        setIsRecording(false);
        setInterimTranscript('');
      };

      recognition.onend = () => {
        setIsRecording(false);
        setInterimTranscript('');
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      setSpeechError(
        err?.message ||
          'Could not start speech recognition. Please check microphone permissions or type manually.'
      );
      setIsRecording(false);
    }
  }, [SpeechRecognitionClass, language, onTranscriptChange]);

  const retryRecording = useCallback(() => {
    stopRecording();
    setTimeout(() => {
      startRecording();
    }, 150);
  }, [startRecording, stopRecording]);

  const clearSpeechError = useCallback(() => {
    setSpeechError('');
  }, []);

  return {
    isSupported,
    isRecording,
    interimTranscript,
    speechError,
    startRecording,
    stopRecording,
    retryRecording,
    clearSpeechError,
  };
}
