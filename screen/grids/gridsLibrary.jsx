import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useContext, useState } from "react";
import { Alert, FlatList, StyleSheet, Text, View } from "react-native";
import GridCard from "../../components/gridCard";
import {
  Button,
  Chip,
  EmptyState,
  Loading,
  Message,
  Screen,
  SearchField,
  text,
} from "../../components/ui/kit";
import { useGrid } from "../../context/gridContext";
import { SelectedSpeakerContext } from "../../context/selectedSpeakerContext";

export default function GridLibraryScreen() {
  const router = useRouter();
  const { selectedSpeaker } = useContext(SelectedSpeakerContext);
  const {
    grids,
    archivedGrids,
    loadGrids,
    restoreGrid,
    archiveGrid,
    loading,
    errors,
  } = useGrid();

  const [showArchived, setShowArchived] = useState(false);
  const [search, setSearch] = useState("");

  useFocusEffect(
    useCallback(() => {
      if (selectedSpeaker) loadGrids(selectedSpeaker);
    }, [selectedSpeaker])
  );

  if (!selectedSpeaker) {
    return (
      <Screen title="Tableros" tab>
        <EmptyState
          icon="family"
          title="Elige una persona"
          text="Cada persona tiene sus propios tableros."
        >
          <Button
            variant="primary"
            label="Ver personas"
            onPress={() => router.push("/caregiver/speaker-selection")}
          />
        </EmptyState>
      </Screen>
    );
  }

  const confirm = (title, message, label, action, failure) =>
    Alert.alert(title, message, [
      { text: "Cancelar", style: "cancel" },
      {
        text: label,
        onPress: async () => {
          try {
            await action();
          } catch (err) {
            Alert.alert("Error", err?.message || failure);
          }
        },
      },
    ]);

  const handleArchive = (grid) =>
    confirm(
      "Archivar tablero",
      `¿Quieres archivar «${grid.name}»? Podrás restaurarlo después.`,
      "Archivar",
      () => archiveGrid(grid.id),
      "No se pudo archivar el tablero."
    );

  const handleRestore = (grid) =>
    confirm(
      "Restaurar tablero",
      `¿Quieres restaurar «${grid.name}»?`,
      "Restaurar",
      async () => {
        await restoreGrid(grid.id);
        await loadGrids(selectedSpeaker);
      },
      "No se pudo restaurar el tablero."
    );

  const source = showArchived ? archivedGrids : grids;
  const visible = source.filter((grid) =>
    grid.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <Screen title="Tableros" subtitle={selectedSpeaker.username} tab>
      <View style={styles.tools}>
        <SearchField
          placeholder="Buscar tableros"
          value={search}
          onChangeText={setSearch}
        />
        <View style={styles.filters}>
          <Chip
            label="Activos"
            selected={!showArchived}
            onPress={() => setShowArchived(false)}
          />
          <Chip
            label="Archivados"
            selected={showArchived}
            onPress={() => setShowArchived(true)}
          />
        </View>
        <Message>{errors[0]}</Message>
      </View>

      {loading && !source.length ? (
        <Loading label="Cargando tableros…" />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(item) => item.id.toString()}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <GridCard
              grid={item}
              onRestore={showArchived ? handleRestore : undefined}
              onArchive={handleArchive}
            />
          )}
          ListEmptyComponent={
            <Text style={[text.muted, styles.empty]}>
              {search
                ? "Ningún tablero coincide con la búsqueda."
                : showArchived
                ? "No hay tableros archivados."
                : "Aún no hay tableros. Crea el primero."}
            </Text>
          }
        />
      )}

      <View style={styles.bottom}>
        <Button
          variant="primary"
          icon="plus"
          label="Crear tablero"
          onPress={() => router.push("/create-grid")}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tools: { gap: 10, paddingHorizontal: 16, paddingTop: 12 },
  filters: { flexDirection: "row", gap: 8 },
  list: { gap: 10, padding: 16 },
  empty: { paddingVertical: 32, textAlign: "center" },
  bottom: { paddingHorizontal: 16, paddingVertical: 10 },
});
