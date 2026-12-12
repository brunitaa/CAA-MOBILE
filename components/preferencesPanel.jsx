import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { palette, tones } from "../constants/theme";
import { usePreferences } from "../context/preferencesContext";
import { useSpeech } from "../hooks/use-speech";
import ArasaacCredit from "./arasaacCredit";
import Icon from "./ui/icon";
import { Button, IconButton, Message, text } from "./ui/kit";

const MAX_VOICES = 6;
const SAMPLE = ["Hola,", "soy", "la", "voz", "de", "Expresarte."];

// El sistema no informa del género: solo se indica en las voces cuyo nombre lo deja claro
const knownVoices = {
  mónica: "femenina",
  monica: "femenina",
  marisol: "femenina",
  paulina: "femenina",
  angélica: "femenina",
  francisca: "femenina",
  soledad: "femenina",
  jorge: "masculina",
  juan: "masculina",
  diego: "masculina",
  carlos: "masculina",
};

const regions = {
  es: "España",
  mx: "México",
  us: "Estados Unidos",
  ar: "Argentina",
  co: "Colombia",
  cl: "Chile",
};

function describeVoice(voice, index) {
  const firstName = voice.name?.split(/[\s(]/)[0];
  const gender = knownVoices[firstName?.toLowerCase()];
  const region = regions[voice.language.split(/[-_]/)[1]?.toLowerCase()];
  return {
    title: gender ? `Voz ${gender} · ${firstName}` : `Voz ${index + 1}`,
    region,
  };
}

function Toggle({ label, hint, value, onChange }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={text.strong}>{label}</Text>
        <Text style={text.muted}>{hint}</Text>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: palette.primary, false: "#cfc7dc" }}
        thumbColor="#fff"
      />
    </View>
  );
}

export default function PreferencesPanel() {
  const { speakOnTap, largePictograms, voiceId, updatePreferences } =
    usePreferences();
  const { voices, speaking, error, speak, stop } = useSpeech();
  const selectedVoice = voices.some((voice) => voice.identifier === voiceId)
    ? voiceId
    : voices[0]?.identifier;

  return (
    <View style={{ gap: 12 }}>
      <Toggle
        label="Leer al tocar"
        hint="Lee la frase cada vez que añades un pictograma."
        value={speakOnTap}
        onChange={(value) => updatePreferences({ speakOnTap: value })}
      />
      <Toggle
        label="Pictogramas más grandes"
        hint="Muestra 2 columnas en el teléfono en lugar de 3."
        value={largePictograms}
        onChange={(value) => updatePreferences({ largePictograms: value })}
      />

      <Text accessibilityRole="header" style={styles.heading}>
        Preferencias de voz
      </Text>
      {voices.length === 0 ? (
        <Text style={text.muted}>
          No encontramos voces en español. Puedes instalarlas en los ajustes de
          tu dispositivo.
        </Text>
      ) : null}
      {voices.slice(0, MAX_VOICES).map((voice, index) => {
        const { title, region } = describeVoice(voice, index);
        const selected = voice.identifier === selectedVoice;
        return (
          <View
            key={voice.identifier}
            style={[styles.row, selected && styles.rowSelected]}
          >
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => updatePreferences({ voiceId: voice.identifier })}
              style={styles.voice}
            >
              <View style={{ flex: 1 }}>
                <Text style={text.strong}>{title}</Text>
                {region ? <Text style={text.muted}>{region}</Text> : null}
              </View>
              {selected ? (
                <Icon name="check" size={20} color={palette.primary} />
              ) : null}
            </Pressable>
            <IconButton
              icon="sound"
              label={`Escuchar muestra: ${title}`}
              onPress={() => speak(SAMPLE, voice.identifier)}
            />
          </View>
        );
      })}
      {speaking ? (
        <Button icon="stop" label="Detener la muestra" onPress={stop} />
      ) : null}
      <Message>{error}</Message>

      <Text accessibilityRole="header" style={styles.heading}>
        Colores gramaticales
      </Text>
      <View style={styles.legend}>
        {Object.values(tones).map((tone) => (
          <Text
            key={tone.label}
            style={[
              styles.legendItem,
              { backgroundColor: tone.background, borderColor: tone.border },
            ]}
          >
            {tone.label}
          </Text>
        ))}
      </View>

      <Text accessibilityRole="header" style={styles.heading}>
        Pictogramas
      </Text>
      <ArasaacCredit />
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    marginTop: 8,
    fontSize: 16,
    fontWeight: "800",
    color: palette.text,
  },
  row: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceMuted,
  },
  rowSelected: {
    borderColor: palette.primary,
    backgroundColor: palette.soft,
  },
  voice: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  legendItem: {
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 14,
    fontWeight: "600",
    color: palette.text,
  },
});
