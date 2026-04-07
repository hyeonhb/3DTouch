import React from 'react';
import {
  Platform,
  requireNativeComponent,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type {NativeSyntheticEvent, ViewStyle} from 'react-native';
import type {NativeForceSample} from '../types/force';

type NativeForceTouchViewProps = {
  sessionId: string;
  onSample?: (event: NativeSyntheticEvent<NativeForceSample>) => void;
  style?: ViewStyle;
};

const NativeForceTouchView =
  requireNativeComponent<NativeForceTouchViewProps>('ForceTouchView');

type Props = {
  sessionId: string;
  onSample: (sample: NativeForceSample) => void;
  disabled?: boolean;
};

export default function ForceTouchButton({
  sessionId,
  onSample,
  disabled = false,
}: Props): JSX.Element {
  if (Platform.OS !== 'ios') {
    return (
      <View style={[styles.buttonBase, styles.disabled]}>
        <Text style={styles.text}>iOS 전용 컴포넌트</Text>
      </View>
    );
  }

  if (disabled) {
    return (
      <View style={[styles.buttonBase, styles.disabled]}>
        <Text style={styles.text}>세션 시작 후 터치 측정</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <NativeForceTouchView
        sessionId={sessionId}
        onSample={event => onSample(event.nativeEvent)}
        style={styles.buttonBase}
      />
      <View style={styles.overlay} pointerEvents="none">
        <Text style={styles.text}>이 영역을 눌러주세요.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    height: 200,
  },
  buttonBase: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
  },
  disabled: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    color: '#e5e7eb',
    fontSize: 15,
    fontWeight: '600',
  },
});
