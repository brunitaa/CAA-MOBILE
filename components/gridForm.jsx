import { useRouter } from "expo-router";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { palette } from "../constants/theme";
import { useGrid } from "../context/gridContext";
import { PictogramContext } from "../context/pictogramContext";
import { SelectedSpeakerContext } from "../context/selectedSpeakerContext";
import {
  changeGridPictograms,
  getPictogramsFromGridRequest,
} from "../services/gridPictogramService";
import { columnsFor, toRows } from "../utils/pictogramGrid";
import PictogramItem from "./pictogram";
import {
  Button,
  EmptyState,
  Field,
  Loading,
  Message,
  Screen,
  SearchField,
  text,
} from "./ui/kit";

const GAP = 8;
const PADDING = 16;

/** Crear o editar un tablero: nombre y pictogramas en un solo paso. */
export default function GridForm({ grid = null }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { createGrid, updateGrid } = useGrid();
  const {
    pictograms,
    loading: loadingPictograms,
    loadPictograms,
  } = useContext(PictogramContext);
  const { selectedSpeaker } = useContext(SelectedSpeakerContext);

  const [name, setName] = useState(grid?.name ?? "");
  const [description, setDescription] = useState(grid?.description ?? "");
  const [initialIds, setInitialIds] = useState(grid ? null : []);
  const [selectedIds, setSelectedIds] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  // Si el tablero se crea pero falla la carga de pictogramas, reintentar no debe crear otro
  const savedGridId = useRef(grid?.id ?? null);

  const speakerId = grid?.userId ?? selectedSpeaker?.id;

  const loadInitial = async () => {
    setError("");
    try {
      const items = await getPictogramsFromGridRequest(grid.id);
      const ids = items.map((item) => item.pictogram.id);
      setInitialIds(ids);
      setSelectedIds(ids);
    } catch (err) {
      setError(err?.message || "No se pudo cargar el tablero.");
    }
  };

  useEffect(() => {
    if (grid) loadInitial();
  }, []);

  // El servidor guarda una copia al añadir un pictograma general: se muestra uno solo de los dos
  const { options, copyOf } = useMemo(() => {
    const initial = new Set(initialIds ?? []);
    const copies = new Map();
    for (const p of pictograms) {
      if (!p.isBoardCopy) continue;
      if (initial.has(p.id) || !copies.has(p.originalId)) {
        copies.set(p.originalId, p.id);
      }
    }
    const replaced = new Set(
      pictograms
        .filter((p) => p.isBoardCopy && initial.has(p.id))
        .map((p) => p.originalId)
    );
    const list = pictograms.filter(
      (p) =>
        initial.has(p.id) ||
        (!p.isBoardCopy && !p.isDuplicate && !replaced.has(p.id))
    );
    list.sort((a, b) => Number(initial.has(b.id)) - Number(initial.has(a.id)));
    return { options: list, copyOf: copies };
  }, [pictograms, initialIds]);

  const columns = columnsFor(width, false);
  const itemSize = Math.floor(
    (width - PADDING * 2 - GAP * (columns - 1)) / columns
  );
  const query = search.trim().toLowerCase();
  const rows = toRows(
    query
      ? options.filter((p) => p.name?.toLowerCase().includes(query))
      : options,
    columns
  );
  const selected = new Set(selectedIds);

  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace("/caregiver/grids");

  const toggle = (id) =>
    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );

  const handleSave = async () => {
    setError("");
    setSaving(true);
    const details = { name: name.trim(), description: description.trim() };
    try {
      if (!savedGridId.current) {
        const created = await createGrid({ ...details, speakerId });
        savedGridId.current = created.id;
      } else if (
        details.name !== (grid?.name ?? "") ||
        details.description !== (grid?.description ?? "")
      ) {
        await updateGrid(savedGridId.current, details);
      }

      const add = selectedIds
        .filter((id) => !initialIds.includes(id))
        .map((id) => copyOf.get(id) ?? id);
      const remove = initialIds.filter((id) => !selected.has(id));
      await changeGridPictograms(savedGridId.current, speakerId, {
        add,
        remove,
      });
      if (add.length) await loadPictograms(); // trae las copias que crea el servidor
      goBack();
    } catch (err) {
      setError(err?.message || "No se pudo guardar el tablero.");
      setSaving(false);
    }
  };

  const title = grid ? "Editar tablero" : "Crear tablero";

  if (!speakerId) {
    return (
      <Screen title={title} onBack={goBack}>
        <EmptyState
          icon="family"
          title="Elige una persona"
          text="El tablero se guarda para una persona concreta."
        >
          <Button
            variant="primary"
            label="Ver personas"
            onPress={() => router.dismissTo("/caregiver/speaker-selection")}
          />
        </EmptyState>
      </Screen>
    );
  }

  if (!initialIds) {
    return (
      <Screen title={title} onBack={goBack}>
        {error ? (
          <EmptyState title="No pudimos cargar el tablero" text={error}>
            <Button variant="primary" label="Reintentar" onPress={loadInitial} />
          </EmptyState>
        ) : (
          <Loading label="Cargando tablero…" />
        )}
      </Screen>
    );
  }

  return (
    <Screen
      title={title}
      subtitle={selectedSpeaker?.username}
      onBack={goBack}
      footer={
        <>
          <Text accessibilityLiveRegion="polite" style={text.label}>
            {selectedIds.length}{" "}
            {selectedIds.length === 1 ? "seleccionado" : "seleccionados"}
          </Text>
          <Button
            variant="primary"
            icon="check"
            label={grid ? "Guardar tablero" : "Crear tablero"}
            loading={saving}
            disabled={!name.trim() || !selectedIds.length}
            onPress={handleSave}
          />
          {error ? (
            <View style={{ width: "100%" }}>
              <Message>{error}</Message>
            </View>
          ) : null}
        </>
      }
    >
      <FlatList
        data={rows}
        keyExtractor={(item) => item.key}
        extraData={[selectedIds, itemSize]}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.form}>
            <Field
              label="Nombre del tablero"
              placeholder="Por ejemplo: Mis favoritos"
              value={name}
              onChangeText={setName}
              maxLength={32}
            />
            <Field
              label="Descripción (opcional)"
              value={description}
              onChangeText={setDescription}
              maxLength={120}
            />
            <Text accessibilityRole="header" style={styles.heading}>
              Elige los pictogramas
            </Text>
            <SearchField
              placeholder="Buscar pictogramas"
              value={search}
              onChangeText={setSearch}
            />
          </View>
        }
        ListEmptyComponent={
          <Text style={[text.muted, styles.empty]}>
            {loadingPictograms
              ? "Cargando pictogramas…"
              : "No encontramos pictogramas."}
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            {item.items.map((pictogram) => (
              <PictogramItem
                key={pictogram.id}
                pictogram={pictogram}
                size={itemSize}
                accessibilityRole="checkbox"
                checked={selected.has(pictogram.id)}
                highlighted={selected.has(pictogram.id)}
                onPress={() => toggle(pictogram.id)}
              />
            ))}
          </View>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: PADDING },
  form: { gap: 14, marginBottom: 12 },
  heading: { fontSize: 17, fontWeight: "800", color: palette.text },
  row: { flexDirection: "row", gap: GAP, marginBottom: GAP },
  empty: { paddingVertical: 24, textAlign: "center" },
});
