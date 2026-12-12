import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { palette } from "../constants/theme";
import { useSelectedGrid } from "../context/selectedGridContext";
import Icon from "./ui/icon";
import { IconButton, text } from "./ui/kit";

export default function GridCard({ grid, onRestore, onArchive }) {
  const router = useRouter();
  const { selectGrid } = useSelectedGrid();
  const count = grid.gridPictograms?.length;
  const editable = !grid.isGlobal && !onRestore;

  const handleEdit = () => {
    selectGrid(grid);
    router.push("/edit-grid");
  };

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole={editable ? "button" : undefined}
        accessibilityLabel={editable ? `Editar ${grid.name}` : grid.name}
        disabled={!editable}
        onPress={handleEdit}
        style={styles.main}
      >
        <View style={styles.icon}>
          <Icon name="boards" color={palette.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{grid.name}</Text>
          {grid.description ? (
            <Text numberOfLines={2} style={text.muted}>
              {grid.description}
            </Text>
          ) : null}
          <Text style={text.muted}>
            {grid.isGlobal ? "Tablero general" : null}
            {grid.isGlobal && count != null ? " · " : null}
            {count != null
              ? `${count} ${count === 1 ? "pictograma" : "pictogramas"}`
              : null}
          </Text>
        </View>
        {editable ? <Icon name="edit" size={20} color={palette.primary} /> : null}
      </Pressable>
      {grid.isGlobal ? null : onRestore ? (
        <IconButton
          icon="back"
          label={`Restaurar ${grid.name}`}
          onPress={() => onRestore(grid)}
        />
      ) : (
        <IconButton
          icon="archive"
          label={`Archivar ${grid.name}`}
          onPress={() => onArchive(grid)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
  },
  main: {
    flex: 1,
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.soft,
  },
  name: { fontSize: 17, fontWeight: "800", color: palette.text },
});
