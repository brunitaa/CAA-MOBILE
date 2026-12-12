import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useContext, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PictogramItem from "../../components/pictogram";
import PreferencesPanel from "../../components/preferencesPanel";
import Icon from "../../components/ui/icon";
import {
  Button,
  Chip,
  Dialog,
  EmptyState,
  IconButton,
  Loading,
  Message,
  text,
} from "../../components/ui/kit";
import { palette } from "../../constants/theme";
import { PictogramContext } from "../../context/pictogramContext";
import { usePreferences } from "../../context/preferencesContext";
import { useSelectedGrid } from "../../context/selectedGridContext";
import { SelectedSpeakerContext } from "../../context/selectedSpeakerContext";
import { useSentence } from "../../context/sentenceContext";
import { useSpeech } from "../../hooks/use-speech";
import { getAllGrids, getSpeakerGrids } from "../../services/gridService";
import { logSuggestedPictograms } from "../../services/interactionService";
import { predictPictograms } from "../../services/predictionService";
import { columnsFor, toRows } from "../../utils/pictogramGrid";
import { getSpeakerToken } from "../../utils/tokenStorage";

const ALL = "all";
const MAX_SUGGESTIONS = 5;
const GAP = 10;
const PADDING = 14;

const navItems = [
  { key: "pictograms", label: "Pictogramas", icon: "grid" },
  { key: "boards", label: "Tableros", icon: "boards" },
  { key: "create", label: "Crear", icon: "plus" },
  { key: "profile", label: "Perfil", icon: "user" },
];

const phraseText = (phrase) => phrase.map((p) => p.name).join(" ");

export default function SpeakerBoardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { selectedSpeaker } = useContext(SelectedSpeakerContext);
  const { pictograms, libraryPictograms, loadPictograms, loading } =
    useContext(PictogramContext);
  const { createSentence } = useSentence();
  const { selectGrid } = useSelectedGrid();
  const { speakOnTap, largePictograms } = usePreferences();
  const { speaking, wordIndex, error: speechError, speak, stop } = useSpeech();

  const [phrase, setPhrase] = useState([]);
  const [suggestedIds, setSuggestedIds] = useState([]);
  const [grids, setGrids] = useState([]);
  const [gridsError, setGridsError] = useState(false);
  const [activeKey, setActiveKey] = useState(ALL);
  const [dialog, setDialog] = useState(null); // boards | create | profile

  const listRef = useRef(null);
  const trayRef = useRef(null);
  const suggestionsHeight = useRef(0);
  const scrollOffset = useRef(0);
  // Identifica la última predicción pedida: una respuesta lenta de una frase anterior no debe pisar a la actual
  const lastPredictionRequest = useRef(0);

  const speakerId = selectedSpeaker?.id;

  const loadBoards = async (isActive) => {
    try {
      const token = await getSpeakerToken();
      const list = token
        ? await getSpeakerGrids(token)
        : await getAllGrids(selectedSpeaker);
      if (!isActive()) return;
      setGrids(Array.isArray(list) ? list : []);
      setGridsError(false);
    } catch (err) {
      console.warn("No se pudieron cargar los tableros:", err?.message);
      if (isActive()) setGridsError(true);
    }
  };

  // Al volver de crear o editar, el tablero muestra los cambios
  useFocusEffect(
    useCallback(() => {
      if (!speakerId) return;
      let active = true;
      loadBoards(() => active);
      return () => {
        active = false;
      };
    }, [speakerId])
  );

  const byId = useMemo(
    () => new Map(pictograms.map((p) => [p.id, p])),
    [pictograms]
  );

  const activeGrid = grids.find((grid) => grid.id === activeKey) ?? null;
  const activeName = activeGrid?.name ?? "Todos";

  const visiblePictograms = useMemo(() => {
    if (!activeGrid) return libraryPictograms;
    return [...(activeGrid.gridPictograms ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((item) => byId.get(item.pictogramId))
      .filter(Boolean);
  }, [activeGrid, byId, libraryPictograms]);

  const suggestions = suggestedIds
    .map((id) => byId.get(id))
    .filter(Boolean)
    .slice(0, MAX_SUGGESTIONS);

  const columns = columnsFor(width, largePictograms);
  const itemSize = Math.floor(
    (width - insets.left - insets.right - PADDING * 2 - GAP * (columns - 1)) /
      columns
  );
  const rows = useMemo(
    () => toRows(visiblePictograms, columns),
    [visiblePictograms, columns]
  );
  const usedNames = new Set(phrase.map((p) => p.name));

  const predict = async (nextPhrase, { log }) => {
    const requestId = ++lastPredictionRequest.current;
    if (!nextPhrase.length) {
      setSuggestedIds([]);
      return;
    }
    const input = phraseText(nextPhrase);
    try {
      const result = await predictPictograms(input, speakerId);
      if (requestId !== lastPredictionRequest.current) return; // llegó tarde: ya hay una frase más reciente
      if (!result?.predictions) return;
      setSuggestedIds(result.predictions);
      if (log)
        await logSuggestedPictograms(input, result.predictions, speakerId);
    } catch (err) {
      console.error("Error en predicción de pictogramas:", err);
    }
  };

  const addPictogram = (pictogram) => {
    const next = [...phrase, pictogram];
    setPhrase(next);
    if (speakOnTap) speak(next.map((p) => p.name));
    else stop();
    predict(next, { log: true });
  };

  const removeLast = () => {
    const next = phrase.slice(0, -1);
    stop();
    setPhrase(next);
    predict(next, { log: false });
  };

  const clearPhrase = () => {
    stop();
    setPhrase([]);
    predict([], { log: false });
  };

  const playPhrase = async () => {
    if (speaking) {
      stop();
      return;
    }
    speak(phrase.map((p) => p.name));
    try {
      await createSentence(
        speakerId,
        phrase.map((p) => p.id),
        phraseText(phrase)
      );
    } catch (err) {
      console.error("Error al guardar frase:", err);
    }
  };

  const selectBoard = (key) => {
    setActiveKey(key);
    setDialog(null);
    // Si ya se había bajado, vuelve al principio de los pictogramas sin perder las pestañas
    if (scrollOffset.current > suggestionsHeight.current) {
      listRef.current?.scrollToOffset({
        offset: suggestionsHeight.current,
        animated: false,
      });
    }
  };

  const openFromDialog = (route) => {
    setDialog(null);
    router.push(route);
  };

  const editActiveBoard = () => {
    selectGrid(activeGrid);
    openFromDialog("/edit-grid");
  };

  const changePerson = () => {
    setDialog(null);
    stop();
    router.replace("/account-selection?change=1");
  };

  const handleNav = (key) => {
    if (key === "pictograms") {
      listRef.current?.scrollToOffset({ offset: 0, animated: true });
    } else {
      setDialog(key);
    }
  };

  if (!speakerId) {
    return (
      <EmptyState
        icon="user"
        title="Elige una persona"
        text="Necesitamos saber quién va a usar el tablero."
      >
        <Button
          variant="primary"
          label="Elegir"
          onPress={() => router.replace("/account-selection?change=1")}
        />
      </EmptyState>
    );
  }

  if (loading && !pictograms.length) {
    return <Loading label="Cargando pictogramas…" />;
  }

  const boardOptions = [
    { key: ALL, name: "Todos" },
    ...grids.map((grid) => ({ key: grid.id, name: grid.name })),
  ];
  const canEditActive = activeGrid && !activeGrid.isGlobal;
  const landscape = width > height;
  const compact = height < 480; // teléfono en horizontal: deja sitio a los pictogramas

  const actions = (
    <View style={styles.actions}>
      <IconButton
        icon="backspace"
        label="Borrar último pictograma"
        size={52}
        disabled={!phrase.length}
        onPress={removeLast}
      />
      <IconButton
        icon="trash"
        label="Limpiar toda la frase"
        size={52}
        disabled={!phrase.length}
        onPress={clearPhrase}
      />
      <IconButton
        primary
        icon={speaking ? "stop" : "sound"}
        label={speaking ? "Detener la lectura" : "Reproducir la frase"}
        size={52}
        disabled={!phrase.length}
        onPress={playPhrase}
      />
    </View>
  );

  const renderItem = ({ item }) => {
    if (item.type === "tabs") {
      return (
        <View style={styles.tabs}>
          <ScrollView
            horizontal
            keyboardShouldPersistTaps="handled"
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsContent}
          >
            {boardOptions.map((option) => (
              <Chip
                key={option.key}
                label={option.name}
                selected={(activeGrid?.id ?? ALL) === option.key}
                onPress={() => selectBoard(option.key)}
              />
            ))}
          </ScrollView>
        </View>
      );
    }
    return (
      <View style={styles.row}>
        {item.items.map((pictogram) => (
          <PictogramItem
            key={pictogram.id}
            pictogram={pictogram}
            size={itemSize}
            checked={usedNames.has(pictogram.name)}
            accessibilityLabel={`Agregar ${pictogram.name}`}
            onPress={() => addPictogram(pictogram)}
          />
        ))}
      </View>
    );
  };

  return (
    <View
      style={[
        styles.screen,
        { paddingLeft: insets.left, paddingRight: insets.right },
      ]}
    >
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + (compact ? 2 : 6) },
          compact && { paddingBottom: 2 },
        ]}
      >
        <IconButton
          icon="home"
          label="Volver al inicio"
          size={44}
          onPress={() => router.replace("/")}
        />
        <Text
          accessibilityRole="header"
          accessibilityLabel={`Tablero actual: ${activeName}`}
          numberOfLines={1}
          style={styles.boardName}
        >
          {activeName}
        </Text>
        <Text numberOfLines={1} style={styles.person}>
          {selectedSpeaker.username}
        </Text>
      </View>

      <View style={[styles.composer, compact && styles.composerCompact]}>
        {compact ? null : (
          <View style={styles.composerHeader}>
            <Icon name="logo" size={21} color={palette.primary} />
            <Text accessibilityRole="header" style={styles.composerTitle}>
              Mi frase
            </Text>
            <Text
              numberOfLines={1}
              accessibilityLiveRegion="polite"
              style={styles.preview}
            >
              {phraseText(phrase)}
            </Text>
          </View>
        )}
        <View style={landscape ? styles.composerWide : { gap: 8 }}>
          <ScrollView
            ref={trayRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            onContentSizeChange={() =>
              trayRef.current?.scrollToEnd({ animated: true })
            }
            style={[
              styles.tray,
              landscape && { flex: 1 },
              compact && { minHeight: 80 },
            ]}
            contentContainerStyle={styles.trayContent}
          >
            {phrase.length ? (
              phrase.map((pictogram, index) => (
                <PictogramItem
                  key={`${index}-${pictogram.id}`}
                  pictogram={pictogram}
                  size={compact ? 60 : 76}
                  highlighted={speaking && wordIndex === index}
                />
              ))
            ) : (
              <Text style={styles.trayEmpty}>
                Toca un pictograma para empezar tu frase.
              </Text>
            )}
          </ScrollView>
          {actions}
        </View>
        <Message>{speechError}</Message>
      </View>

      <FlatList
        ref={listRef}
        data={[{ type: "tabs", key: "tabs" }, ...rows]}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        extraData={[phrase, activeKey, grids, itemSize]}
        stickyHeaderIndices={[1]} // 0 son las sugerencias, 1 las pestañas
        onScroll={(event) => {
          scrollOffset.current = event.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={32}
        contentContainerStyle={{ paddingBottom: 16 }}
        ListHeaderComponent={
          <View
            onLayout={(event) => {
              suggestionsHeight.current = event.nativeEvent.layout.height;
            }}
            style={styles.suggestionsWrap}
          >
            <View style={styles.suggestions}>
              <Text accessibilityRole="header" style={styles.suggestionsTitle}>
                Sugerencias
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.suggestionsContent}
              >
                {suggestions.length ? (
                  suggestions.map((pictogram) => (
                    <PictogramItem
                      key={pictogram.id}
                      pictogram={pictogram}
                      size={84}
                      accessibilityLabel={`Sugerencia: agregar ${pictogram.name}`}
                      onPress={() => addPictogram(pictogram)}
                    />
                  ))
                ) : (
                  <Text style={styles.trayEmpty}>
                    Aparecerán aquí al formar tu frase.
                  </Text>
                )}
              </ScrollView>
            </View>
          </View>
        }
        ListFooterComponent={
          visiblePictograms.length ? null : (
            <View style={styles.empty}>
              <Text style={[text.muted, { textAlign: "center" }]}>
                {activeGrid
                  ? "Este tablero está vacío. Usa Crear para añadirle pictogramas."
                  : "No pudimos cargar los pictogramas. Revisa la conexión."}
              </Text>
              {activeGrid ? null : (
                <Button label="Reintentar" onPress={loadPictograms} />
              )}
            </View>
          )
        }
      />

      <View
        style={[
          styles.nav,
          compact && { paddingTop: 2 },
          { paddingBottom: insets.bottom + (compact ? 2 : 6) },
        ]}
      >
        {navItems.map((item) => {
          const current = item.key === "pictograms";
          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: current }}
              onPress={() => handleNav(item.key)}
              style={({ pressed }) => [
                styles.navItem,
                compact && styles.navItemCompact,
                (current || pressed) && { backgroundColor: palette.soft },
              ]}
            >
              <Icon
                name={item.icon}
                color={current ? palette.softText : "#504762"}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.navText,
                  width < 360 && { fontSize: 11 },
                  current && { color: palette.softText },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Dialog
        title="Tableros"
        visible={dialog === "boards"}
        onClose={() => setDialog(null)}
      >
        <Text style={text.muted}>
          Cambia de tablero sin perder los pictogramas de tu frase.
        </Text>
        {gridsError ? (
          <>
            <Message>No pudimos cargar tus tableros.</Message>
            <Button label="Reintentar" onPress={() => loadBoards(() => true)} />
          </>
        ) : null}
        {boardOptions.map((option) => {
          const selected = (activeGrid?.id ?? ALL) === option.key;
          return (
            <Button
              key={option.key}
              variant={selected ? "primary" : "secondary"}
              icon={selected ? "check" : "boards"}
              label={option.name}
              onPress={() => selectBoard(option.key)}
              style={{ justifyContent: "flex-start" }}
            />
          );
        })}
      </Dialog>

      <Dialog
        title="Crear y personalizar"
        visible={dialog === "create"}
        onClose={() => setDialog(null)}
      >
        <Button
          variant="primary"
          icon="plus"
          label="Crear tablero"
          onPress={() => openFromDialog("/create-grid")}
        />
        <Button
          variant="primary"
          icon="plus"
          label="Crear pictograma"
          onPress={() => openFromDialog("/create-pictogram")}
        />
        {canEditActive ? (
          <Button
            icon="edit"
            label={`Editar ${activeGrid.name}`}
            onPress={editActiveBoard}
          />
        ) : null}
      </Dialog>

      <Dialog
        title="Perfil y accesibilidad"
        visible={dialog === "profile"}
        onClose={() => setDialog(null)}
      >
        <View style={styles.profileRow}>
          <Text style={[text.strong, { flex: 1 }]}>
            {selectedSpeaker.username}
          </Text>
          <Button
            icon="user"
            label="Cambiar de persona"
            onPress={changePerson}
          />
        </View>
        <PreferencesPanel />
      </Dialog>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: PADDING,
    paddingBottom: 6,
    backgroundColor: palette.surface,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
  },
  boardName: {
    flex: 1,
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.4,
    color: palette.text,
  },
  person: {
    maxWidth: "35%",
    fontSize: 14,
    fontWeight: "600",
    color: palette.textMuted,
  },
  composer: {
    gap: 8,
    marginHorizontal: PADDING,
    marginTop: 10,
    padding: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
  },
  composerCompact: { marginTop: 6, padding: 6 },
  composerHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  composerTitle: { fontSize: 16, fontWeight: "800", color: palette.text },
  composerWide: { flexDirection: "row", alignItems: "center", gap: 10 },
  preview: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: palette.textMuted,
  },
  tray: {
    minHeight: 104,
    flexGrow: 0,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#eee9f4",
    backgroundColor: palette.tray,
  },
  trayContent: {
    flexGrow: 1,
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  trayEmpty: {
    paddingHorizontal: 6,
    fontSize: 14,
    fontWeight: "500",
    color: palette.textMuted,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
  },
  suggestionsWrap: { paddingHorizontal: PADDING, paddingTop: 10 },
  suggestions: {
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
  },
  suggestionsTitle: {
    marginBottom: 6,
    paddingHorizontal: 12,
    fontSize: 17,
    fontWeight: "800",
    color: palette.text,
  },
  suggestionsContent: {
    minHeight: 94,
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
  },
  tabs: { backgroundColor: palette.background },
  tabsContent: {
    gap: 8,
    paddingHorizontal: PADDING,
    paddingVertical: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: GAP,
    paddingHorizontal: PADDING,
    paddingBottom: GAP,
  },
  empty: { alignItems: "center", gap: 12, padding: 24 },
  nav: {
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 8,
    paddingTop: 6,
    backgroundColor: palette.surface,
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  navItem: {
    flex: 1,
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    borderRadius: 12,
  },
  navItemCompact: { minHeight: 44, flexDirection: "row", gap: 8 },
  navText: { fontSize: 13, fontWeight: "700", color: "#504762" },
  profileRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
  },
});
