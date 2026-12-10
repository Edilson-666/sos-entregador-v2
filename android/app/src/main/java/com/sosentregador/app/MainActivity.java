package com.sosentregador.app;

import android.app.AlertDialog;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final String PREFS = "sos_prefs";
    private static final String KEY_FULL_SCREEN_ASKED = "full_screen_asked";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Plugin próprio do "modo Disponível" (precisa ser registrado antes do super).
        registerPlugin(SosLocationPlugin.class);
        super.onCreate(savedInstanceState);
        askFullScreenPermissionOnce();
    }

    /** Quando o app é aberto pelo ACEITAR do alarme de SOS, vai direto para a tela de responder. */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        openSosUrl(intent);
    }

    private void openSosUrl(Intent intent) {
        if (intent == null || bridge == null) return;
        String path = intent.getStringExtra(SosAlarm.EXTRA_URL);
        if (path == null || !path.startsWith("/") || path.startsWith("//")) return;
        intent.removeExtra(SosAlarm.EXTRA_URL);
        SosAlarm.stop(this);
        String target = bridge.getLocalUrl() + path;
        bridge.getWebView().post(() -> bridge.getWebView().loadUrl(target));
    }

    /**
     * Android 14+: abrir a tela do alarme por cima da tela bloqueada exige a
     * permissão "Notificações em tela inteira", que costuma vir desligada.
     * Explica e leva direto para a configuração (uma vez só; sem ela o alarme
     * toca do mesmo jeito, só que como faixa no topo).
     */
    private void askFullScreenPermissionOnce() {
        if (Build.VERSION.SDK_INT < 34) return;
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || nm.canUseFullScreenIntent()) return;

        SharedPreferences prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
        if (prefs.getBoolean(KEY_FULL_SCREEN_ASKED, false)) return;
        prefs.edit().putBoolean(KEY_FULL_SCREEN_ASKED, true).apply();

        new AlertDialog.Builder(this)
            .setTitle("Alarme de SOS em tela cheia")
            .setMessage("Para a tela do SOS abrir sozinha quando um entregador perto de você pedir ajuda, "
                + "permita \"Notificações em tela inteira\" para o SOS Entregador.")
            .setPositiveButton("Permitir", (dialog, which) -> {
                Intent settings = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,
                    Uri.parse("package:" + getPackageName()));
                try {
                    startActivity(settings);
                } catch (Exception e) {
                    startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                        Uri.parse("package:" + getPackageName())));
                }
            })
            .setNegativeButton("Agora não", null)
            .show();
    }
}
