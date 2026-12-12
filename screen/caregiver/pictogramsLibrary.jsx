import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useContext, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import PictogramItem from "../../components/pictogram";
import {
  Button,
  Chip,
  EmptyState,
  Loading,
  Screen,
  SearchField,
  text,
} from "../../components/ui/kit";
import { PictogramContext } from "../../context/pictogramContext";
import { usePreferences } from "../../context/preferencesContext";
import { SelectedPictogramContext } from "../../context/selectedPictogramContext";
import { SelectedSpeakerContext } from "../../context/selectedSpeakerContext";
import { columnsFor } from "../../utils/pictogramGrid";

const GAP = 10;
const PADDING = 16;
const REFRESH_MS = 10000;

export default function PictogramLibraryScreen({ onBack }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { libraryPictograms, loading, loadPictograms } =
    useContext(PictogramContext);
  const { selectedSpeaker } = useContext(SelectedSpeakerContext);
  const { setSelectedPictogram } = useContext(SelectedPictogramContext);
  const { largePictograms } = usePreferences();

  const [search, setSearch] = useState("");
  const [onlyOwn, setOnlyOwn] = useState(Boolean(onBack));
  const [refreshing, setRefreshing] = useState(false);

  // Carga al entrar y refresco automático
  useFocusEffect(
    useCallback(() => {
      if (!selectedSpeaker) return;
      loadPictograms();
      const interval = setInterval(loadPictograms, REFRESH_MS);
      return () => clearInterval(interval);
    }, [selectedSpeaker])
  );

  if (!selectedSpeaker) {
    return (
      <Screen title="Pictogramas" tab>
        <EmptyState
          icon="family"
          title="Elige una persona"
          text="Verás los pictogramas generales y los suyos."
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

  const query = search.trim().toLowerCase();
  const visible = libraryPictograms.filter(
    (p) =>
      (!onlyOwn || p.userId) && (!query || p.name?.toLowerCase().includes(query))
  );
  const columns = columnsFor(width, largePictograms);
  const itemSize = Math.floor(
    (width - PADDING * 2 - GAP * (columns - 1)) / columns
  );

  const refresh = async () => {
    setRefreshing(true);
    await loadPictograms();
    setRefreshing(false);
  };

  return (
    <Screen
      title={onBack ? "Mis pictogramas" : "Pictogramas"}
      subtitle={selectedSpeaker.username}
      onBack={onBack}
      tab={!onBack}
    >
      <View style={styles.tools}>
        <SearchField
          placeholder="Buscar pictogramas"
          value={search}
          onChangeText={setSearch}
        />
        <View style={styles.filters}>
          <Chip
            label="Todos"
            selected={!onlyOwn}
            onPress={() => setOnlyOwn(false)}
          />
          <Chip
            label="Propios"
            selected={onlyOwn}
            onPress={() => setOnlyOwn(true)}
          />
        </View>
      </View>

      {loading && !libraryPictograms.length ? (
        <Loading label="Cargando pictogramas…" />
      ) : (
        <FlatList
          data={visible}
          key={columns} // FlatList no permite cambiar las columnas sin volver a montarse
          keyExtractor={(item) => item.id.toString()}
          numColumns={columns}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          columnWrapperStyle={styles.row}
          refreshing={refreshing}
          onRefresh={refresh}
          renderItem={({ item }) => (
            <PictogramItem
              pictogram={item}
              size={itemSize}
              accessibilityLabel={`Editar ${item.name}`}
              onPress={() => {
                setSelectedPictogram(item);
                router.push("/edit-pictogram");
              }}
            />
          )}
          ListEmptyComponent={
            <Text style={[text.muted, styles.empty]}>
              {query
                ? "Ningún pictograma coincide con la búsqueda."
                : onlyOwn
                ? "Esta persona aún no tiene pictogramas propios."
                : "No encontramos pictogramas. Desliza hacia abajo para reintentar."}
            </Text>
          }
        />
      )}

      <View style={styles.bottom}>
        <Button
          variant="primary"
          icon="plus"
          label="Crear pictograma"
          onPress={() => router.push("/create-pictogram")}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tools: { gap: 10, paddingHorizontal: PADDING, paddingTop: 12 },
  filters: { flexDirection: "row", gap: 8 },
  list: { padding: PADDING },
  row: { gap: GAP, marginBottom: GAP },
  empty: { paddingVertical: 32, textAlign: "center" },
  bottom: { paddingHorizontal: PADDING, paddingVertical: 10 },
});
