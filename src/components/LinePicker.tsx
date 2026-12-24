import { Picker } from '@react-native-picker/picker';
import { useMemo, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';

import type { LineStatus } from '../lines/lines';

type Props = {
  lines: LineStatus[];
  selected: string | null;
  label: string;
  placeholder: string;
  onSelect: (line: string) => void;
};

export function LinePicker({ lines, selected, label, placeholder, onSelect }: Props) {
  // New data rebuilds the native list, so keep it unchanged while it is open.
  const [frozenLines, setFrozenLines] = useState<LineStatus[] | null>(null);
  const latestLines = useRef(lines);
  latestLines.current = lines;
  const shown = frozenLines ?? lines;

  const items = useMemo(() => {
    const options = shown.map((line) => ({
      value: line.code,
      // The count goes before the name because long names are cut off.
      label: [line.code, line.busCount > 0 ? `(${line.busCount})` : '', line.name]
        .filter(Boolean)
        .join(' '),
    }));
    // A remembered line that no longer exists still has to be shown as selected.
    if (selected && !options.some((option) => option.value === selected)) {
      options.unshift({ value: selected, label: selected });
    }
    if (!selected) options.unshift({ value: '', label: placeholder });
    return options.map((option) => (
      <Picker.Item key={option.value} {...option} style={styles.item} />
    ));
  }, [shown, selected, placeholder]);

  return (
    <Picker
      accessibilityLabel={label}
      prompt={placeholder}
      selectedValue={selected ?? ''}
      onValueChange={(value: string | null) => {
        if (value && value !== selected) onSelect(value);
      }}
      onFocus={() => setFrozenLines(latestLines.current)}
      onBlur={() => setFrozenLines(null)}
      dropdownIconColor="#222"
      style={styles.picker}
    >
      {items}
    </Picker>
  );
}

const styles = StyleSheet.create({
  picker: { flex: 1, color: '#222' },
  // Explicit colours: the system list may be dark while the app is light.
  item: { color: '#222', backgroundColor: '#fff' },
});
