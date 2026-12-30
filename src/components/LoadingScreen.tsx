import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { colors, gradients } from './theme';
import { useReducedMotion } from './useReducedMotion';

/** Long enough to see the bus arrive, even when the data is quick. */
export const MIN_MS = 1800;
/** After this the app opens anyway and the panel shows that it is loading. */
export const MAX_MS = 6000;

const LEAVE_MS = 550;
const RINGS = [0, 1, 2];
const DASH = 44;

type Props = {
  message: string;
  /** True once the app has something to show. */
  done: boolean;
  onFinished: () => void;
};

/** The bus drives in over a radar, waits for the data and drives off. */
export function LoadingScreen({ message, done, onFinished }: Props) {
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const [minPassed, setMinPassed] = useState(false);
  const [maxPassed, setMaxPassed] = useState(false);
  const arrive = useRef(new Animated.Value(0)).current;
  const leave = useRef(new Animated.Value(0)).current;
  const cycle = useRef(new Animated.Value(0)).current;
  const radar = useRef(new Animated.Value(0)).current;
  const finished = useRef(onFinished);
  finished.current = onFinished;

  useEffect(() => {
    const min = setTimeout(() => setMinPassed(true), MIN_MS);
    const max = setTimeout(() => setMaxPassed(true), MAX_MS);
    return () => {
      clearTimeout(min);
      clearTimeout(max);
    };
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      arrive.setValue(1);
      return;
    }
    const linear = { easing: Easing.linear, useNativeDriver: true };
    const animations = [
      Animated.timing(arrive, {
        toValue: 1,
        duration: 1100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.loop(Animated.timing(cycle, { toValue: 1, duration: 320, ...linear })),
      Animated.loop(Animated.timing(radar, { toValue: 1, duration: 3000, ...linear })),
    ];
    animations.forEach((animation) => animation.start());
    return () => animations.forEach((animation) => animation.stop());
  }, [reducedMotion, arrive, cycle, radar]);

  const leaving = (done && minPassed) || maxPassed;
  useEffect(() => {
    if (!leaving) return;
    const animation = Animated.timing(leave, {
      toValue: 1,
      duration: LEAVE_MS,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    });
    animation.start();
    // A timer, so that an interrupted animation can't leave the app covered.
    const timer = setTimeout(() => finished.current(), LEAVE_MS);
    return () => {
      clearTimeout(timer);
      animation.stop();
    };
  }, [leaving, leave]);

  const busX = Animated.add(
    arrive.interpolate({ inputRange: [0, 1], outputRange: [width, 0] }),
    leave.interpolate({ inputRange: [0, 1], outputRange: [0, reducedMotion ? 0 : -width] }),
  );

  return (
    <Animated.View
      accessibilityRole="progressbar"
      accessibilityLabel={message}
      style={[
        styles.overlay,
        { opacity: leave.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1, 0] }) },
      ]}
    >
      <LinearGradient colors={gradients.screen} style={styles.screen}>
        <View style={styles.scene}>
          {RINGS.map((ring) => {
            // Each ring runs a third of a turn behind the previous one.
            const progress = Animated.modulo(Animated.add(radar, ring / RINGS.length), 1);
            return (
              <Animated.View
                key={ring}
                style={[
                  styles.ring,
                  {
                    opacity: progress.interpolate({
                      inputRange: [0, 0.15, 1],
                      outputRange: [0, 0.7, 0],
                    }),
                    transform: [
                      { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) },
                    ],
                  },
                ]}
              />
            );
          })}
          <Animated.Image
            source={require('../../assets/bus/side.png')}
            resizeMode="contain"
            style={[
              styles.bus,
              {
                transform: [
                  { translateX: busX },
                  {
                    translateY: cycle.interpolate({
                      inputRange: [0, 0.5, 1],
                      outputRange: [0, -2, 0],
                    }),
                  },
                ],
              },
            ]}
          />
          <View style={styles.road}>
            <Animated.View
              style={[
                styles.dashes,
                {
                  transform: [
                    {
                      translateX: cycle.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-DASH, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              {Array.from({ length: Math.ceil(width / DASH) + 2 }, (_, index) => (
                <View key={index} style={styles.dash} />
              ))}
            </Animated.View>
          </View>
        </View>
        <Text style={styles.title}>
          Buses Bizkaia <Text style={styles.titleAccent}>en vivo</Text>
        </Text>
        <Text style={styles.message}>{message}</Text>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, zIndex: 10, elevation: 20 },
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scene: { width: '100%', height: 340, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: 420,
    height: 420,
    borderRadius: 210,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  bus: { width: 280, height: 128 },
  road: { width: '100%', height: 4, marginTop: 6, overflow: 'hidden' },
  dashes: { flexDirection: 'row' },
  dash: {
    width: DASH - 18,
    height: 4,
    marginRight: 18,
    borderRadius: 2,
    backgroundColor: colors.accent,
  },
  title: { fontSize: 34, fontWeight: '800', color: colors.text },
  titleAccent: { color: colors.accent },
  message: { marginTop: 8, fontSize: 15, color: colors.textMuted },
});
