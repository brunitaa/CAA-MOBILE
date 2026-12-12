import { Pressable, StyleSheet, Text, View } from "react-native";
import { palette } from "../constants/theme";
import Icon from "./ui/icon";

/** Tarjeta para elegir a una persona. */
export default function PersonCard({ name, selected = false, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={name}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        (selected || pressed) && styles.cardActive,
      ]}
    >
      <View style={styles.avatar}>
        <Text style={styles.initial}>{name?.trim()[0]?.toUpperCase()}</Text>
      </View>
      <Text style={styles.name}>{name}</Text>
      <Icon name={selected ? "check" : "arrow"} color={palette.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
  },
  cardActive: {
    borderColor: palette.softBorder,
    backgroundColor: palette.soft,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.primary,
  },
  initial: { fontSize: 22, fontWeight: "800", color: "#fff" },
  name: { flex: 1, fontSize: 19, fontWeight: "800", color: palette.text },
});
