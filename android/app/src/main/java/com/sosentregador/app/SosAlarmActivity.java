package com.sosentregador.app;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * Tela de alarme de SOS, como uma ligação chegando: abre por cima da tela
 * bloqueada, mostra quem precisa de ajuda e tem os botões ACEITAR e RECUSAR.
 * O som vem da notificação (SosAlarm); aqui a tela também vibra, porque no
 * modo silencioso alguns celulares não vibram pela notificação.
 */
public class SosAlarmActivity extends Activity {

    private final Handler handler = new Handler(Looper.getMainLooper());
    private Vibrator vibrator;
    private String url = "/";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        showOverLockScreen();

        Intent intent = getIntent();
        String title = intent.getStringExtra(SosAlarm.EXTRA_TITLE);
        String body = intent.getStringExtra(SosAlarm.EXTRA_BODY);
        String extraUrl = intent.getStringExtra(SosAlarm.EXTRA_URL);
        if (extraUrl != null) url = extraUrl;

        setContentView(buildLayout(
            title != null ? title : "🚨 SOS — Motoboy precisando de ajuda",
            body != null ? body : "Um entregador perto de você precisa de ajuda."
        ));

        startVibration();
        // Fecha sozinha junto com o fim do alarme.
        handler.postDelayed(this::finishAlarm, SosAlarm.TIMEOUT_MS);
    }

    private void accept() {
        stopAll();
        startActivity(SosAlarm.acceptIntent(this, url));
        finish();
    }

    private void finishAlarm() {
        stopAll();
        finish();
    }

    private void stopAll() {
        handler.removeCallbacksAndMessages(null);
        if (vibrator != null) vibrator.cancel();
        SosAlarm.stop(this);
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        if (vibrator != null) vibrator.cancel();
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        // Voltar = recusar.
        finishAlarm();
    }

    private void showOverLockScreen() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
            KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
            if (km != null) km.requestDismissKeyguard(this, null);
        } else {
            getWindow().addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                    | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                    | WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
            );
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    private void startVibration() {
        vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        if (vibrator == null || !vibrator.hasVibrator()) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            AudioAttributes attrs = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build();
            vibrator.vibrate(VibrationEffect.createWaveform(SosAlarm.VIBRATION, 0), attrs);
        } else {
            vibrator.vibrate(SosAlarm.VIBRATION, 0);
        }
    }

    private View buildLayout(String title, String body) {
        // Fundo: foto do motoboy, escurecida para o texto ficar legível.
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(Color.parseColor("#3A0000"));

        ImageView bg = new ImageView(this);
        bg.setImageResource(R.drawable.sos_alarm_bg);
        bg.setScaleType(ImageView.ScaleType.CENTER_CROP);
        frame.addView(bg, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));

        View shade = new View(this);
        shade.setBackground(new GradientDrawable(
            GradientDrawable.Orientation.TOP_BOTTOM,
            new int[] { Color.parseColor("#99000000"), Color.parseColor("#B3200000"), Color.parseColor("#F2000000") }));
        frame.addView(shade, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        int pad = dp(28);
        root.setPadding(pad, pad, pad, pad);
        frame.addView(root, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));

        TextView badge = new TextView(this);
        badge.setText("SOS");
        badge.setTextColor(Color.WHITE);
        badge.setTypeface(Typeface.DEFAULT_BOLD);
        badge.setTextSize(TypedValue.COMPLEX_UNIT_SP, 44);
        badge.setGravity(Gravity.CENTER);
        GradientDrawable circle = new GradientDrawable();
        circle.setShape(GradientDrawable.OVAL);
        circle.setColor(Color.parseColor("#E00000"));
        circle.setStroke(dp(6), Color.parseColor("#FF8A8A"));
        badge.setBackground(circle);
        LinearLayout.LayoutParams badgeLp = new LinearLayout.LayoutParams(dp(160), dp(160));
        badgeLp.bottomMargin = dp(28);
        root.addView(badge, badgeLp);

        TextView titleView = text(title, 26, true);
        root.addView(titleView, wrap(dp(12)));

        TextView bodyView = text(body, 18, false);
        bodyView.setAlpha(0.9f);
        root.addView(bodyView, wrap(dp(24)));

        // Mensagem de motivação.
        TextView motto = text("Um motoboy precisa de você.\nSe una como família! 🤝", 20, true);
        motto.setTextColor(Color.parseColor("#FFD54F"));
        motto.setShadowLayer(dp(4), 0, dp(1), Color.BLACK);
        root.addView(motto, wrap(dp(40)));

        Button accept = button("ACEITAR", "#16A34A");
        accept.setOnClickListener(v -> accept());
        root.addView(accept, full(dp(64), dp(16)));

        Button decline = button("RECUSAR", "#3F3F46");
        decline.setOnClickListener(v -> finishAlarm());
        root.addView(decline, full(dp(56), 0));

        return frame;
    }

    private TextView text(String value, int sp, boolean bold) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextColor(Color.WHITE);
        view.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        view.setGravity(Gravity.CENTER);
        view.setShadowLayer(dp(3), 0, dp(1), Color.BLACK);
        if (bold) view.setTypeface(Typeface.DEFAULT_BOLD);
        return view;
    }

    private Button button(String label, String color) {
        Button button = new Button(this);
        button.setText(label);
        button.setTextColor(Color.WHITE);
        button.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);
        button.setTypeface(Typeface.DEFAULT_BOLD);
        button.setAllCaps(true);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor(color));
        bg.setCornerRadius(dp(18));
        button.setBackground(bg);
        return button;
    }

    private LinearLayout.LayoutParams wrap(int bottom) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.bottomMargin = bottom;
        return lp;
    }

    private LinearLayout.LayoutParams full(int height, int bottom) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, height);
        lp.bottomMargin = bottom;
        return lp;
    }

    private int dp(int value) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value, getResources().getDisplayMetrics()));
    }
}
