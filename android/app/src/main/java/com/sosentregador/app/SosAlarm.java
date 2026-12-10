package com.sosentregador.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import java.util.Map;

/**
 * Alarme de SOS: notificação que toca como despertador (sirene em loop, no
 * volume de alarme), vibra, abre a tela {@link SosAlarmActivity} por cima da
 * tela bloqueada e tem os botões ACEITAR e RECUSAR.
 */
public final class SosAlarm {

    // Canais do Android não mudam depois de criados: para mudar som ou
    // vibração, crie um ID novo (ex.: sos_alarme_v2).
    public static final String CHANNEL_ID = "sos_alarme_v1";
    public static final int NOTIFICATION_ID = 7770;
    public static final long TIMEOUT_MS = 60_000L;

    public static final String EXTRA_TITLE = "sos_title";
    public static final String EXTRA_BODY = "sos_body";
    public static final String EXTRA_URL = "sos_url";

    static final long[] VIBRATION = {0, 800, 400, 800, 400, 800, 400};

    private SosAlarm() {}

    public static void show(Context context, Map<String, String> data) {
        Context app = context.getApplicationContext();
        ensureChannel(app);

        String title = valueOr(data.get("title"), "🚨 SOS — Motoboy precisando de ajuda");
        String body = valueOr(data.get("body"), "Um entregador perto de você precisa de ajuda.");
        String url = valueOr(data.get("url"), "/");

        Intent screen = new Intent(app, SosAlarmActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP)
            .putExtra(EXTRA_TITLE, title)
            .putExtra(EXTRA_BODY, body)
            .putExtra(EXTRA_URL, url);
        PendingIntent fullScreen = PendingIntent.getActivity(app, 1, screen, flags());

        PendingIntent accept = PendingIntent.getActivity(app, 2, acceptIntent(app, url), flags());

        Intent declineIntent = new Intent(app, SosActionReceiver.class).setAction(SosActionReceiver.ACTION_DECLINE);
        PendingIntent decline = PendingIntent.getBroadcast(app, 3, declineIntent, flags());

        NotificationCompat.Builder builder = new NotificationCompat.Builder(app, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setColor(Color.parseColor("#C40000"))
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setAutoCancel(false)
            .setTimeoutAfter(TIMEOUT_MS)
            .setContentIntent(fullScreen)
            .setFullScreenIntent(fullScreen, true)
            .addAction(0, "ACEITAR", accept)
            .addAction(0, "RECUSAR", decline);

        // Android 7 (sem canais): som e vibração vão na própria notificação.
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            builder.setSound(soundUri(app), android.media.AudioManager.STREAM_ALARM).setVibrate(VIBRATION);
        }

        Notification notification = builder.build();
        // Repete som e vibração até a pessoa responder (ou passar o tempo limite).
        notification.flags |= Notification.FLAG_INSISTENT;

        NotificationManager nm = (NotificationManager) app.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.notify(NOTIFICATION_ID, notification);
    }

    public static void stop(Context context) {
        NotificationManager nm = (NotificationManager) context.getApplicationContext().getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(NOTIFICATION_ID);
    }

    /** Abre o app na tela de responder ao SOS. */
    static Intent acceptIntent(Context context, String url) {
        return new Intent(context, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra(EXTRA_URL, url);
    }

    static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || nm.getNotificationChannel(CHANNEL_ID) != null) return;

        NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "Alarme de SOS", NotificationManager.IMPORTANCE_HIGH);
        channel.setDescription("Toca como alarme quando um entregador perto de você pede ajuda");
        // Uso "alarme": toca mesmo com o celular no silencioso (volume de alarme).
        AudioAttributes attrs = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();
        channel.setSound(soundUri(context), attrs);
        channel.enableVibration(true);
        channel.setVibrationPattern(VIBRATION);
        channel.enableLights(true);
        channel.setLightColor(Color.RED);
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        // Só vale se a pessoa liberar "Não perturbe" para o app nas configurações.
        channel.setBypassDnd(true);
        nm.createNotificationChannel(channel);
    }

    static Uri soundUri(Context context) {
        return Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://" + context.getPackageName() + "/" + R.raw.sos_alarme);
    }

    private static int flags() {
        return PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
    }

    private static String valueOr(String value, String fallback) {
        return value == null || value.trim().isEmpty() ? fallback : value;
    }
}
