import { Image } from "expo-image";
import React, { useContext } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { palette, toneForPos } from "../constants/theme";
import { CaregiverContext } from "../context/caregiverContext";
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
  onPress?: () => void;
  /** Marca la ficha con un check (elegida o ya usada en la frase) */
  checked?: boolean;
  /** Resalta el borde (elegida o leyéndose en voz alta) */
  highlighted?: boolean;
  accessibilityLabel?: string;
  accessibilityRole?: "button" | "checkbox";
};

const PictogramItem: React.FC<PictogramItemProps> = ({
  pictogram,
  size,
  onPress,
  checked = false,
  highlighted = false,
  accessibilityLabel,
  accessibilityRole = "button",
}) => {
  const { token } = useContext(CaregiverContext) as { token: string | null };
  const tone = toneForPos(pictogram.posName);
  const imageSize = Math.round(size * 0.62);

  const content = (
    <>
      {checked && (
        <View style={styles.check}>
          <Icon name="check" size={14} color="#fff" />
        </View>
      )}
      {pictogram.imageUrl ? (
        <Image
          // /uploads exige sesión y <Image> no envía la cookie
          source={{
            uri: pictogram.imageUrl,
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          }}
          style={{ width: imageSize, height: imageSize }}
          contentFit="contain"
        />
      ) : (
        <View style={[styles.noImage, { width: imageSize, height: imageSize }]}>
          <Icon name="image" size={24} color={palette.textMuted} />
        </View>
      )}
      <Text
        style={[styles.text, size < 90 && styles.textSmall]}
        numberOfLines={2}
      >
        {pictogram.name}
      </Text>
    </>
  );

  const tile = [
    styles.tile,
    {
      width: size,
      minHeight: imageSize + 42,
      backgroundColor: tone.background,
      borderColor: highlighted ? palette.primary : tone.border,
    },
  ];

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={pictogram.name} style={tile}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? pictogram.name}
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
    </Pressable>
  );
};

const styles = StyleSheet.create({
  tile: {
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    padding: 6,
    borderRadius: 16,
    borderWidth: 2,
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
    top: 6,
    left: 6,
    zIndex: 1,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.softText,
  },
  text: {
    fontSize: 15,
    lineHeight: 18,
    fontWeight: "700",
    textAlign: "center",
    color: palette.text,
  },
  textSmall: { fontSize: 13, lineHeight: 16 },
});

export default PictogramItem;
