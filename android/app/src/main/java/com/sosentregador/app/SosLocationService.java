package com.sosentregador.app;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.util.Log;

import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;

import org.json.JSONObject;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Scanner;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * "Modo Disponível": enquanto o entregador estiver disponível, mantém a
 * localização dele em dia (a cada ~3 minutos), mesmo com a tela apagada ou
 * com outro app aberto. Assim o SOS chega a quem está perto de verdade.
 *
 * Mostra uma notificação fixa enquanto roda (exigência do Android). Para
 * quando a pessoa desliga "Disponível", sai da conta, ou o servidor manda parar.
 *
 * A posição vai para a função "locationUpdate" com um código próprio deste
 * celular (não usa o login do app, que expira e é renovado pelo app).
 */
public class SosLocationService extends Service implements LocationListener {

    private static final String TAG = "SosLocation";
    static final String PREFS = "sos_location";
    static final String KEY_URL = "url";
    static final String KEY_ANON = "anon";
    static final String KEY_TOKEN = "token";

    private static final String CHANNEL_ID = "sos_disponivel";
    private static final int NOTIFICATION_ID = 7301;
    private static final long INTERVAL_MS = 3 * 60 * 1000L;
    private static final float MIN_DISTANCE_M = 0f;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final ExecutorService http = Executors.newSingleThreadExecutor();
    private LocationManager locationManager;
    private Location lastSent;
    private long lastSentAt = 0;

    // ---------- Ligar e desligar (chamado pelo SosLocationPlugin) ----------

    static void start(Context context, String url, String anonKey, String token) {
        context.getSharedPreferences(PREFS, MODE_PRIVATE).edit()
            .putString(KEY_URL, url)
            .putString(KEY_ANON, anonKey)
            .putString(KEY_TOKEN, token)
            .apply();
        ContextCompat.startForegroundService(context, new Intent(context, SosLocationService.class));
    }

    static void stop(Context context) {
        context.getSharedPreferences(PREFS, MODE_PRIVATE).edit().clear().apply();
        context.stopService(new Intent(context, SosLocationService.class));
    }

    static boolean hasLocationPermission(Context context) {
        return ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    // ---------- Serviço ----------

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        SharedPreferences prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
        if (prefs.getString(KEY_TOKEN, null) == null || !hasLocationPermission(this)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        try {
            int type = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION : 0;
            ServiceCompat.startForeground(this, NOTIFICATION_ID, buildNotification(), type);
        } catch (Exception e) {
            // Android não deixou ligar agora (ex.: app em segundo plano). O app tenta de novo ao abrir.
            Log.w(TAG, "Não foi possível iniciar o serviço", e);
            stopSelf();
            return START_NOT_STICKY;
        }
        startLocationUpdates();
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        if (locationManager != null) {
            try { locationManager.removeUpdates(this); } catch (Exception ignored) { }
        }
        http.shutdownNow();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @SuppressWarnings("MissingPermission")
    private void startLocationUpdates() {
        if (locationManager != null) return;
        locationManager = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        if (locationManager == null) return;
        String[] providers = { LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER };
        for (String provider : providers) {
            try {
                if (locationManager.isProviderEnabled(provider)) {
                    locationManager.requestLocationUpdates(provider, INTERVAL_MS, MIN_DISTANCE_M, this, Looper.getMainLooper());
                    Location last = locationManager.getLastKnownLocation(provider);
                    if (last != null) onLocationChanged(last);
                }
            } catch (Exception e) {
                Log.w(TAG, "Provedor " + provider + " indisponível", e);
            }
        }
    }

    @Override
    public void onLocationChanged(Location location) {
        if (location == null) return;
        long now = System.currentTimeMillis();
        // GPS e rede mandam posições: guarda a melhor e envia no máximo a cada ~2,5 min.
        if (lastSent != null && now - lastSentAt < INTERVAL_MS - 30_000L) return;
        lastSent = location;
        lastSentAt = now;
        final double lat = location.getLatitude();
        final double lng = location.getLongitude();
        http.execute(() -> send(lat, lng));
    }

    // Exigidos em Androids antigos.
    @Override public void onStatusChanged(String provider, int status, Bundle extras) { }
    @Override public void onProviderEnabled(String provider) { }
    @Override public void onProviderDisabled(String provider) { }

    private void send(double lat, double lng) {
        SharedPreferences prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
        String base = prefs.getString(KEY_URL, null);
        String anon = prefs.getString(KEY_ANON, "");
        String token = prefs.getString(KEY_TOKEN, null);
        if (base == null || token == null) return;
        HttpURLConnection conn = null;
        try {
            JSONObject payload = new JSONObject();
            payload.put("token", token);
            payload.put("lat", lat);
            payload.put("lng", lng);
            JSONObject body = new JSONObject();
            body.put("fn", "locationUpdate");
            body.put("payload", payload);

            conn = (HttpURLConnection) new URL(base + "/functions/v1/api").openConnection();
            conn.setRequestMethod("POST");
            conn.setConnectTimeout(15000);
            conn.setReadTimeout(15000);
            conn.setDoOutput(true);
            conn.setRequestProperty("content-type", "application/json");
            conn.setRequestProperty("apikey", anon);
            conn.setRequestProperty("authorization", "Bearer " + anon);
            try (OutputStream out = conn.getOutputStream()) {
                out.write(body.toString().getBytes(StandardCharsets.UTF_8));
            }
            int code = conn.getResponseCode();
            InputStream in = code >= 400 ? conn.getErrorStream() : conn.getInputStream();
            String text = "";
            if (in != null) {
                try (Scanner s = new Scanner(in, "UTF-8").useDelimiter("\\A")) {
                    text = s.hasNext() ? s.next() : "";
                }
            }
            // O servidor manda parar quando a pessoa não está mais disponível,
            // saiu da conta, foi bloqueada ou o código deixou de valer.
            boolean stop = code == 401 || code == 403;
            if (!stop && !text.isEmpty()) {
                try { stop = new JSONObject(text).optBoolean("stop", false); } catch (Exception ignored) { }
            }
            if (stop) handler.post(() -> stop(this));
        } catch (Exception e) {
            Log.w(TAG, "Falha ao enviar localização", e);
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private Notification buildNotification() {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && nm != null && nm.getNotificationChannel(CHANNEL_ID) == null) {
            NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "Modo Disponível", NotificationManager.IMPORTANCE_LOW);
            channel.setDescription("Aparece enquanto você está disponível para receber SOS.");
            channel.setShowBadge(false);
            nm.createNotificationChannel(channel);
        }
        Intent open = new Intent(this, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent pi = PendingIntent.getActivity(this, 7301, open, flags);
        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle("SOS Entregador: você está Disponível")
            .setContentText("Sua localização ajuda o SOS a chegar a quem está perto. Toque para abrir.")
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setContentIntent(pi)
            .build();
    }
}
