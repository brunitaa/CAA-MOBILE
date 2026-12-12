import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useContext, useEffect, useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { palette, toneForPos } from "../constants/theme";
import { CaregiverContext } from "../context/caregiverContext";
import { useGrid } from "../context/gridContext";
import { PictogramContext } from "../context/pictogramContext";
import { SelectedSpeakerContext } from "../context/selectedSpeakerContext";
import { changeGridPictograms } from "../services/gridPictogramService";
import Icon from "./ui/icon";
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  Message,
  Screen,
  text,
} from "./ui/kit";

/** Crear o editar un pictograma, con los tableros en los que aparece. */
export default function PictogramForm({ pictogram = null }) {
  const router = useRouter();
  const {
    createPictogram,
    updatePictogramCaregiver,
    pictograms,
    posList,
    loadDropdowns,
  } = useContext(PictogramContext);
  const { token } = useContext(CaregiverContext);
  const { selectedSpeaker } = useContext(SelectedSpeakerContext);
  const { grids, loadGrids } = useGrid();

  const [name, setName] = useState(pictogram?.name ?? "");
  const [photo, setPhoto] = useState(null); // imagen nueva; si no hay, se conserva la actual
  const [chosenPosId, setChosenPosId] = useState(null);
  const [gridChanges, setGridChanges] = useState({}); // { [gridId]: incluido }
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const speakerId = selectedSpeaker?.id;

  useEffect(() => {
    if (!posList.length) loadDropdowns();
    if (selectedSpeaker) loadGrids(selectedSpeaker);
  }, [selectedSpeaker]);

  const posId =
    chosenPosId ?? posList.find((pos) => pos.name === pictogram?.posName)?.id;

  // Los tableros guardan copias de los pictogramas generales: también cuentan como este pictograma
  const equivalentIds = new Set(
    pictogram
      ? [
          pictogram.id,
          ...pictograms
            .filter((p) => p.isBoardCopy && p.originalId === pictogram.id)
            .map((p) => p.id),
        ]
      : []
  );
  const ownGrids = grids.filter((grid) => !grid.isGlobal);
  const idsInGrid = (grid) =>
    (grid.gridPictograms ?? [])
      .map((item) => item.pictogramId)
      .filter((id) => equivalentIds.has(id));
  const isIncluded = (grid) =>
    gridChanges[grid.id] ?? idsInGrid(grid).length > 0;

  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace("/caregiver/pictograms");

  const pickImage = async (fromCamera) => {
    const { status } = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permiso necesario",
        fromCamera
          ? "Permite el acceso a la cámara en los ajustes del teléfono."
          : "Permite el acceso a tus fotos en los ajustes del teléfono."
      );
      return;
    }
    const options = { mediaTypes: ["images"], allowsEditing: true, quality: 0.8 };
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
    if (!result.canceled) setPhoto(result.assets[0]);
  };

  const handleSave = async () => {
    setError("");
    setSaving(true);
    let saved;
    try {
      const data = { name, posId, speakerId, imageFile: photo };
      saved = pictogram
        ? await updatePictogramCaregiver(pictogram.id, data)
        : await createPictogram(data);
    } catch (err) {
      setError(err?.message || "No se pudo guardar el pictograma.");
      setSaving(false);
      return;
    }

    try {
      for (const grid of ownGrids) {
        const present = idsInGrid(grid);
        const include = isIncluded(grid);
        const remove = present.filter((id) => !include || id !== saved.id);
        const add = include && !present.includes(saved.id) ? [saved.id] : [];
        await changeGridPictograms(grid.id, speakerId, { add, remove });
      }
      goBack();
    } catch (err) {
      console.warn("No se pudieron actualizar los tableros:", err?.message);
      Alert.alert(
        "Pictograma guardado",
        "No pudimos actualizar todos los tableros. Puedes añadirlo desde Tableros.",
        [{ text: "Entendido", onPress: goBack }]
      );
    }
  };

  const title = pictogram ? "Editar pictograma" : "Crear pictograma";

  if (!speakerId) {
    return (
      <Screen title={title} onBack={goBack}>
        <EmptyState
          icon="family"
          title="Elige una persona"
          text="El pictograma se guarda para una persona concreta."
        >
          <Button
            variant="primary"
            label="Ver personas"
            onPress={() => router.replace("/caregiver/speaker-selection")}
          />
        </EmptyState>
      </Screen>
    );
  }

  const source = photo
    ? { uri: photo.uri }
    : pictogram?.imageUrl
    ? {
        uri: pictogram.imageUrl,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      }
    : null;
  const tone = toneForPos(posList.find((pos) => pos.id === posId)?.name);

  return (
    <Screen
      title={title}
      subtitle={selectedSpeaker.username}
      onBack={goBack}
      scroll
      footer={
        <Button
          variant="primary"
          icon="check"
          label="Guardar pictograma"
          loading={saving}
          disabled={!name.trim() || !posId || !source}
          onPress={handleSave}
          style={{ flex: 1 }}
        />
      }
    >
      <Message>{error}</Message>
      <Card>
        <Text style={text.muted}>
          Usa una foto reconocible de una persona, un objeto, un alimento o algo
          familiar.
        </Text>
        <View style={styles.photoRow}>
          <View
            style={[
              styles.preview,
              { backgroundColor: tone.background, borderColor: tone.border },
            ]}
          >
            {source ? (
              <Image
                source={source}
                style={styles.image}
                contentFit="contain"
                accessibilityLabel="Vista previa de la imagen"
              />
            ) : (
              <Icon name="image" size={32} color={palette.textMuted} />
            )}
            {name.trim() ? (
              <Text numberOfLines={2} style={styles.previewName}>
                {name.trim()}
              </Text>
            ) : null}
          </View>
          <View style={styles.photoButtons}>
            <Button
              icon="image"
              label={source ? "Cambiar imagen" : "Elegir imagen"}
              onPress={() => pickImage(false)}
            />
            <Button
              icon="camera"
              label="Tomar foto"
              onPress={() => pickImage(true)}
            />
          </View>
        </View>
        <Field
          label="Nombre o etiqueta"
          placeholder="Por ejemplo: Mi taza"
          value={name}
          onChangeText={setName}
          maxLength={32}
        />
      </Card>

      <Card title="Categoría gramatical">
        {posList.length ? (
          <View accessibilityRole="radiogroup" style={styles.chips}>
            {posList.map((pos) => (
              <Chip
                key={pos.id}
                role="radio"
                label={pos.name}
                tone={toneForPos(pos.name)}
                selected={pos.id === posId}
                onPress={() => setChosenPosId(pos.id)}
              />
            ))}
          </View>
        ) : (
          <>
            <Text style={text.muted}>Aún no se han cargado las categorías.</Text>
            <Button label="Volver a cargar" onPress={loadDropdowns} />
          </>
        )}
      </Card>

      <Card title="Incluir en tableros">
        {ownGrids.length ? (
          <>
            <Text style={text.muted}>Puedes elegir varios o ninguno.</Text>
            <View style={styles.chips}>
              {ownGrids.map((grid) => {
                const included = isIncluded(grid);
                return (
                  <Chip
                    key={grid.id}
                    role="checkbox"
                    label={grid.name}
                    selected={included}
                    onPress={() =>
                      setGridChanges({ ...gridChanges, [grid.id]: !included })
                    }
                  />
                );
              })}
            </View>
          </>
        ) : (
          <Text style={text.muted}>Esta persona aún no tiene tableros.</Text>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  photoRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  preview: {
    width: 128,
    minHeight: 128,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    padding: 8,
    borderRadius: 16,
    borderWidth: 2,
  },
  image: { width: 92, height: 92, borderRadius: 8 },
  previewName: {
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
    color: palette.text,
  },
  photoButtons: { flex: 1, gap: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
