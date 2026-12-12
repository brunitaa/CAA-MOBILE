import { Image } from "expo-image";
import React, { useContext, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { palette, toneForPos } from "../constants/theme";
import { CaregiverContext } from "../context/caregiverContext";
import { displayName, imageSource } from "../utils/pictogramImage";
import Icon from "./ui/icon";

type Pictogram = {
  id: number | string;
  name: string;
  posName?: string | null;
  imageUrl?: string | null;
};

type PictogramItemProps = {
  pictogram: Pictogram;
  /** Ancho de la ficha */
  size: number;
  /** "grid": ficha del tablero; "compact": frase y sugerencias */
  variant?: "grid" | "compact";
  /** Dibujos más grandes (preferencia de la persona) */
  large?: boolean;
  onPress?: () => void;
  /** Marca la ficha con un check (elegida o ya usada en la frase) */
  checked?: boolean;
  /** Resalta el borde (elegida o leyéndose en voz alta) */
  highlighted?: boolean;
  accessibilityLabel?: string;
  accessibilityRole?: "button" | "checkbox";
};

const clamp = (min: number, value: number, max: number) =>
  Math.max(min, Math.min(max, value));

/** Solo el dibujo, sin nombre ni ficha. */
export function PictogramImage({
  url,
  size = 50,
}: {
  url?: string | null;
  size?: number;
}) {
  const { token } = useContext(CaregiverContext) as { token: string | null };
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (!url || url === failedUrl) {
    return (
      <View style={[styles.noImage, { width: size, height: size }]}>
        <Icon name="image" size={24} color={palette.textMuted} />
      </View>
    );
  }
  return (
    <Image
      // /uploads exige sesión y <Image> no envía la cookie
      source={imageSource(url, token)}
      style={{ width: size, height: size }}
      contentFit="contain"
      onError={() => setFailedUrl(url)}
    />
  );
}

const PictogramItem: React.FC<PictogramItemProps> = ({
  pictogram,
  size,
  variant = "grid",
  large = false,
  onPress,
  checked = false,
  highlighted = false,
  accessibilityLabel,
  accessibilityRole = "button",
}) => {
  const tone = toneForPos(pictogram.posName);
  const { width } = useWindowDimensions();
  const compact = variant === "compact";
  const name = displayName(pictogram.name);
  const inner = size - (compact ? 10 : 14);
  const imageSize = Math.round(
    Math.min(
      inner,
      compact
        ? 50
        : large
        ? clamp(64, width * 0.09, 96)
        : clamp(54, width * 0.075, 66)
    )
  );
  // Una palabra larga se reduce un poco en vez de partirse en dos líneas
  const longestWord = Math.max(...name.split(" ").map((word) => word.length), 1);
  const fontSize = clamp(
    11,
    Math.floor(inner / (longestWord * 0.6)),
    width < 640 || size <= 80 ? 14 : 16
  );

  const content = (
    <>
      {checked && (
        <View style={styles.check}>
          <Icon name="check" size={14} color="#fff" />
        </View>
      )}
      <PictogramImage
        // Al cambiar de pictograma, que no se vea el dibujo anterior con el nombre nuevo
        key={pictogram.imageUrl}
        url={pictogram.imageUrl}
        size={imageSize}
      />
      <Text
        style={[
          styles.text,
          { fontSize, lineHeight: Math.round(fontSize * 1.25) },
        ]}
        numberOfLines={3}
      >
        {name}
      </Text>
    </>
  );

  const tile = [
    styles.tile,
    compact && styles.tileCompact,
    {
      width: size,
      backgroundColor: tone.background,
      borderColor: highlighted ? palette.primary : tone.border,
    },
  ];

  // Encima de la ficha, para que al resaltarla no cambie de tamaño
  const ring = highlighted ? (
    <View
      pointerEvents="none"
      style={[styles.ring, { borderRadius: compact ? 10 : 15 }]}
    />
  ) : null;

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={name} style={tile}>
        {content}
        {ring}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? name}
      accessibilityState={
        accessibilityRole === "checkbox" ? { checked } : undefined
      }
      onPress={onPress}
      style={({ pressed }) => [
        ...tile,
        pressed && { borderColor: palette.primary, opacity: 0.85 },
      ]}
    >
      {content}
      {ring}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  tile: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    minHeight: 93,
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    boxShadow: "0 2px 2px #231b3608",
  },
  tileCompact: {
    minHeight: 80,
    paddingHorizontal: 4,
    paddingVertical: 4,
    borderRadius: 11,
    boxShadow: "none",
  },
  ring: {
    ...StyleSheet.absoluteFill,
    borderWidth: 2,
    borderColor: palette.primary,
  },
  noImage: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: palette.dashed,
  },
  check: {
    position: "absolute",
    top: 8,
    left: 8,
    zIndex: 1,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#54417e",
  },
  text: {
    fontWeight: "700",
    textAlign: "center",
    color: palette.text,
  },
});

export default PictogramItem;
