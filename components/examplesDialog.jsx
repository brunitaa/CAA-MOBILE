import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import content from "../constants/board-content.json";
import { palette } from "../constants/theme";
import { PictogramImage } from "./pictogram";
import Icon from "./ui/icon";
import { Dialog, text } from "./ui/kit";

/** Oraciones de ejemplo por tema. `byName` relaciona cada palabra con su pictograma. */
export default function ExamplesDialog({ visible, byName, onClose, onSelect }) {
  const [open, setOpen] = useState(() => new Set([content.examples[0].name]));

  const toggle = (name) => {
    const next = new Set(open);
    if (!next.delete(name)) next.add(name);
    setOpen(next);
  };

  return (
    <Dialog title="Oraciones de ejemplo" visible={visible} onClose={onClose}>
      <Text style={text.muted}>
        Elige una oración para cargarla en «Mi frase». Podrás modificarla,
        escucharla o limpiarla para crear tu propio mensaje.
      </Text>
      {content.examples.map(({ name, sentences }) => {
        const expanded = open.has(name);
        return (
          <View key={name} style={styles.group}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${name}, ${sentences.length} oraciones`}
              accessibilityState={{ expanded }}
              onPress={() => toggle(name)}
              style={styles.summary}
            >
              <Text style={styles.arrow}>{expanded ? "▾" : "▸"}</Text>
              <Text style={styles.name}>{name}</Text>
              <Text style={styles.count}>{sentences.length}</Text>
            </Pressable>
            {expanded ? (
              <View style={styles.list}>
                {sentences.map((sentence) => {
                  const first = byName.get(sentence.words[0]);
                  return (
                    <Pressable
                      key={sentence.label}
                      accessibilityRole="button"
                      accessibilityLabel={sentence.label}
                      onPress={() => onSelect(sentence)}
                      style={({ pressed }) => [
                        styles.sentence,
                        pressed && { backgroundColor: palette.soft },
                      ]}
                    >
                      <PictogramImage url={first?.imageUrl} />
                      <Text style={styles.sentenceText}>{sentence.label}</Text>
                      <Icon name="arrow" size={19} color={palette.primary} />
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>
        );
      })}
    </Dialog>
  );
}

const styles = StyleSheet.create({
  group: {
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#ded8eb",
    backgroundColor: palette.surfaceMuted,
  },
  summary: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  arrow: { width: 14, fontSize: 14, color: palette.text },
  name: { fontSize: 14, fontWeight: "700", color: palette.text },
  count: {
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    fontSize: 12,
    fontWeight: "700",
    color: "#513b87",
    backgroundColor: palette.soft,
  },
  list: { gap: 8, marginBottom: 12 },
  sentence: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#ded8eb",
    backgroundColor: palette.surface,
  },
  sentenceText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: palette.textButton,
  },
});
