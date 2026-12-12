import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useContext, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Icon from "../../components/ui/icon";
import {
  Button,
  Card,
  EmptyState,
  Loading,
  Screen,
  text,
} from "../../components/ui/kit";
import { palette } from "../../constants/theme";
import { SelectedSpeakerContext } from "../../context/selectedSpeakerContext";
import { SpeakerContext } from "../../context/speakerContext";

const genderLabels = { male: "Masculino", female: "Femenino", other: "Otro" };

function Metric({ icon, label, value }) {
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={styles.metric}
    >
      <Icon name={icon} color={palette.primary} />
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={[text.muted, { textAlign: "center" }]}>{label}</Text>
    </View>
  );
}

function Row({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={text.muted}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export default function SpeakerDashboardScreen() {
  const router = useRouter();
  const { getSpeakerStats } = useContext(SpeakerContext);
  const { selectedSpeaker } = useContext(SelectedSpeakerContext);
  const speakerId = selectedSpeaker?.id;

  const [stats, setStats] = useState(null);
  const [failed, setFailed] = useState(false);

  const fetchStats = async (isActive = () => true) => {
    if (!speakerId) return;
    setFailed(false);
    const res = await getSpeakerStats(speakerId);
    if (!isActive()) return;
    if (res.success) setStats(res.stats);
    else setFailed(true);
  };

  useFocusEffect(
    useCallback(() => {
      let active = true;
      fetchStats(() => active);
      return () => {
        active = false;
      };
    }, [speakerId])
  );

  if (!speakerId) {
    return (
      <Screen title="Resumen" tab>
        <EmptyState
          icon="family"
          title="Elige una persona"
          text="Aquí verás su actividad con los tableros."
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

  // Al cambiar de persona no se muestran los datos de la anterior
  const current = stats?.id === speakerId ? stats : null;

  if (!current) {
    return (
      <Screen title="Resumen" subtitle={selectedSpeaker.username} tab>
        {failed ? (
          <EmptyState
            icon="chart"
            title="No pudimos cargar el resumen"
            text="Revisa la conexión y vuelve a intentarlo."
          >
            <Button
              variant="primary"
              label="Reintentar"
              onPress={() => fetchStats()}
            />
          </EmptyState>
        ) : (
          <Loading label="Cargando resumen…" />
        )}
      </Screen>
    );
  }

  const usage = current.statistics;

  return (
    <Screen title="Resumen" subtitle={current.username} tab scroll>
      <View style={styles.metrics}>
        <Metric icon="boards" label="Tableros" value={current.gridsCount} />
        <Metric
          icon="grid"
          label="Pictogramas propios"
          value={current.pictogramsCount}
        />
        <Metric icon="user" label="Sesiones" value={current.sessionsCount} />
      </View>

      <Card title="Datos de la persona">
        <Row label="Nombre" value={current.username} />
        <Row
          label="Edad"
          value={current.age ? `${current.age} años` : "Sin indicar"}
        />
        <Row
          label="Género"
          value={genderLabels[current.gender] ?? "Sin indicar"}
        />
      </Card>

      {usage ? (
        <Card title="Uso del tablero">
          <Row label="Frases creadas" value={usage.totalSentences} />
          <Row label="Pictogramas usados" value={usage.totalPictogramsUsed} />
          {usage.lastActive ? (
            <Row
              label="Última actividad"
              value={new Date(usage.lastActive).toLocaleDateString("es-ES")}
            />
          ) : null}
        </Card>
      ) : null}

      <Button
        variant="primary"
        icon="grid"
        label="Abrir el tablero"
        // Sustituye la zona del cuidador: desde el tablero no se vuelve a ella sin querer
        onPress={() => router.replace("/account-selection")}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  metrics: { flexDirection: "row", gap: 10 },
  metric: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.softBorder,
    backgroundColor: palette.soft,
  },
  metricValue: { fontSize: 26, fontWeight: "800", color: palette.text },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 16,
  },
  rowValue: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: "700",
    textAlign: "right",
    color: palette.text,
  },
});
