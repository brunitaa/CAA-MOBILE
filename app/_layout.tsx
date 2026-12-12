import { CaregiverProvider } from "@/context/caregiverContext";
import { GridProvider } from "@/context/gridContext";
import { PictogramProvider } from "@/context/pictogramContext";
import { PreferencesProvider } from "@/context/preferencesContext";
import { SelectedGridProvider } from "@/context/selectedGridContext";
import { SelectedPictogramProvider } from "@/context/selectedPictogramContext";
import { SelectedSpeakerProvider } from "@/context/selectedSpeakerContext";
import { SelectedSpeakerLoginProvider } from "@/context/selectSpeakerLoginContext";
import { SentenceProvider } from "@/context/sentenceContext";
import { SpeakerProvider } from "@/context/speakerContext";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";

export default function RootLayout() {
  return (
    <PreferencesProvider>
      <CaregiverProvider>
        <SpeakerProvider>
          <SelectedSpeakerProvider>
            <PictogramProvider>
              <SelectedPictogramProvider>
                <GridProvider>
                  <SelectedGridProvider>
                    <SelectedSpeakerLoginProvider>
                      <SentenceProvider>
                        <Stack screenOptions={{ headerShown: false }} />
                        <StatusBar style="dark" />
                      </SentenceProvider>
                    </SelectedSpeakerLoginProvider>
                  </SelectedGridProvider>
                </GridProvider>
              </SelectedPictogramProvider>
            </PictogramProvider>
          </SelectedSpeakerProvider>
        </SpeakerProvider>
      </CaregiverProvider>
    </PreferencesProvider>
  );
}
