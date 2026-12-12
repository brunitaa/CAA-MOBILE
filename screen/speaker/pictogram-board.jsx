import { useFocusEffect, useRouter } from "expo-router";
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  BackHandler,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ExamplesDialog from "../../components/examplesDialog";
import PictogramItem from "../../components/pictogram";
import PreferencesPanel from "../../components/preferencesPanel";
import Icon from "../../components/ui/icon";
import {
  Brand,
  Button,
  Dialog,
  EmptyState,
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
import { useRequireSession } from "../../hooks/use-require-session";
import { useSpeech } from "../../hooks/use-speech";
import { getAllGrids, getSpeakerGrids } from "../../services/gridService";
import { logSuggestedPictograms } from "../../services/interactionService";
import { predictPictograms } from "../../services/predictionService";
import { columnsFor, toRows } from "../../utils/pictogramGrid";
import { displayName } from "../../utils/pictogramImage";
import { nameKey, suggestNames } from "../../utils/suggestions";
import { getSpeakerToken } from "../../utils/tokenStorage";

const ALL = "all";
const MAX_SUGGESTIONS = 5;
const MAX_WIDTH = 1440;
const GAP = 10;

const navItems = [
  { key: "pictograms", label: "Pictogramas", icon: "grid", share: 1.25 },
  { key: "boards", label: "Tableros", icon: "boards", share: 1 },
  { key: "create", label: "Crear", icon: "plus", share: 0.85 },
  { key: "profile", label: "Perfil", icon: "user", share: 0.85 },
];

const phraseText = (phrase) => phrase.map((p) => p.name).join(" ");
const isGeneral = (grid) => grid.isGlobal || !grid.userId;

function PhraseButton({ icon, label, onPress, disabled, primary = false }) {
  const color = disabled
    ? primary
      ? palette.disabledText
      : "#625a70"
    : primary
    ? "#fff"
    : palette.textButton;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.phraseButton,
        primary && styles.phraseButtonPrimary,
        pressed && {
          backgroundColor: primary ? palette.primaryPressed : palette.soft,
        },
        disabled && {
          borderColor: "#ded8eb",
          backgroundColor: primary ? palette.disabled : "#f6f4f9",
        },
      ]}
    >
      <Icon name={icon} size={28} color={color} />
    </Pressable>
  );
}

export default function SpeakerBoardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { selectedSpeaker } = useContext(SelectedSpeakerContext);
  const { pictograms, libraryPictograms, loadPictograms, loading } =
    useContext(PictogramContext);
  const { createSentence } = useSentence();
  const { selectGrid } = useSelectedGrid();
  const { speakOnTap, largePictograms } = usePreferences();
  const { speaking, wordIndex, error: speechError, speak, stop } = useSpeech();

  const [phrase, setPhrase] = useState([]);
  const [exampleLabel, setExampleLabel] = useState(null); // texto del ejemplo cargado, hasta que se modifica
  const [prediction, setPrediction] = useState({ input: "", ids: [] });
  const [grids, setGrids] = useState([]);
  const [gridsLoaded, setGridsLoaded] = useState(false);
  const [gridsError, setGridsError] = useState(false);
  const [activeKey, setActiveKey] = useState(null); // null: el primer tablero
  const [dialog, setDialog] = useState(null); // boards | examples | create | profile

  const listRef = useRef(null);
  const trayRef = useRef(null);
  const tabsRef = useRef(null);
  const tabPositions = useRef({});
  const headerHeight = useRef(0);
  const scrollOffset = useRef(0);
  // Identifica la última predicción pedida: una respuesta lenta de una frase anterior no debe pisar a la actual
  const lastPredictionRequest = useRef(0);

  const speakerId = selectedSpeaker?.id;

  useRequireSession();

  // El botón atrás de Android no saca del tablero; en iPhone y iPad, el gesto se desactiva en app/_layout
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => true
      );
      return () => subscription.remove();
    }, [])
  );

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
    } finally {
      if (isActive()) setGridsLoaded(true);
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
  // Si un pictograma propio se llama como uno general, las sugerencias y los ejemplos usan el general
  const byName = useMemo(() => {
    const ownFirst = [...libraryPictograms].sort(
      (a, b) => Number(Boolean(b.userId)) - Number(Boolean(a.userId))
    );
    return new Map(ownFirst.map((p) => [nameKey(p), p]));
  }, [libraryPictograms]);

  // Pestañas: los tableros generales, en el orden del servidor. Los propios y "Todos" se abren desde Tableros
  const generalGrids = grids.filter(
    (grid) => isGeneral(grid) && grid.gridPictograms?.length
  );
  const boardOptions = [
    ...generalGrids,
    ...grids.filter((grid) => !isGeneral(grid)),
    { id: ALL, name: "Todos los pictogramas" },
  ];
  const activeBoard =
    boardOptions.find((option) => option.id === activeKey) ?? boardOptions[0];
  const activeGrid = activeBoard.id === ALL ? null : activeBoard;
  const tabs = generalGrids.includes(activeBoard)
    ? generalGrids
    : [...generalGrids, activeBoard];

  const visiblePictograms = activeGrid
    ? [...(activeGrid.gridPictograms ?? [])]
        .sort((a, b) => a.position - b.position)
        .map((item) => byId.get(item.pictogramId))
        .filter(Boolean)
    : libraryPictograms;

  // Primero lo que predice el servidor para esta frase; si falta, las reglas del diseño
  const suggestions = [
    ...new Map(
      [
        ...(prediction.input && prediction.input === phraseText(phrase)
          ? prediction.ids.map((id) => byId.get(id))
          : []),
        ...suggestNames(phrase).map((name) => byName.get(name)),
      ]
        .filter(Boolean)
        .map((p) => [nameKey(p), p])
    ).values(),
  ].slice(0, MAX_SUGGESTIONS);

  const available = width - insets.left - insets.right;
  const padding =
    (width >= 1024 ? 40 : width >= 640 ? 28 : 16) +
    Math.max(0, (available - MAX_WIDTH) / 2);
  const contentWidth = available - padding * 2;
  const wide = width >= 760; // la frase y sus botones, en una fila
  const wrapTabs = width >= 840;

  const columns = columnsFor(width, largePictograms);
  const itemSize = Math.floor((contentWidth - GAP * (columns - 1)) / columns);
  const suggestionColumns = width >= 600 ? 5 : width >= 400 ? 3 : 2;
  const suggestionSize = Math.floor(
    (contentWidth - 26 - GAP * (suggestionColumns - 1)) / suggestionColumns
  );
  const dialogColumn =
    width >= 640 ? (Math.min(704, width - 32) - 40 - GAP) / 2 : "100%";

  const rows = toRows(visiblePictograms, columns);
  const usedNames = new Set(phrase.map(nameKey));

  const showTab = (x) =>
    tabsRef.current?.scrollTo({ x: Math.max(0, x - 60), animated: true });

  // La pestaña elegida queda a la vista aunque se haya abierto desde Tableros
  useEffect(() => {
    const x = tabPositions.current[activeBoard.id];
    if (x !== undefined) showTab(x);
  }, [activeBoard.id]);

  const predict = async (nextPhrase, { log }) => {
    const requestId = ++lastPredictionRequest.current;
    if (!nextPhrase.length) return;
    const input = phraseText(nextPhrase);
    try {
      const result = await predictPictograms(input, speakerId);
      if (requestId !== lastPredictionRequest.current) return; // llegó tarde: ya hay una frase más reciente
      if (!result?.predictions) return;
      setPrediction({ input, ids: result.predictions });
      if (log)
        await logSuggestedPictograms(input, result.predictions, speakerId);
    } catch (err) {
      console.warn("Sin predicción de pictogramas:", err?.message);
    }
  };

  const changePhrase = (next, { log = false } = {}) => {
    setPhrase(next);
    setExampleLabel(null);
    predict(next, { log });
  };

  const addPictogram = (pictogram) => {
    const next = [...phrase, pictogram];
    if (speakOnTap) speak(next.map((p) => p.name));
    else stop();
    changePhrase(next, { log: true });
  };

  const removeLast = () => {
    stop();
    changePhrase(phrase.slice(0, -1));
  };

  const clearPhrase = () => {
    stop();
    changePhrase([]);
  };

  const loadExample = (example) => {
    stop();
    changePhrase(example.words.map((name) => byName.get(name)).filter(Boolean));
    setExampleLabel(example.label);
    setDialog(null);
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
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

  const goToPictograms = () =>
    listRef.current?.scrollToOffset({
      offset: headerHeight.current,
      animated: true,
    });

  const selectBoard = (key) => {
    setActiveKey(key);
    setDialog(null);
    // Si ya se había bajado, vuelve al principio de los pictogramas sin perder las pestañas
    if (scrollOffset.current > headerHeight.current) {
      listRef.current?.scrollToOffset({
        offset: headerHeight.current,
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

  if (!gridsLoaded || (loading && !pictograms.length)) {
    return <Loading label="Cargando pictogramas…" />;
  }

  const preview = exampleLabel ?? displayName(phraseText(phrase));
  const canEditActive = activeGrid && !isGeneral(activeGrid);

  const pageHeader = (
    <View
      onLayout={(event) => {
        headerHeight.current = event.nativeEvent.layout.height;
      }}
    >
      <View style={[styles.header, { paddingHorizontal: padding }]}>
        <View style={styles.headerStart}>
          <Brand />
          <Button
            icon="home"
            label="Volver al inicio"
            onPress={() => router.dismissTo("/")}
          />
        </View>
        <Text
          accessibilityRole="header"
          accessibilityLabel={`Tablero actual: ${activeBoard.name}`}
          style={styles.boardName}
        >
          {activeBoard.name}
        </Text>
      </View>

      <View style={{ paddingHorizontal: padding, paddingTop: 10 }}>
        <View style={[styles.card, { padding: 12 }]}>
          <View style={styles.composerHeader}>
            <View style={styles.composerTitleRow}>
              <Icon name="logo" size={21} color={palette.primary} />
              <Text accessibilityRole="header" style={styles.composerTitle}>
                Mi frase
              </Text>
            </View>
            <Text accessibilityLiveRegion="polite" style={styles.preview}>
              {preview}
            </Text>
            <Button
              icon="boards"
              label="Ejemplos"
              onPress={() => setDialog("examples")}
            />
          </View>
          <View style={wide ? styles.composerWide : { gap: 8 }}>
            <ScrollView
              ref={trayRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              onContentSizeChange={() =>
                trayRef.current?.scrollToEnd({ animated: true })
              }
              style={[
                styles.tray,
                // Sin "flex: 1": en iPad y Android el flexGrow de tray lo anula y la bandeja queda sin ancho
                wide && { flexGrow: 1, flexBasis: 0 },
              ]}
              contentContainerStyle={styles.trayContent}
            >
              {phrase.map((pictogram, index) => (
                <PictogramItem
                  key={`${index}-${pictogram.id}`}
                  pictogram={pictogram}
                  size={80}
                  variant="compact"
                  highlighted={speaking && wordIndex === index}
                />
              ))}
              {phrase.length ? null : (
                <Text style={styles.trayEmpty}>Tu frase está vacía.</Text>
              )}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Agregar: ir a los pictogramas disponibles"
                onPress={goToPictograms}
                style={({ pressed }) => [
                  styles.add,
                  pressed && { backgroundColor: palette.soft },
                ]}
              >
                <Icon name="plus" size={20} color={palette.link} />
                <Text style={styles.addText}>Agregar</Text>
              </Pressable>
            </ScrollView>
            <View style={[styles.actions, wide && { alignSelf: "center" }]}>
              <PhraseButton
                icon="backspace"
                label="Borrar último pictograma"
                disabled={!phrase.length}
                onPress={removeLast}
              />
              <PhraseButton
                icon="trash"
                label="Limpiar toda la frase"
                disabled={!phrase.length}
                onPress={clearPhrase}
              />
              <PhraseButton
                primary
                icon={speaking ? "stop" : "sound"}
                label={speaking ? "Detener la lectura" : "Reproducir la frase"}
                disabled={!phrase.length}
                onPress={playPhrase}
              />
            </View>
          </View>
          {speechError ? (
            <View style={{ marginTop: 8 }}>
              <Message>{speechError}</Message>
            </View>
          ) : null}
        </View>

        <View style={[styles.card, styles.suggestions]}>
          <Text accessibilityRole="header" style={styles.suggestionsTitle}>
            Sugerencias
          </Text>
          <View style={styles.suggestionsGrid}>
            {suggestions.map((pictogram, slot) => (
              <PictogramItem
                key={slot}
                pictogram={pictogram}
                size={suggestionSize}
                variant="compact"
                accessibilityLabel={`Sugerencia: agregar ${pictogram.name}`}
                onPress={() => addPictogram(pictogram)}
              />
            ))}
          </View>
        </View>
      </View>
      <View style={{ height: 12 }} />
    </View>
  );

  const tabButtons = tabs.map((option) => {
    const selected = option === activeBoard;
    return (
      <Pressable
        key={option.id}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onLayout={(event) => {
          const { x } = event.nativeEvent.layout;
          tabPositions.current[option.id] = x;
          if (selected) showTab(x); // recién añadida: aún no se conocía su posición
        }}
        onPress={() => selectBoard(option.id)}
        style={({ pressed }) => [
          styles.tab,
          { paddingHorizontal: width >= 640 ? 12 : 10 },
          pressed && { backgroundColor: palette.soft },
          selected && styles.tabSelected,
        ]}
      >
        <Text style={[styles.tabText, selected && { color: "#fff" }]}>
          {option.name}
        </Text>
      </Pressable>
    );
  });

  const renderItem = ({ item }) => {
    if (item.type === "tabs") {
      return (
        <View style={styles.tabs}>
          {wrapTabs ? (
            <View
              style={[
                styles.tabsContent,
                { flexWrap: "wrap", paddingHorizontal: padding },
              ]}
            >
              {tabButtons}
            </View>
          ) : (
            <ScrollView
              ref={tabsRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.tabsContent,
                { paddingHorizontal: padding },
              ]}
            >
              {tabButtons}
            </ScrollView>
          )}
        </View>
      );
    }
    return (
      <View style={[styles.row, { paddingHorizontal: padding }]}>
        {item.items.map((pictogram) => (
          <PictogramItem
            key={pictogram.id}
            pictogram={pictogram}
            size={itemSize}
            large={largePictograms}
            checked={usedNames.has(nameKey(pictogram))}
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
        {
          paddingTop: insets.top,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      <FlatList
        ref={listRef}
        data={[{ type: "tabs", key: "tabs" }, ...rows]}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        extraData={[phrase, activeBoard, grids, itemSize]}
        stickyHeaderIndices={[1]} // 0 es la cabecera con la frase, 1 las pestañas
        onScroll={(event) => {
          scrollOffset.current = event.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={32}
        style={{ backgroundColor: palette.background }}
        contentContainerStyle={{ paddingBottom: 24 - GAP }}
        ListHeaderComponent={pageHeader}
        ListFooterComponent={
          visiblePictograms.length ? null : (
            <View style={styles.empty}>
              <Text style={[text.muted, { textAlign: "center" }]}>
                {activeGrid
                  ? "Este tablero está vacío. Usa Crear para editarlo o añadir un pictograma."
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
          width >= 640
            ? { gap: 12, paddingHorizontal: padding }
            : { gap: 4, paddingHorizontal: 8 },
          { paddingBottom: Math.max(8, insets.bottom) },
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
              onPress={() => (current ? goToPictograms() : setDialog(item.key))}
              style={({ pressed }) => [
                styles.navItem,
                { flexGrow: width >= 640 ? 1 : item.share },
                (current || pressed) && { backgroundColor: palette.soft },
              ]}
            >
              <Icon
                name={item.icon}
                size={21}
                color={current ? palette.softText : "#504762"}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.navText,
                  width < 360 && { fontSize: 12 },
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
        <View style={styles.dialogGrid}>
          {boardOptions.map((option) => {
            const selected = option === activeBoard;
            return (
              <Button
                key={option.id}
                variant={selected ? "primary" : "secondary"}
                icon={selected ? "check" : "boards"}
                label={option.name}
                onPress={() => selectBoard(option.id)}
                style={{ width: dialogColumn, justifyContent: "flex-start" }}
              />
            );
          })}
        </View>
      </Dialog>

      <ExamplesDialog
        visible={dialog === "examples"}
        byName={byName}
        onClose={() => setDialog(null)}
        onSelect={loadExample}
      />

      <Dialog
        title="Crear y personalizar"
        visible={dialog === "create"}
        onClose={() => setDialog(null)}
      >
        <View style={styles.dialogGrid}>
          <Button
            variant="primary"
            icon="plus"
            label="Crear tablero"
            onPress={() => openFromDialog("/create-grid")}
            style={{ width: dialogColumn }}
          />
          <Button
            variant="primary"
            icon="plus"
            label="Crear pictograma"
            onPress={() => openFromDialog("/create-pictogram")}
            style={{ width: dialogColumn }}
          />
          <Button
            icon="boards"
            label="Editar tablero actual"
            disabled={!canEditActive}
            onPress={editActiveBoard}
            style={{ width: dialogColumn }}
          />
          <Button
            icon="grid"
            label="Mis pictogramas"
            onPress={() => openFromDialog("/my-pictograms")}
            style={{ width: dialogColumn }}
          />
        </View>
        {canEditActive ? null : (
          <Text style={text.muted}>
            «{activeBoard.name}» viene con la aplicación y no se puede editar.
            Crea un tablero propio para personalizarlo.
          </Text>
        )}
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

const cardShadow = "0 3px 12px #3527550a";

const styles = StyleSheet.create({
  // Blanco para que la zona de la hora y la batería continúe la cabecera
  screen: { flex: 1, backgroundColor: palette.surface },
  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: 20,
    rowGap: 4,
    paddingVertical: 8,
    backgroundColor: palette.surface,
    borderBottomWidth: 1,
    borderBottomColor: "#e6e1ee",
  },
  headerStart: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 16,
    rowGap: 8,
  },
  boardName: {
    flexShrink: 1,
    fontSize: 20,
    lineHeight: 25,
    fontWeight: "800",
    color: palette.text,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    boxShadow: cardShadow,
  },
  composerHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 8,
  },
  composerTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  composerTitle: { fontSize: 16, fontWeight: "800", color: palette.text },
  composerWide: { flexDirection: "row", alignItems: "center", gap: 8 },
  preview: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
    color: palette.textMuted,
  },
  tray: {
    minHeight: 94,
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
    paddingHorizontal: 8,
    fontSize: 14,
    fontWeight: "500",
    color: palette.textMuted,
  },
  add: {
    width: 80,
    height: 80,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderRadius: 11,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: palette.dashed,
    backgroundColor: palette.surface,
  },
  addText: { fontSize: 14, fontWeight: "700", color: palette.link },
  actions: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.tray,
  },
  phraseButton: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: palette.fieldBorder,
    backgroundColor: palette.surface,
  },
  phraseButtonPrimary: {
    borderColor: palette.primary,
    backgroundColor: palette.primary,
  },
  suggestions: { marginTop: 10, paddingHorizontal: 12, paddingVertical: 8 },
  suggestionsTitle: {
    marginBottom: 6,
    fontSize: 18.4,
    lineHeight: 28,
    fontWeight: "800",
    letterSpacing: -0.4,
    color: palette.text,
  },
  suggestionsGrid: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
  tabs: { paddingBottom: 8, backgroundColor: palette.background },
  tabsContent: { flexDirection: "row", gap: 8, paddingVertical: 6 },
  tab: {
    minHeight: 44,
    justifyContent: "center",
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2ddeb",
    backgroundColor: palette.surface,
  },
  tabSelected: {
    borderColor: palette.primary,
    backgroundColor: palette.primary,
  },
  tabText: { fontSize: 14, fontWeight: "700", color: "#493f5e" },
  row: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: GAP,
    paddingBottom: GAP,
  },
  empty: { alignItems: "center", gap: 12, padding: 24 },
  nav: {
    flexDirection: "row",
    paddingTop: 8,
    backgroundColor: palette.surface,
    borderTopWidth: 1,
    borderTopColor: "#e4deee",
  },
  navItem: {
    flexBasis: 0,
    minHeight: 56,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    paddingVertical: 4,
    borderRadius: 12,
  },
  navText: { fontSize: 14, fontWeight: "700", color: "#504762" },
  dialogGrid: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
  profileRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
  },
});
