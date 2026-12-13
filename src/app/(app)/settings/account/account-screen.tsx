"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { AccountPanel } from "@/components/account/AccountPanel";
import { InstallSection } from "@/components/account/InstallSection";
import { LanguagePicker } from "@/components/account/LanguagePicker";
import { Toggle } from "@/components/ui/Toggle";
import { useInstallApp } from "@/hooks/use-install-app";
import { useLocaleChoice } from "@/hooks/use-locale-choice";
import { useServerAction } from "@/hooks/use-server-action";
import { useSignOut } from "@/hooks/use-sign-out";

import { chooseLocaleAction, setShowScoreLabelAction, signOutAction } from "./actions";

type AccountScreenProps = Readonly<{ email: string; showScoreLabel?: boolean }>;

export function AccountScreen({ email, showScoreLabel = false }: AccountScreenProps) {
  const t = useTranslations("settings");
  const scoreLabel = useServerAction(setShowScoreLabelAction);
  const [labelOn, setLabelOn] = useState(showScoreLabel);
  const signOut = useSignOut(signOutAction);
  const localeChoice = useLocaleChoice(chooseLocaleAction);
  const locale = useLocale();
  const installApp = useInstallApp();

  async function toggleScoreLabel(on: boolean): Promise<void> {
    setLabelOn(on);
    const result = await scoreLabel.run(on);

    if (!result.ok) {
      setLabelOn(!on);
    }
  }

  return (
    <AccountPanel
      email={email}
      pending={signOut.pending}
      errorMessage={signOut.errorMessage ?? localeChoice.errorMessage ?? scoreLabel.errorMessage}
      onSignOut={signOut.signOut}
    >
      <LanguagePicker
        value={locale}
        pending={localeChoice.pending}
        change={localeChoice.change}
        onChoose={localeChoice.choose}
      />
      <Toggle label={t("scoreLabel")} checked={labelOn} disabled={scoreLabel.pending} onCheckedChange={(on) => void toggleScoreLabel(on)} />
      <InstallSection option={installApp.option} onInstall={() => void installApp.install()} />
    </AccountPanel>
  );
}
